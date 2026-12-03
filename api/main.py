"""Damage assessment service.

POST /assess {submission_id}  (header x-api-secret) -> 202, then in the background:
download photo -> YOLO -> severity -> Gemini description -> quote -> save -> email.
"""
import hmac
import io
import logging
import os
import traceback
from datetime import datetime, timezone

from fastapi import BackgroundTasks, FastAPI, Header, HTTPException
from PIL import Image, ImageOps
from pydantic import BaseModel

from db import sb
from detector import detect
from emailer import send_quote
from gemini import describe_damage
from pricing import build_quote, severity

log = logging.getLogger("assess")
logging.basicConfig(level=logging.INFO)
app = FastAPI(title="Car damage assessment API")
SECRET = os.environ["ASSESS_API_SECRET"]


class AssessIn(BaseModel):
    submission_id: str


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/assess", status_code=202)
def assess(body: AssessIn, bg: BackgroundTasks, x_api_secret: str = Header(default="")):
    if not hmac.compare_digest(x_api_secret.encode(), SECRET.encode()):
        raise HTTPException(401, "bad secret")
    bg.add_task(run_pipeline, body.submission_id)
    return {"queued": True}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _set(sid: str, **fields):
    sb.table("submissions").update(fields).eq("id", sid).execute()


def _to_jpeg(data: bytes) -> bytes:
    img = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    img.thumbnail((1600, 1600))
    out = io.BytesIO()
    img.save(out, "JPEG", quality=90)
    return out.getvalue()


def run_pipeline(sid: str):
    try:
        sub = (sb.table("submissions").select("*, clients(*), businesses(*)")
               .eq("id", sid).single().execute().data)
        biz, client = sub["businesses"], sub["clients"]
        _set(sid, status="processing", error=None)

        # Re-runs (Retry button) replace previous results.
        sb.table("detections").delete().eq("submission_id", sid).execute()
        sb.table("quotes").delete().eq("submission_id", sid).execute()

        photo = _to_jpeg(sb.storage.from_("car-photos").download(sub["image_path"]))
        detections, annotated = detect(photo)
        for d in detections:
            d["severity"] = severity(d["area_pct"], biz)

        rules = sb.table("pricing_rules").select("*").eq("business_id", biz["id"]).execute().data
        quote = build_quote(detections, rules, biz)
        car = " ".join(str(x) for x in (sub.get("car_year"), sub["car_make"], sub["car_model"]) if x)
        try:
            summary = describe_damage(photo, detections, car)
        except Exception:  # Gemini outage shouldn't block the quote
            log.exception("gemini failed")
            summary = "\n".join(f"{d['damage_type'].capitalize()} ({d['severity']})" for d in detections) \
                or "No clear damage detected."

        annotated_path = f"{biz['id']}/{sid}_annotated.jpg"
        sb.storage.from_("car-photos").upload(
            annotated_path, annotated, {"content-type": "image/jpeg", "upsert": "true"})
        if detections:
            sb.table("detections").insert([{**d, "submission_id": sid} for d in detections]).execute()
        sb.table("quotes").insert({**quote, "submission_id": sid, "ai_summary": summary}).execute()

        # The quote is done at this point; an email failure shouldn't mark the assessment as failed.
        email_error = None
        try:
            resend_id = send_quote(to=client["email"], client_name=client["name"], business=biz, car=car,
                                   quote=quote, summary=summary, annotated_jpg=annotated)
            sb.table("quotes").update({"email_sent_at": _now(), "resend_id": resend_id}).eq("submission_id", sid).execute()
        except Exception as exc:
            log.exception("email failed for %s", sid)
            email_error = f"Quote ready, but the email was not sent: {exc}"[:500]
        _set(sid, status="completed", error=email_error, annotated_image_path=annotated_path, completed_at=_now())
        log.info("submission %s done: %d detections, total %s", sid, len(detections), quote["total"])
    except Exception as exc:
        log.error("submission %s failed\n%s", sid, traceback.format_exc())
        try:
            _set(sid, status="failed", error=str(exc)[:500])
        except Exception:
            log.exception("could not mark failed")

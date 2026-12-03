"""Quote email via Resend."""
import base64
import html
import os

import resend

resend.api_key = os.environ["RESEND_API_KEY"]
FROM = os.environ["RESEND_FROM_EMAIL"]  # e.g. "Quotes <quotes@yourdomain.com>"
PHOTO_CID = "damage-photo"


def _fmt(amount: float, currency: str) -> str:
    return f"{currency} {amount:,.2f}"


def send_quote(*, to: str, client_name: str, business: dict, car: str, quote: dict | None,
               summary: str, annotated_jpg: bytes) -> str:
    e = html.escape
    color = business.get("brand_color") or "#2563eb"
    name = e(business["name"])
    summary_html = "<br>".join(e(line) for line in summary.splitlines() if line.strip())

    if quote and quote["line_items"]:
        cur = quote["currency"]
        rows = "".join(
            f"<tr><td style='padding:6px 8px;border-bottom:1px solid #eee'>{e(i['repair_label'])}"
            f"<br><small style='color:#666'>{e(i['damage_type'])} · {e(i['severity'])}</small></td>"
            f"<td style='padding:6px 8px;border-bottom:1px solid #eee;text-align:right'>{_fmt(i['price'], cur)}</td></tr>"
            for i in quote["line_items"]
        )
        extra = ""
        if quote["labor_fee"]:
            extra += f"<tr><td style='padding:6px 8px'>Labour / inspection</td><td style='padding:6px 8px;text-align:right'>{_fmt(quote['labor_fee'], cur)}</td></tr>"
        if quote["tax"]:
            extra += f"<tr><td style='padding:6px 8px'>Tax</td><td style='padding:6px 8px;text-align:right'>{_fmt(quote['tax'], cur)}</td></tr>"
        quote_html = (
            "<h3 style='margin:24px 0 8px'>Estimated quote</h3>"
            f"<table style='width:100%;border-collapse:collapse;font-size:14px'>{rows}{extra}"
            f"<tr><td style='padding:10px 8px;font-weight:bold'>Total</td>"
            f"<td style='padding:10px 8px;text-align:right;font-weight:bold'>{_fmt(quote['total'], cur)}</td></tr></table>"
            "<p style='color:#666;font-size:12px'>This is an automated estimate based on your photo. "
            "The final price is confirmed after an in-person inspection.</p>"
        )
        subject = f"Your repair estimate from {business['name']}: {_fmt(quote['total'], cur)}"
    else:
        quote_html = (
            "<p>We couldn't detect clear damage in the photo you sent. Please reply with a closer, "
            "well-lit photo of the damaged area, or contact us directly.</p>"
        )
        subject = f"About your repair request at {business['name']}"

    contact = " · ".join(e(x) for x in (business.get("phone"), business.get("email"), business.get("address")) if x)
    body = f"""<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222">
  <div style="background:{e(color)};color:#fff;padding:16px 20px;border-radius:8px 8px 0 0"><h2 style="margin:0">{name}</h2></div>
  <div style="padding:20px;border:1px solid #eee;border-top:none;border-radius:0 0 8px 8px">
    <p>Hi {e(client_name)},</p>
    <p>Thanks for sending us photos of your <b>{e(car)}</b>. Here is our assessment:</p>
    <div style="margin:16px 0;border:1px solid #e3e1da;border-radius:8px;overflow:hidden">
      <img src="cid:{PHOTO_CID}" alt="Your photo with the detected damage outlined" width="560"
           style="display:block;width:100%;max-width:560px;height:auto;border:0">
      <div style="padding:8px 12px;background:#f4f3ef;color:#6f6d67;font-size:12px">
        Your photo, with each damaged area we found outlined and labelled.
      </div>
    </div>
    <h3 style="margin:16px 0 8px">Damage assessment</h3>
    <p style="font-size:14px;line-height:1.5">{summary_html}</p>
    {quote_html}
    <p>Reply to this email to book a repair.</p>
    <p style="color:#666;font-size:12px">{contact}</p>
  </div></div>"""

    # Demo mode: without a verified Resend domain you can only email yourself,
    # so send everything to that address and show who it was meant for.
    redirect = os.environ.get("RESEND_REDIRECT_TO", "").strip()
    if redirect:
        subject = f"[for {to}] {subject}"
        to = redirect

    params = {
        "from": FROM,
        "to": [to],
        "subject": subject,
        "html": body,
        # Embedded in the body via cid:, and also downloadable as an attachment.
        "attachments": [{
            "filename": "damage-assessment.jpg",
            "content": base64.b64encode(annotated_jpg).decode(),
            "content_type": "image/jpeg",
            "content_id": PHOTO_CID,
        }],
    }
    if business.get("email"):
        params["reply_to"] = business["email"]
    return resend.Emails.send(params)["id"]

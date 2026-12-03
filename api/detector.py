"""YOLO damage detection. Ported from cardd_yolo/app.py (same model, thresholds, imgsz)."""
import io
from pathlib import Path

import cv2
from PIL import Image, ImageOps
from ultralytics import YOLO

MODEL_PATH = Path(__file__).resolve().parent / "best.pt"
model = YOLO(str(MODEL_PATH))

# Per-class confidence thresholds chosen to maximise F1 on the CarDD validation set.
CLASS_THRESHOLDS = {
    "dent": 0.30,
    "scratch": 0.40,
    "crack": 0.40,
    "glass shatter": 0.75,
    "lamp broken": 0.65,
    "tire flat": 0.50,
}


def detect(image_bytes: bytes) -> tuple[list[dict], bytes]:
    """Return (detections, annotated JPEG bytes). area_pct = box area / image area * 100."""
    image = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert("RGB")
    w, h = image.size
    result = model.predict(image, conf=min(CLASS_THRESHOLDS.values()), imgsz=640, device="cpu", verbose=False)[0]
    if len(result.boxes):
        keep = [float(p) >= CLASS_THRESHOLDS[model.names[int(c)]] for c, p in zip(result.boxes.cls, result.boxes.conf)]
        result = result[keep]

    detections = []
    for box, c, p in zip(result.boxes.xyxy.tolist(), result.boxes.cls.tolist(), result.boxes.conf.tolist()):
        x1, y1, x2, y2 = box
        detections.append({
            "damage_type": model.names[int(c)],
            "confidence": round(float(p), 4),
            "bbox": {"x1": round(x1), "y1": round(y1), "x2": round(x2), "y2": round(y2)},
            "area_pct": round((x2 - x1) * (y2 - y1) / (w * h) * 100, 3),
        })
    detections.sort(key=lambda d: -d["confidence"])

    ok, buf = cv2.imencode(".jpg", result.plot(), [cv2.IMWRITE_JPEG_QUALITY, 88])  # plot() is BGR
    return detections, buf.tobytes() if ok else image_bytes

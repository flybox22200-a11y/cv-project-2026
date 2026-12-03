"""Gemini writes the human-readable damage description. It never sets prices."""
import os

from google import genai
from google.genai import types

client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")


def describe_damage(image_bytes: bytes, detections: list[dict], car: str) -> str:
    if not detections:
        found = "The detection model found no damage."
    else:
        found = "\n".join(
            f"- {d['damage_type']} ({d['severity']}, {d['area_pct']:.1f}% of image, confidence {d['confidence']:.0%})"
            for d in detections
        )
    prompt = (
        f"You are an auto body damage assessor writing for a customer. Car: {car}.\n"
        f"An object-detection model found:\n{found}\n\n"
        "Write a short damage assessment for the customer. Describe ONLY the damage items listed above: one line "
        "per item giving its location on the car, what it is and its severity (e.g. 'Rear windshield severely "
        "shattered'). Use the severities given. Do not add damage that is not in the list, and do not comment on "
        "the car's general condition, age, dirt or rust. If a listed item is hard to see in the photo, say it will "
        "be confirmed at inspection. Do not mention prices, the model or confidence scores. Plain text, no markdown."
    )
    res = client.models.generate_content(
        model=MODEL,
        contents=[types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"), prompt],
    )
    return (res.text or "").strip()

"""Severity from box area and quote calculation from the business's pricing rules."""
from decimal import ROUND_HALF_UP, Decimal


def severity(area_pct: float, business: dict) -> str:
    if area_pct < float(business["minor_max_pct"]):
        return "minor"
    if area_pct < float(business["moderate_max_pct"]):
        return "moderate"
    return "severe"


def _money(x) -> Decimal:
    return Decimal(str(x)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def build_quote(detections: list[dict], rules: list[dict], business: dict) -> dict:
    by_key = {(r["damage_type"], r["severity"]): r for r in rules}
    items = []
    for d in detections:
        rule = by_key.get((d["damage_type"], d["severity"]))
        items.append({
            "damage_type": d["damage_type"],
            "severity": d["severity"],
            "repair_label": rule["repair_label"] if rule else f"{d['damage_type']} repair (price on inspection)",
            "price": float(_money(rule["price"])) if rule else 0.0,
        })
    subtotal = _money(sum(Decimal(str(i["price"])) for i in items))
    labor = _money(business.get("labor_fee") or 0) if items else Decimal("0.00")
    tax = _money((subtotal + labor) * Decimal(str(business.get("tax_rate") or 0)) / 100)
    return {
        "line_items": items,
        "subtotal": float(subtotal),
        "labor_fee": float(labor),
        "tax": float(tax),
        "total": float(subtotal + labor + tax),
        "currency": business.get("currency") or "USD",
    }

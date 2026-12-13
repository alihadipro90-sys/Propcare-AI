from app.services.gemini_client import get_active_gemini
import json
import os
import re
from google import genai
from app.config import get_settings


def verify_contractor_quote(issue_description: str, city: str, quoted_amount_pkr: float) -> dict:
    settings = get_settings()
    api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
    if api_key:
        try:
            client = genai.Client(api_key=api_key)
            prompt = (
                f"You are a Pakistani residential maintenance cost auditor in {city}, Pakistan. "
                f"Issue: {issue_description}. Contractor Quoted: PKR {quoted_amount_pkr}. "
                "Determine the realistic standard market repair cost (labor + basic parts in PKR). "
                'Return ONLY valid JSON: {"market_benchmark_pkr": <number>, "ai_justification": "<concise 2-sentence explanation stating market rate vs quoted PKR and whether it is overpriced>"}'
            )
            response = client.models.generate_content(model=(get_active_gemini()[1] or 'gemini-2.0-flash'), contents=prompt)
            raw_text = (response.text or "").strip()
            match = re.search(r"\{.*\}", raw_text, re.DOTALL)
            data = json.loads(match.group(0)) if match else {}
            benchmark = float(data.get("market_benchmark_pkr", 0))
            if benchmark > 0:
                variance = round(((quoted_amount_pkr - benchmark) / benchmark) * 100, 2)
                justification = data.get(
                    "ai_justification",
                    f"Market benchmark in {city} is PKR {benchmark:,.0f} versus quoted PKR {quoted_amount_pkr:,.0f}.",
                )
                return {
                    "market_benchmark_pkr": benchmark,
                    "variance_percent": variance,
                    "is_overcharged_alert": variance > 20,
                    "ai_justification": justification,
                }
        except Exception:
            pass
    desc = issue_description.lower()
    if any(k in desc for k in ("plumb", "pipe", "tap", "leak", "geyser")):
        benchmark = 2500.0
    elif any(k in desc for k in ("electr", "breaker", "wire", "motor")):
        benchmark = 2800.0
    elif any(k in desc for k in ("ac", "hvac", "cool")):
        benchmark = 3500.0
    else:
        benchmark = 2200.0
    variance = round(((quoted_amount_pkr - benchmark) / benchmark) * 100, 2)
    note = f"exceeds standard {city} rates by {variance:.0f}%, triggering an automatic overcharge alert." if variance > 20 else f"is within acceptable {city} market range."
    return {
        "market_benchmark_pkr": benchmark,
        "variance_percent": variance,
        "is_overcharged_alert": variance > 20,
        "ai_justification": f"Standard repair cost for {issue_description} in {city} averages PKR {benchmark:,.0f}. Quoted PKR {quoted_amount_pkr:,.0f} {note}",
    }

import json
import re
from google import genai
from app.config import get_settings


def verify_contractor_quote(
    issue_description: str,
    city: str,
    quoted_amount_pkr: float,
) -> dict:
    settings = get_settings()

    # Safe fallback if GEMINI_API_KEY is not configured yet during local API testing
    if not settings.GEMINI_API_KEY:
        benchmark = 2000.0
        variance = round(((quoted_amount_pkr - benchmark) / benchmark) * 100, 2)
        return {
            "market_benchmark_pkr": benchmark,
            "variance_percent": variance,
            "is_overcharged_alert": variance > 20,
            "ai_justification": (
                f"Estimated baseline rate for '{issue_description}' in {city} is PKR {benchmark:,.0f}. "
                f"Quoted PKR {quoted_amount_pkr:,.0f} reflects a {variance:.1f}% variance (fallback mode: add GEMINI_API_KEY)."
            ),
        }

    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    prompt = (
        f"Estimate the current Pakistani market repair cost (labor + basic material in PKR) "
        f"for this residential maintenance issue in {city}, Pakistan:\n"
        f"Issue: {issue_description}\n"
        f"Contractor Quoted Amount: PKR {quoted_amount_pkr}\n\n"
        f"Return ONLY valid JSON with keys:\n"
        f'{{"market_benchmark_pkr": <number>, "ai_justification": "<concise 2-sentence comparison>"}}'
    )

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config={"tools": [{"google_search": {}}]},
    )

    raw_text = (response.text or "").strip()
    match = re.search(r"\{.*\}", raw_text, re.DOTALL)
    data = json.loads(match.group(0)) if match else {}

    benchmark = float(data.get("market_benchmark_pkr", 2000.0))
    if benchmark <= 0:
        benchmark = 2000.0

    variance = round(((quoted_amount_pkr - benchmark) / benchmark) * 100, 2)
    justification = data.get(
        "ai_justification",
        f"Market benchmark in {city} is PKR {benchmark:,.0f} compared to quoted PKR {quoted_amount_pkr:,.0f}.",
    )

    return {
        "market_benchmark_pkr": benchmark,
        "variance_percent": variance,
        "is_overcharged_alert": variance > 20,
        "ai_justification": justification,
    }
import os
from google import genai
from app.config import get_settings

# Cache the resolved active Flash model across requests
_ACTIVE_MODEL: str | None = None


def get_active_gemini():
    global _ACTIVE_MODEL
    settings = get_settings()
    api_key = getattr(settings, 'GEMINI_API_KEY', '') or os.getenv('GEMINI_API_KEY', '')
    if not api_key:
        return None, None
    client = genai.Client(api_key=api_key)
    if _ACTIVE_MODEL:
        return client, _ACTIVE_MODEL
    preferred = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite']
    try:
        available = []
        for m in client.models.list():
            name = getattr(m, 'name', '').replace('models/', '')
            actions = getattr(m, 'supported_actions', []) or []
            if 'flash' in name.lower() and (not actions or 'generateContent' in actions):
                available.append(name)
        for candidate in preferred:
            if candidate in available:
                _ACTIVE_MODEL = candidate
                return client, _ACTIVE_MODEL
        if available:
            _ACTIVE_MODEL = available[0]
            return client, _ACTIVE_MODEL
    except Exception:
        pass
    _ACTIVE_MODEL = 'gemini-2.0-flash'
    return client, _ACTIVE_MODEL

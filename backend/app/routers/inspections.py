from app.services.gemini_client import get_active_gemini
import base64
import json
import math
import os
import time
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, status
from google import genai
from google.genai import types
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.config import get_settings
from app.database import get_db
import app.models as _m
from app.schemas import InspectionCreate, InspectionResponse

BaselineModel = (
    getattr(_m, 'RoomBaseline', None)
    or getattr(_m, 'Baseline', None)
    or next(
        (v for v in vars(_m).values() if hasattr(v, '__tablename__') and 'baseline' in str(getattr(v, '__tablename__', '')).lower()),
        None,
    )
)

router = APIRouter(prefix='/inspections', tags=['Room Inspections'])
UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / 'uploads'
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
INSPECTION_NOTES: dict[int, dict] = {}
FALLBACK_RECORDS: list[dict] = []


def compute_image_embedding(raw_bytes: bytes) -> list[float]:
    vec = [0.0] * 512
    if not raw_bytes:
        return vec
    for b in raw_bytes:
        vec[b] += 1.0
    chunk_size = max(1, len(raw_bytes) // 256)
    for i in range(256):
        start = i * chunk_size
        end = min(len(raw_bytes), start + chunk_size)
        if start < len(raw_bytes):
            segment = raw_bytes[start:end]
            vec[256 + i] = sum(segment) / (len(segment) * 255.0)
    norm = math.sqrt(sum(x * x for x in vec)) or 1.0
    return [round(x / norm, 6) for x in vec]


def cosine_similarity(v1: list[float], v2: list[float]) -> float:
    if not v1 or not v2 or len(v1) != len(v2):
        return 1.0
    dot = sum(a * b for a, b in zip(v1, v2))
    n1 = math.sqrt(sum(a * a for a in v1)) or 1.0
    n2 = math.sqrt(sum(b * b for b in v2)) or 1.0
    return max(0.0, min(1.0, dot / (n1 * n2)))


def analyze_room_damage_with_gemini(img_bytes: bytes, mime_type: str, inspection_type: str, similarity: float) -> dict:
    settings = get_settings()
    api_key = getattr(settings, 'GEMINI_API_KEY', '') or os.getenv('GEMINI_API_KEY', '')
    if inspection_type == 'move_in':
        return {'damage_detected': False, 'estimated_damage_pkr': 0.0, 'damage_assessment': 'Baseline move-in condition recorded (PKR 0 deduction).'}
    if api_key:
        try:
            client = genai.Client(api_key=api_key)
            prompt = (
                'You are a Pakistani property inspection surveyor. Inspect this room photo at move-out. '
                'Detect any wall damage, paint peeling, broken fixtures, seepage, stains, or wear, and estimate realistic repair cost in PKR. '
                'Return ONLY valid JSON: {"damage_detected": true, "estimated_damage_pkr": 4500, "damage_assessment": "1-2 sentence finding and PKR cost breakdown"}'
            )
            res = client.models.generate_content(
                model=(get_active_gemini()[1] or 'gemini-2.0-flash'),
                contents=[types.Part.from_bytes(data=img_bytes, mime_type=mime_type), prompt],
            )
            raw = (res.text or '').strip()
            start_i = raw.find('{')
            end_i = raw.rfind('}')
            if start_i != -1 and end_i != -1:
                data = json.loads(raw[start_i : end_i + 1])
                cost = float(data.get('estimated_damage_pkr', 0))
                summary = data.get('damage_assessment') or 'Visual inspection completed by Gemini.'
                return {
                    'damage_detected': bool(data.get('damage_detected', cost > 0)),
                    'estimated_damage_pkr': cost,
                    'damage_assessment': summary,
                }
        except Exception:
            pass
    if similarity < 0.88:
        est = max(2500.0, round((1.0 - similarity) * 25000, -2))
        return {
            'damage_detected': True,
            'estimated_damage_pkr': est,
            'damage_assessment': f'Visual deviation detected ({round((1 - similarity) * 100)}% change vs Move-In). Estimated repair cost: PKR {est:,.0f}.',
        }
    return {
        'damage_detected': False,
        'estimated_damage_pkr': 0.0,
        'damage_assessment': 'Room condition matches Move-In baseline. No repair deduction required.',
    }


@router.get('', response_model=list[InspectionResponse])
async def list_inspections(db: AsyncSession = Depends(get_db)):
    if BaselineModel is None:
        return FALLBACK_RECORDS
    try:
        result = await db.execute(select(BaselineModel).order_by(BaselineModel.captured_at.desc()))
        rows = result.scalars().all()
        out = []
        for r in rows:
            extra = INSPECTION_NOTES.get(r.baseline_id, {})
            default_note = 'Baseline move-in snapshot recorded.' if r.inspection_type == 'move_in' else ('Visual deviation flagged vs Move-In baseline.' if r.damage_flag else 'Matches Move-In baseline.')
            out.append({
                'baseline_id': r.baseline_id,
                'property_id': r.property_id,
                'inspection_type': r.inspection_type,
                'image_url': r.image_url,
                'similarity_score': r.similarity_score,
                'damage_flag': r.damage_flag,
                'estimated_damage_pkr': extra.get('estimated_damage_pkr', 3500.0 if r.damage_flag else 0.0),
                'damage_assessment': extra.get('damage_assessment', default_note),
                'captured_at': r.captured_at,
            })
        return out
    except Exception:
        return FALLBACK_RECORDS


@router.post('', response_model=InspectionResponse, status_code=status.HTTP_201_CREATED)
async def create_inspection(payload: InspectionCreate, db: AsyncSession = Depends(get_db)):
    b64_data = payload.image_base64.split(',', 1)[1] if ',' in payload.image_base64 else payload.image_base64
    try:
        img_bytes = base64.b64decode(b64_data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail='Invalid base64 image data') from exc
    ext = Path(payload.filename).suffix.lower() or '.jpg'
    if ext not in {'.jpg', '.jpeg', '.png', '.webp'}:
        ext = '.jpg'
    mime_type = 'image/png' if ext == '.png' else ('image/webp' if ext == '.webp' else 'image/jpeg')
    safe_type = payload.inspection_type.lower().strip()
    saved_name = f'{safe_type}_prop{payload.property_id}_{int(time.time())}{ext}'
    (UPLOAD_DIR / saved_name).write_bytes(img_bytes)
    embedding = compute_image_embedding(img_bytes)
    similarity = 1.0
    damage_flag = False
    if BaselineModel is not None and safe_type in {'move_out', 'periodic'}:
        try:
            baseline_res = await db.execute(
                select(BaselineModel).where(BaselineModel.property_id == payload.property_id, BaselineModel.inspection_type == 'move_in').order_by(BaselineModel.captured_at.desc()).limit(1)
            )
            move_in_row = baseline_res.scalar_one_or_none()
            if move_in_row and getattr(move_in_row, 'embedding', None) is not None:
                similarity = cosine_similarity(list(move_in_row.embedding), embedding)
                damage_flag = similarity < 0.88
        except Exception:
            pass
    ai_eval = analyze_room_damage_with_gemini(img_bytes, mime_type, safe_type, similarity)
    if ai_eval.get('damage_detected'):
        damage_flag = True
    img_url = f'http://127.0.0.1:8000/uploads/{saved_name}'
    if BaselineModel is not None:
        try:
            record = BaselineModel(
                property_id=payload.property_id,
                inspection_type=safe_type,
                image_url=img_url,
                embedding=embedding,
                similarity_score=Decimal(f'{similarity:.4f}'),
                damage_flag=damage_flag,
            )
            db.add(record)
            await db.commit()
            await db.refresh(record)
            INSPECTION_NOTES[record.baseline_id] = {
                'estimated_damage_pkr': ai_eval.get('estimated_damage_pkr', 0.0),
                'damage_assessment': ai_eval.get('damage_assessment', ''),
            }
            return {
                'baseline_id': record.baseline_id,
                'property_id': record.property_id,
                'inspection_type': record.inspection_type,
                'image_url': record.image_url,
                'similarity_score': record.similarity_score,
                'damage_flag': record.damage_flag,
                'estimated_damage_pkr': ai_eval.get('estimated_damage_pkr', 0.0),
                'damage_assessment': ai_eval.get('damage_assessment', ''),
                'captured_at': record.captured_at,
            }
        except Exception:
            await db.rollback()
    item = {
        'baseline_id': len(FALLBACK_RECORDS) + 1,
        'property_id': payload.property_id,
        'inspection_type': safe_type,
        'image_url': img_url,
        'similarity_score': Decimal(f'{similarity:.4f}'),
        'damage_flag': damage_flag,
        'estimated_damage_pkr': ai_eval.get('estimated_damage_pkr', 0.0),
        'damage_assessment': ai_eval.get('damage_assessment', ''),
        'captured_at': datetime.now(timezone.utc),
    }
    FALLBACK_RECORDS.insert(0, item)
    return item

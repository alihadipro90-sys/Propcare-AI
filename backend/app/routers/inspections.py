import base64
import json
import logging
import math
import os
import time
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from google import genai
from google.genai import types
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import get_db
from app.models import Property, RoomBaseline
from app.schemas import InspectionCreate, InspectionResponse
from app.services.gemini_client import get_active_gemini

router = APIRouter(prefix="/inspections", tags=["Room Inspections"])
UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
logger = logging.getLogger(__name__)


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


def analyze_room_damage_with_gemini(
    img_bytes: bytes, mime_type: str, inspection_type: str, similarity: float
) -> dict:
    settings = get_settings()
    api_key = getattr(settings, "GEMINI_API_KEY", "") or os.getenv("GEMINI_API_KEY", "")
    if inspection_type == "move_in":
        return {
            "damage_detected": False,
            "estimated_damage_pkr": 0.0,
            "damage_assessment": "Move-in baseline recorded.",
        }
    if api_key:
        try:
            client = genai.Client(api_key=api_key)
            prompt = (
                "You are a Pakistani property inspection surveyor. Inspect this room photo at move-out. "
                "Detect wall damage, paint peeling, broken fixtures, seepage, stains, or wear, and estimate "
                'repair cost in PKR. Return ONLY JSON: {"damage_detected": true, '
                '"estimated_damage_pkr": 4500, "damage_assessment": "1-2 sentence finding"}'
            )
            res = client.models.generate_content(
                model=(get_active_gemini()[1] or "gemini-2.0-flash"),
                contents=[types.Part.from_bytes(data=img_bytes, mime_type=mime_type), prompt],
            )
            raw = (res.text or "").strip()
            start_i = raw.find("{")
            end_i = raw.rfind("}")
            if start_i != -1 and end_i != -1:
                data = json.loads(raw[start_i : end_i + 1])
                cost = float(data.get("estimated_damage_pkr", 0))
                summary = data.get("damage_assessment") or "Visual inspection completed by Gemini."
                return {
                    "damage_detected": bool(data.get("damage_detected", cost > 0)),
                    "estimated_damage_pkr": cost,
                    "damage_assessment": summary,
                }
        except Exception:
            pass
    if similarity < 0.88:
        estimate = max(2500.0, round((1.0 - similarity) * 25000, -2))
        return {
            "damage_detected": True,
            "estimated_damage_pkr": estimate,
            "damage_assessment": (
                f"Visual deviation detected ({round((1 - similarity) * 100)}% change vs Move-In). "
                f"Estimated repair cost: PKR {estimate:,.0f}."
            ),
        }
    return {
        "damage_detected": False,
        "estimated_damage_pkr": 0.0,
        "damage_assessment": "Room condition matches Move-In baseline.",
    }


@router.get("", response_model=list[InspectionResponse])
async def list_inspections(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(RoomBaseline).order_by(RoomBaseline.captured_at.desc())
    )
    return result.scalars().all()


@router.delete("/{baseline_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_inspection(baseline_id: int, db: AsyncSession = Depends(get_db)):
    record = await db.get(RoomBaseline, baseline_id)
    if not record:
        raise HTTPException(status_code=404, detail="Inspection not found")

    image_path = Path(urlparse(record.image_url).path)
    upload_dir = UPLOAD_DIR.resolve()
    image_file = (upload_dir / image_path.name).resolve()
    is_uploaded_image = (
        image_path.parent.name == "uploads"
        and image_file.parent == upload_dir
        and image_path.name not in {"", ".", ".."}
    )

    await db.delete(record)
    try:
        await db.commit()
    except Exception:
        await db.rollback()
        raise

    if is_uploaded_image:
        try:
            image_file.unlink(missing_ok=True)
        except OSError as exc:
            logger.exception("Could not remove uploaded inspection image %s", image_file)
            raise HTTPException(
                status_code=500,
                detail="Inspection record was deleted, but its uploaded image could not be removed",
            ) from exc

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("", response_model=InspectionResponse, status_code=status.HTTP_201_CREATED)
async def create_inspection(
    payload: InspectionCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    property_record = await db.get(Property, payload.property_id)
    if not property_record:
        raise HTTPException(status_code=404, detail="Property not found")

    encoded_image = payload.image_base64.split(",", 1)[-1]
    try:
        img_bytes = base64.b64decode(encoded_image, validate=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Invalid base64 image data") from exc

    extension = Path(payload.filename).suffix.lower() or ".jpg"
    if extension not in {".jpg", ".jpeg", ".png", ".webp"}:
        extension = ".jpg"
    mime_type = "image/png" if extension == ".png" else (
        "image/webp" if extension == ".webp" else "image/jpeg"
    )
    inspection_type = payload.inspection_type.lower().strip()
    if inspection_type not in {"move_in", "move_out", "periodic"}:
        raise HTTPException(status_code=422, detail="Invalid inspection type")

    saved_name = f"{inspection_type}_prop{payload.property_id}_{time.time_ns()}{extension}"
    (UPLOAD_DIR / saved_name).write_bytes(img_bytes)
    embedding = compute_image_embedding(img_bytes)
    similarity = 1.0
    damage_flag = False

    if inspection_type in {"move_out", "periodic"}:
        baseline_result = await db.execute(
            select(RoomBaseline)
            .where(
                RoomBaseline.property_id == payload.property_id,
                RoomBaseline.inspection_type == "move_in",
            )
            .order_by(RoomBaseline.captured_at.desc())
            .limit(1)
        )
        move_in_record = baseline_result.scalar_one_or_none()
        if move_in_record and move_in_record.embedding is not None:
            similarity = cosine_similarity(list(move_in_record.embedding), embedding)
            damage_flag = similarity < 0.88

    assessment = analyze_room_damage_with_gemini(
        img_bytes, mime_type, inspection_type, similarity
    )
    damage_flag = damage_flag or assessment["damage_detected"]
    image_url = f"{str(request.base_url).rstrip('/')}/uploads/{saved_name}"
    record = RoomBaseline(
        property_id=payload.property_id,
        inspection_type=inspection_type,
        image_url=image_url,
        embedding=embedding,
        similarity_score=Decimal(f"{similarity:.4f}"),
        damage_flag=damage_flag,
        estimated_damage_pkr=Decimal(str(assessment["estimated_damage_pkr"])),
        damage_assessment=assessment["damage_assessment"],
    )
    db.add(record)
    try:
        await db.commit()
        await db.refresh(record)
    except Exception:
        await db.rollback()
        raise
    return record

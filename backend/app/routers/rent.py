from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Property, RentRecord
from app.schemas import RentRecordCreate, RentRecordResponse, RentStatusUpdate

router = APIRouter(prefix="/rent", tags=["Rent Ledger"])
VALID_RENT_STATUSES = {"PAID", "PENDING", "UNPAID"}


@router.get("", response_model=list[RentRecordResponse])
async def list_rent_records(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(RentRecord).order_by(RentRecord.rent_id.desc()))
    return result.scalars().all()


@router.post("", response_model=RentRecordResponse, status_code=status.HTTP_201_CREATED)
async def create_rent_record(
    payload: RentRecordCreate, db: AsyncSession = Depends(get_db)
):
    if payload.status not in VALID_RENT_STATUSES:
        raise HTTPException(status_code=422, detail="Invalid rent status")
    if not await db.get(Property, payload.property_id):
        raise HTTPException(status_code=404, detail="Property not found")

    record = RentRecord(**payload.model_dump())
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


@router.patch("/{rent_id}/status", response_model=RentRecordResponse)
async def update_rent_status(
    rent_id: int, payload: RentStatusUpdate, db: AsyncSession = Depends(get_db)
):
    if payload.status not in VALID_RENT_STATUSES:
        raise HTTPException(status_code=422, detail="Invalid rent status")
    record = await db.get(RentRecord, rent_id)
    if not record:
        raise HTTPException(status_code=404, detail="Rent record not found")

    record.status = payload.status
    await db.commit()
    await db.refresh(record)
    return record

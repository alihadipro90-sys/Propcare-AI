from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Property, User
from app.schemas import PropertyCreate, PropertyResponse

router = APIRouter(prefix="/properties", tags=["Properties"])


@router.get("", response_model=list[PropertyResponse])
async def list_properties(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Property).order_by(Property.property_id))
    return result.scalars().all()


@router.post("", response_model=PropertyResponse, status_code=status.HTTP_201_CREATED)
async def create_property(payload: PropertyCreate, db: AsyncSession = Depends(get_db)):
    landlord = await db.get(User, payload.landlord_id)
    if not landlord:
        raise HTTPException(status_code=404, detail="Landlord user not found")

    prop = Property(**payload.model_dump())
    db.add(prop)
    await db.commit()
    await db.refresh(prop)
    return prop
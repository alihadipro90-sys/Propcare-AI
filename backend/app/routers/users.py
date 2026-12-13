from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
import app.models as _m
from app.schemas import UserResponse

UserModel = getattr(_m, 'User', None)
router = APIRouter(prefix='/users', tags=['Users & Roles'])


@router.get('', response_model=list[UserResponse])
async def list_users(db: AsyncSession = Depends(get_db)):
    if UserModel is None:
        return []
    res = await db.execute(select(UserModel).order_by(UserModel.user_id.asc()))
    return res.scalars().all()

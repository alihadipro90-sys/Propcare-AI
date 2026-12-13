from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
import app.models as _m

UserModel = getattr(_m, 'User', None)
TicketModel = (
    getattr(_m, 'Ticket', None)
    or getattr(_m, 'MaintenanceTicket', None)
    or next(
        (v for v in vars(_m).values() if hasattr(v, '__tablename__') and 'ticket' in str(getattr(v, '__tablename__', '')).lower()),
        None,
    )
)

router = APIRouter(prefix='/tickets', tags=['Maintenance Tickets'])


class TicketStatusUpdate(BaseModel):
    status: str


@router.get('')
async def list_tickets(db: AsyncSession = Depends(get_db)):
    if TicketModel is None:
        return []
    if UserModel is not None:
        stmt = (
            select(TicketModel, UserModel.phone_number)
            .outerjoin(UserModel, TicketModel.tenant_id == UserModel.user_id)
            .order_by(TicketModel.ticket_id.desc())
        )
        rows = (await db.execute(stmt)).all()
        return [
            {
                'ticket_id': t.ticket_id,
                'property_id': t.property_id,
                'tenant_id': t.tenant_id,
                'sender_phone': phone or '923001234567',
                'category': t.category,
                'urgency_level': t.urgency_level,
                'raw_text': t.raw_text,
                'transcribed_text': getattr(t, 'transcribed_text', None),
                'status': t.status,
                'created_at': t.created_at,
            }
            for t, phone in rows
        ]
    res = await db.execute(select(TicketModel).order_by(TicketModel.ticket_id.desc()))
    return res.scalars().all()


@router.patch('/{ticket_id}/status')
async def update_ticket_status(ticket_id: int, payload: TicketStatusUpdate, db: AsyncSession = Depends(get_db)):
    ticket = await db.get(TicketModel, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail='Ticket not found')
    ticket.status = payload.status
    await db.commit()
    await db.refresh(ticket)
    return ticket

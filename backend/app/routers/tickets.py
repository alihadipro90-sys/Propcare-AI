from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models import MaintenanceTicket, User

router = APIRouter(prefix="/tickets", tags=["Maintenance Tickets"])


class TicketStatusUpdate(BaseModel):
    status: str


@router.get("")
async def list_tickets(db: AsyncSession = Depends(get_db)):
    stmt = (
        select(MaintenanceTicket, User.phone_number)
        .outerjoin(User, MaintenanceTicket.tenant_id == User.user_id)
        .order_by(MaintenanceTicket.ticket_id.desc())
    )
    rows = (await db.execute(stmt)).all()
    out = []
    for t, phone in rows:
        out.append({
            "ticket_id": t.ticket_id,
            "property_id": t.property_id,
            "tenant_id": t.tenant_id,
            "sender_phone": phone or "923001234567",
            "category": t.category,
            "urgency_level": t.urgency_level,
            "raw_text": t.raw_text,
            "transcribed_text": getattr(t, "transcribed_text", None),
            "status": t.status,
            "created_at": t.created_at,
        })
    return out


@router.patch("/{ticket_id}/status")
async def update_ticket_status(ticket_id: int, payload: TicketStatusUpdate, db: AsyncSession = Depends(get_db)):
    ticket = await db.get(MaintenanceTicket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = payload.status
    await db.commit()
    await db.refresh(ticket)
    return ticket

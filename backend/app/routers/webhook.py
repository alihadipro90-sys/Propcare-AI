from typing import Optional
from fastapi import APIRouter, Depends, Form, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from twilio.twiml.messaging_response import MessagingResponse

from app.database import get_db
from app.models import Property, Ticket, User

router = APIRouter(prefix="/webhook", tags=["WhatsApp Webhook"])


def _twiml_reply(message: str) -> Response:
    twiml = MessagingResponse()
    twiml.message(message)
    return Response(content=str(twiml), media_type="application/xml")


def _infer_category(text: str) -> str:
    lower = text.lower()
    if any(w in lower for w in ("leak", "pipe", "sink", "tap", "water", "plumb")):
        return "plumbing"
    if any(w in lower for w in ("wire", "breaker", "light", "socket", "electric", "power")):
        return "electrical"
    if any(w in lower for w in ("ac", "hvac", "cooling", "heater", "fan")):
        return "hvac"
    if any(w in lower for w in ("wall", "crack", "roof", "door", "ceiling")):
        return "structural"
    return "other"


@router.post("/whatsapp")
async def whatsapp_webhook(
    From: str = Form(...),
    Body: str = Form(""),
    NumMedia: int = Form(0),
    MediaUrl0: Optional[str] = Form(None),
    MediaContentType0: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
):
    clean_phone = From.replace("whatsapp:", "").strip()

    user_result = await db.execute(select(User).where(User.phone_number == clean_phone))
    tenant = user_result.scalar_one_or_none()
    if not tenant:
        return _twiml_reply(
            "PropCare AI: Phone number not registered. Please contact your landlord."
        )

    # Resolve tenant's property from latest ticket, or fallback to first property
    prev_ticket_res = await db.execute(
        select(Ticket.property_id)
        .where(Ticket.tenant_id == tenant.user_id)
        .order_by(Ticket.created_at.desc())
        .limit(1)
    )
    property_id = prev_ticket_res.scalar_one_or_none()

    if property_id is None:
        prop_res = await db.execute(select(Property.property_id).limit(1))
        property_id = prop_res.scalar_one_or_none()

    if property_id is None:
        return _twiml_reply("PropCare AI: No property linked to your account yet.")

    ticket = Ticket(
        property_id=property_id,
        tenant_id=tenant.user_id,
        category=_infer_category(Body),
        urgency_level="medium",
        raw_text=Body or "[Media message received]",
        media_url=MediaUrl0 if NumMedia > 0 else None,
        status="open",
    )
    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)

    return _twiml_reply(
        f"PropCare AI: Complaint logged under Ticket #{ticket.ticket_id}. Your landlord has been notified."
    )
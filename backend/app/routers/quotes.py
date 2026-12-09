import asyncio
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import ContractorQuote, Ticket
from app.schemas import QuoteCreate, QuoteDecisionUpdate, QuoteResponse
from app.services.gemini_verifier import verify_contractor_quote

router = APIRouter(prefix="/quotes", tags=["Contractor Quotes"])


@router.get("", response_model=list[QuoteResponse])
async def list_quotes(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ContractorQuote).order_by(ContractorQuote.created_at.desc())
    )
    return result.scalars().all()


@router.post("", response_model=QuoteResponse, status_code=status.HTTP_201_CREATED)
async def create_quote(payload: QuoteCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Ticket)
        .options(selectinload(Ticket.property))
        .where(Ticket.ticket_id == payload.ticket_id)
    )
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    issue_desc = ticket.raw_text or ticket.transcribed_text or ticket.category
    city = ticket.property.city if ticket.property else "Gujrat"

    verification = await asyncio.to_thread(
        verify_contractor_quote, issue_desc, city, payload.quoted_amount_pkr
    )

    quote = ContractorQuote(
        ticket_id=payload.ticket_id,
        contractor_name=payload.contractor_name,
        quoted_amount_pkr=Decimal(str(payload.quoted_amount_pkr)),
        market_benchmark_pkr=Decimal(str(verification["market_benchmark_pkr"])),
        variance_percent=Decimal(str(verification["variance_percent"])),
        is_overcharged_alert=verification["is_overcharged_alert"],
        ai_justification=verification["ai_justification"],
        approval_status="pending",
    )
    if ticket.status == "open":
        ticket.status = "quoted"

    db.add(quote)
    await db.commit()
    await db.refresh(quote)
    return quote


@router.patch("/{quote_id}/decision", response_model=QuoteResponse)
async def decide_quote(
    quote_id: int,
    payload: QuoteDecisionUpdate,
    db: AsyncSession = Depends(get_db),
):
    quote = await db.get(ContractorQuote, quote_id)
    if not quote:
        raise HTTPException(status_code=404, detail="Quote not found")

    quote.approval_status = payload.approval_status
    if payload.approval_status == "approved":
        ticket = await db.get(Ticket, quote.ticket_id)
        if ticket:
            ticket.status = "approved"

    await db.commit()
    await db.refresh(quote)
    return quote
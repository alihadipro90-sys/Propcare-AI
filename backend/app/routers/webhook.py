import asyncio
import json
import os
import re
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi.responses import PlainTextResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.config import get_settings
from app.database import get_db
from app.models import ContractorQuote, Property, Ticket, User
from app.services.gemini_client import get_active_gemini
from app.services.gemini_verifier import verify_contractor_quote

router = APIRouter(prefix='/webhook', tags=['WhatsApp Webhook'])


def _keyword_triage(text: str) -> tuple[str, str]:
    lower = text.lower()
    category = 'other'
    if any(w in lower for w in ('leak', 'pipe', 'sink', 'tap', 'water', 'plumb', 'geyser')):
        category = 'plumbing'
    elif any(w in lower for w in ('wire', 'breaker', 'light', 'socket', 'electric', 'power', 'spark')):
        category = 'electrical'
    elif any(w in lower for w in ('ac', 'hvac', 'cooling', 'heater', 'fan', 'gas')):
        category = 'hvac'
    elif any(w in lower for w in ('wall', 'crack', 'roof', 'door', 'ceiling', 'paint')):
        category = 'structural'

    urgency = 'medium'
    if any(w in lower for w in ('spark', 'fire', 'flood', 'burst', 'emergency', 'urgent', 'shock')):
        urgency = 'critical'
    elif any(w in lower for w in ('badly', 'no water', 'no power', 'stopped', 'broken')):
        urgency = 'high'
    return category, urgency


def _ai_triage_complaint(text: str) -> tuple[str, str]:
    client, model_name = get_active_gemini()
    if client and model_name:
        try:
            prompt = (
                'Classify this tenant maintenance message into category and urgency. '
                'Allowed category: plumbing, electrical, hvac, structural, other. '
                'Allowed urgency: critical, high, medium, low. '
                f'Message: {text}. '
                'Return ONLY JSON: {"category": "plumbing", "urgency_level": "high"}'
            )
            res = client.models.generate_content(model=model_name, contents=prompt)
            match = re.search(r'\{.*\}', (res.text or '').strip(), re.DOTALL)
            if match:
                data = json.loads(match.group(0))
                cat = str(data.get('category', 'other')).lower().strip()
                urg = str(data.get('urgency_level', 'medium')).lower().strip()
                if cat not in {'plumbing', 'electrical', 'hvac', 'structural', 'other'}:
                    cat = 'other'
                if urg not in {'critical', 'high', 'medium', 'low'}:
                    urg = 'medium'
                return cat, urg
        except Exception:
            pass
    return _keyword_triage(text)


def _parse_contractor_quote(text: str) -> tuple[int, float] | None:
    # Matches contractor WhatsApp messages like: QUOTE #4 PKR 9500 or Quote ticket 4: 8000
    m = re.search(r'quote\s*(?:for\s*)?(?:ticket\s*)?#?(\d+)\D+(\d+(?:\.\d+)?)', text, re.IGNORECASE)
    if not m:
        return None
    return int(m.group(1)), float(m.group(2))


@router.get('/whatsapp')
async def verify_meta_webhook(
    hub_mode: str = Query(default='', alias='hub.mode'),
    hub_verify_token: str = Query(default='', alias='hub.verify_token'),
    hub_challenge: str = Query(default='', alias='hub.challenge'),
):
    settings = get_settings()
    expected = getattr(settings, 'WHATSAPP_VERIFY_TOKEN', '') or os.getenv('WHATSAPP_VERIFY_TOKEN', 'propcare_verify_2026')
    if hub_mode == 'subscribe' and (not expected or hub_verify_token == expected):
        return PlainTextResponse(content=hub_challenge, status_code=200)
    raise HTTPException(status_code=403, detail='Invalid webhook verify token')


@router.post('/whatsapp')
async def whatsapp_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    content_type = request.headers.get('content-type', '').lower()
    raw_phone = ''
    message_text = ''
    requested_property_id = None
    is_form = False

    if 'application/x-www-form-urlencoded' in content_type or 'multipart/form-data' in content_type:
        is_form = True
        form_data = await request.form()
        raw_phone = str(form_data.get('From', '')).replace('whatsapp:', '').strip()
        message_text = str(form_data.get('Body', '')).strip()
    else:
        payload = await request.json()
        requested_property_id = payload.get('property_id')
        if 'entry' in payload:
            entries = payload.get('entry') or []
            changes = (entries[0].get('changes') or []) if entries else []
            value = changes[0].get('value', {}) if changes else {}
            messages = value.get('messages') or []
            if not messages:
                return {'status': 'ignored', 'reason': 'non-message webhook event'}
            msg = messages[0]
            raw_phone = str(msg.get('from', '')).strip()
            message_text = str((msg.get('text') or {}).get('body', '')).strip()
        else:
            raw_phone = str(payload.get('sender_phone') or payload.get('from') or '').strip()
            message_text = str(payload.get('raw_text') or payload.get('body') or '').strip()

    clean_phone = re.sub(r'[^0-9]', '', raw_phone)
    if not clean_phone:
        raise HTTPException(status_code=400, detail='A sender phone number is required')
    if not message_text:
        message_text = '[Media message received]'

    # Branch A: Contractor WhatsApp Quote -> Auto-audit with Gemini and queue for Landlord Approve/Reject
    parsed_quote = _parse_contractor_quote(message_text)
    if parsed_quote is not None:
        target_ticket_id, quoted_pkr = parsed_quote
        t_res = await db.execute(
            select(Ticket).options(selectinload(Ticket.property)).where(Ticket.ticket_id == target_ticket_id)
        )
        ticket = t_res.scalar_one_or_none()
        if not ticket:
            raise HTTPException(status_code=404, detail=f'Ticket #{target_ticket_id} not found')

        c_res = await db.execute(select(User).where(User.phone_number == clean_phone))
        contractor = c_res.scalar_one_or_none()
        if not contractor:
            contractor = User(full_name=f'Contractor +{clean_phone}', phone_number=clean_phone, role='contractor')
            db.add(contractor)
            await db.flush()

        issue_desc = ticket.raw_text or ticket.transcribed_text or ticket.category
        city = ticket.property.city if ticket.property else 'Gujrat'
        audit = await asyncio.to_thread(verify_contractor_quote, issue_desc, city, quoted_pkr)

        quote = ContractorQuote(
            ticket_id=ticket.ticket_id,
            contractor_name=contractor.full_name,
            quoted_amount_pkr=Decimal(str(quoted_pkr)),
            market_benchmark_pkr=Decimal(str(audit['market_benchmark_pkr'])),
            variance_percent=Decimal(str(audit['variance_percent'])),
            is_overcharged_alert=audit['is_overcharged_alert'],
            ai_justification=audit['ai_justification'],
            approval_status='pending',
        )
        if ticket.status == 'open':
            ticket.status = 'quoted'
        db.add(quote)
        await db.commit()
        await db.refresh(quote)
        return {
            'status': 'ok',
            'type': 'quote',
            'quote_id': quote.quote_id,
            'ticket_id': quote.ticket_id,
        }

    # Branch B: Tenant WhatsApp Complaint -> AI Triage & Ticket Creation
    user_res = await db.execute(select(User).where(User.phone_number == clean_phone))
    tenant = user_res.scalar_one_or_none()
    if not tenant:
        tenant = User(full_name=f'Tenant +{clean_phone}', phone_number=clean_phone, role='tenant')
        db.add(tenant)
        await db.flush()

    property_id = int(requested_property_id) if requested_property_id else None
    if property_id is None:
        prev_res = await db.execute(
            select(Ticket.property_id).where(Ticket.tenant_id == tenant.user_id).order_by(Ticket.created_at.desc()).limit(1)
        )
        property_id = prev_res.scalar_one_or_none()
    if property_id is None:
        first_prop = await db.execute(select(Property.property_id).order_by(Property.property_id.asc()).limit(1))
        property_id = first_prop.scalar_one_or_none()
    if property_id is None:
        raise HTTPException(status_code=400, detail='No properties exist in database yet')

    category, urgency_level = _ai_triage_complaint(message_text)
    ticket = Ticket(
        property_id=property_id,
        tenant_id=tenant.user_id,
        category=category,
        urgency_level=urgency_level,
        raw_text=message_text,
        status='open',
    )
    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)

    if is_form:
        xml = f'<Response><Message>PropCare AI: Complaint logged under Ticket #{ticket.ticket_id}.</Message></Response>'
        return Response(content=xml, media_type='application/xml')

    return {
        'status': 'ok',
        'type': 'ticket',
        'ticket_id': ticket.ticket_id,
        'property_id': ticket.property_id,
        'tenant_id': ticket.tenant_id,
        'sender_phone': clean_phone,
        'category': ticket.category,
        'urgency_level': ticket.urgency_level,
    }

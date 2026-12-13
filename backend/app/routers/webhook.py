import json
import os
import re
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi.responses import PlainTextResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.config import get_settings
from app.database import get_db
from app.models import Property, Ticket, User
from app.services.gemini_client import get_active_gemini

router = APIRouter(prefix='/webhook', tags=['WhatsApp Webhook'])


def _keyword_triage(text: str) -> tuple[str, str]:
    # Fallback rule-based classification if Gemini API is offline or rate-limited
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
    # Classify maintenance category and urgency using Gemini AI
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


@router.get('/whatsapp')
async def verify_meta_webhook(
    hub_mode: str = Query(default='', alias='hub.mode'),
    hub_verify_token: str = Query(default='', alias='hub.verify_token'),
    hub_challenge: str = Query(default='', alias='hub.challenge'),
):
    # Meta WhatsApp Cloud API webhook verification handshake
    settings = get_settings()
    expected = getattr(settings, 'WHATSAPP_VERIFY_TOKEN', '') or os.getenv('WHATSAPP_VERIFY_TOKEN', 'propcare_verify_2026')
    if hub_mode == 'subscribe' and (not expected or hub_verify_token == expected):
        return PlainTextResponse(content=hub_challenge, status_code=200)
    raise HTTPException(status_code=403, detail='Invalid webhook verify token')


@router.post('/whatsapp')
async def whatsapp_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    # Supports Meta WhatsApp Cloud API JSON, Dashboard WhatsApp Intake JSON, and legacy Form payloads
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
                # Meta delivery/read status update event
                return {'status': 'ignored', 'reason': 'non-message webhook event'}
            msg = messages[0]
            raw_phone = str(msg.get('from', '')).strip()
            message_text = str((msg.get('text') or {}).get('body', '')).strip()
        else:
            raw_phone = str(payload.get('sender_phone') or payload.get('from') or '').strip()
            message_text = str(payload.get('raw_text') or payload.get('body') or '').strip()

    clean_phone = re.sub(r'[^0-9]', '', raw_phone) or '923001234567'
    if not message_text:
        message_text = '[Media message received]'

    # Lookup existing tenant by phone number or auto-register new WhatsApp sender
    user_res = await db.execute(select(User).where(User.phone_number == clean_phone))
    tenant = user_res.scalar_one_or_none()
    if not tenant:
        tenant = User(
            full_name=f'Tenant +{clean_phone}',
            phone_number=clean_phone,
            role='tenant',
        )
        db.add(tenant)
        await db.flush()

    # Resolve target property (explicit simulator selection -> tenant history -> first property)
    property_id = int(requested_property_id) if requested_property_id else None
    if property_id is None:
        prev_res = await db.execute(
            select(Ticket.property_id)
            .where(Ticket.tenant_id == tenant.user_id)
            .order_by(Ticket.created_at.desc())
            .limit(1)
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
        'ticket_id': ticket.ticket_id,
        'property_id': ticket.property_id,
        'sender_phone': clean_phone,
        'category': ticket.category,
        'urgency_level': ticket.urgency_level,
    }

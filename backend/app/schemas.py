from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict


class PropertyCreate(BaseModel):
    landlord_id: int
    title: str
    address: str
    city: str
    unit_number: str
    monthly_rent_pkr: Decimal


class PropertyResponse(PropertyCreate):
    model_config = ConfigDict(from_attributes=True)

    property_id: int
    created_at: datetime


class TicketStatusUpdate(BaseModel):
    status: str
    sender_phone: Optional[str] = None


class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    ticket_id: int
    property_id: int
    tenant_id: int
    category: str
    urgency_level: str
    raw_text: Optional[str] = None
    transcribed_text: Optional[str] = None
    media_url: Optional[str] = None
    status: str
    sender_phone: Optional[str] = None
    created_at: datetime


class QuoteCreate(BaseModel):
    ticket_id: int
    contractor_name: str
    quoted_amount_pkr: Decimal


class QuoteDecisionUpdate(BaseModel):
    approval_status: str


class QuoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    quote_id: int
    ticket_id: int
    contractor_name: str
    quoted_amount_pkr: Decimal
    market_benchmark_pkr: Optional[Decimal] = None
    variance_percent: Optional[Decimal] = None
    is_overcharged_alert: bool
    ai_justification: Optional[str] = None
    approval_status: str
    created_at: datetime

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: int
    full_name: str
    email: Optional[str] = None
    phone_number: Optional[str] = None
    role: str


class InspectionCreate(BaseModel):
    property_id: int
    inspection_type: str
    filename: str
    image_base64: str


class InspectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    baseline_id: int
    property_id: int
    inspection_type: str
    image_url: str
    similarity_score: Optional[Decimal] = None
    damage_flag: bool
    estimated_damage_pkr: Optional[float] = 0.0
    damage_assessment: Optional[str] = None
    captured_at: datetime


class RentRecordCreate(BaseModel):
    property_id: int
    tenant_name: str
    billing_month: str
    amount_pkr: Decimal
    status: str = "PENDING"


class RentStatusUpdate(BaseModel):
    status: str


class RentRecordResponse(RentRecordCreate):
    model_config = ConfigDict(from_attributes=True)

    rent_id: int
    created_at: datetime

from datetime import datetime
from decimal import Decimal
from typing import Optional

from pgvector.sqlalchemy import Vector
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone_number: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    email: Mapped[Optional[str]] = mapped_column(String(255), unique=True, nullable=True)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    password_hash: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    properties: Mapped[list["Property"]] = relationship(
        back_populates="landlord", cascade="all, delete-orphan"
    )
    tickets: Mapped[list["Ticket"]] = relationship(
        back_populates="tenant", cascade="all, delete-orphan"
    )


class Property(Base):
    __tablename__ = "properties"

    property_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    landlord_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    unit_number: Mapped[str] = mapped_column(String(50), nullable=False)
    monthly_rent_pkr: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    landlord: Mapped["User"] = relationship(back_populates="properties")
    tickets: Mapped[list["Ticket"]] = relationship(
        back_populates="property", cascade="all, delete-orphan"
    )
    room_baselines: Mapped[list["RoomBaseline"]] = relationship(
        back_populates="property", cascade="all, delete-orphan"
    )


class Ticket(Base):
    __tablename__ = "tickets"

    ticket_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    property_id: Mapped[int] = mapped_column(
        ForeignKey("properties.property_id", ondelete="CASCADE"), nullable=False, index=True
    )
    tenant_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True
    )
    category: Mapped[str] = mapped_column(String(30), nullable=False, default="other")
    urgency_level: Mapped[str] = mapped_column(String(20), nullable=False, default="medium")
    raw_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    transcribed_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    media_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="open", index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    property: Mapped["Property"] = relationship(back_populates="tickets")
    tenant: Mapped["User"] = relationship(back_populates="tickets")
    quotes: Mapped[list["ContractorQuote"]] = relationship(
        back_populates="ticket", cascade="all, delete-orphan"
    )


class ContractorQuote(Base):
    __tablename__ = "contractor_quotes"

    quote_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    ticket_id: Mapped[int] = mapped_column(
        ForeignKey("tickets.ticket_id", ondelete="CASCADE"), nullable=False, index=True
    )
    contractor_name: Mapped[str] = mapped_column(String(150), nullable=False)
    quoted_amount_pkr: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    market_benchmark_pkr: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    variance_percent: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    is_overcharged_alert: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    ai_justification: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    approval_status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    ticket: Mapped["Ticket"] = relationship(back_populates="quotes")


class RoomBaseline(Base):
    __tablename__ = "room_baselines"

    baseline_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    property_id: Mapped[int] = mapped_column(
        ForeignKey("properties.property_id", ondelete="CASCADE"), nullable=False, index=True
    )
    inspection_type: Mapped[str] = mapped_column(String(20), nullable=False)
    image_url: Mapped[str] = mapped_column(Text, nullable=False)
    embedding: Mapped[Optional[list[float]]] = mapped_column(Vector(512), nullable=True)
    similarity_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 4), nullable=True)
    damage_flag: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    estimated_damage_pkr: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    damage_assessment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    captured_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    property: Mapped["Property"] = relationship(back_populates="room_baselines")


class RentRecord(Base):
    __tablename__ = "rent_records"

    rent_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    property_id: Mapped[int] = mapped_column(
        ForeignKey("properties.property_id", ondelete="CASCADE"), nullable=False, index=True
    )
    tenant_name: Mapped[str] = mapped_column(String(150), nullable=False)
    billing_month: Mapped[str] = mapped_column(String(30), nullable=False)
    amount_pkr: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="PENDING")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
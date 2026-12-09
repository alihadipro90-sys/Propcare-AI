import asyncio
from decimal import Decimal
from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models import ContractorQuote, Property, Ticket, User


async def seed_data() -> None:
    async with AsyncSessionLocal() as session:
        # Prevent duplicate seeding if already populated
        existing = await session.execute(select(User).limit(1))
        if existing.scalar_one_or_none():
            print("Database already seeded. Skipping.")
            return

        # 1. Users: 1 Landlord + 2 Tenants (replace tenant phone numbers with your real WhatsApp test numbers in E.164 format)
        landlord = User(
            full_name="Haider ali",
            phone_number="+923491844421",
            email="rajahaider7896@gmail.com",
            role="landlord",
        )
        tenant_1 = User(
            full_name="Muhammad Hadi",
            phone_number="+923477906409", 
            email="hadi47622@gmail.com",
            role="landlord",
        )
        tenant_2 = User(
            full_name="Bilal Ahmed",
            phone_number="+923217654321",  
            email="bilal.tenant@propcare.pk",
            role="tenant",
        )
        session.add_all([landlord, tenant_1, tenant_2])
        await session.flush()

        # 2. Properties: 2 Properties in Gujrat
        prop_1 = Property(
            landlord_id=landlord.user_id,
            title="Al-Madina Apartments",
            address="G.T. Road, near Aziz Bhatti Hospital",
            city="Gujrat",
            unit_number="Unit 4B",
            monthly_rent_pkr=Decimal("35000.00"),
        )
        prop_2 = Property(
            landlord_id=landlord.user_id,
            title="Model Town Residency",
            address="Block C, Model Town",
            city="Gujrat",
            unit_number="Flat 2A",
            monthly_rent_pkr=Decimal("42000.00"),
        )
        session.add_all([prop_1, prop_2])
        await session.flush()

        # 3. Tickets: 3 Sample Maintenance Tickets
        ticket_1 = Ticket(
            property_id=prop_1.property_id,
            tenant_id=tenant_1.user_id,
            category="plumbing",
            urgency_level="high",
            raw_text="Kitchen sink mixer tap is leaking continuously in Unit 4B.",
            status="quoted",
        )
        ticket_2 = Ticket(
            property_id=prop_2.property_id,
            tenant_id=tenant_2.user_id,
            category="electrical",
            urgency_level="critical",
            raw_text="Main circuit breaker is tripping every 10 minutes in Flat 2A.",
            status="quoted",
        )
        ticket_3 = Ticket(
            property_id=prop_1.property_id,
            tenant_id=tenant_1.user_id,
            category="hvac",
            urgency_level="medium",
            raw_text="Split AC in bedroom is blowing warm air and needs gas check.",
            status="open",
        )
        session.add_all([ticket_1, ticket_2, ticket_3])
        await session.flush()

        # 4. Contractor Quotes: 1 Overcharged + 1 Fair Quote
        quote_1 = ContractorQuote(
            ticket_id=ticket_1.ticket_id,
            contractor_name="Ustad Aslam Plumbing",
            quoted_amount_pkr=Decimal("6500.00"),
            market_benchmark_pkr=Decimal("2000.00"),
            variance_percent=Decimal("225.00"),
            is_overcharged_alert=True,
            ai_justification=(
                "Standard kitchen sink mixer replacement labor and basic fittings in Gujrat "
                "average PKR 1,800–2,200. The quoted PKR 6,500 is 225% above market benchmark."
            ),
            approval_status="pending",
        )
        quote_2 = ContractorQuote(
            ticket_id=ticket_2.ticket_id,
            contractor_name="Al-Noor Electric Works",
            quoted_amount_pkr=Decimal("2200.00"),
            market_benchmark_pkr=Decimal("2000.00"),
            variance_percent=Decimal("10.00"),
            is_overcharged_alert=False,
            ai_justification=(
                "Replacing a residential main circuit breaker including electrician visit in Gujrat "
                "typically costs PKR 1,800–2,300. This quote falls within normal market range."
            ),
            approval_status="pending",
        )
        session.add_all([quote_1, quote_2])

        await session.commit()
        print("Seeded successfully: 1 landlord, 2 tenants, 2 properties, 3 tickets, 2 quotes.")


if __name__ == "__main__":
    asyncio.run(seed_data())
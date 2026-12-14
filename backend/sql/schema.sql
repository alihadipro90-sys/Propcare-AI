CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Users (landlords, tenants, contractors)
CREATE TABLE IF NOT EXISTS users (
    user_id       SERIAL PRIMARY KEY,
    full_name     VARCHAR(150) NOT NULL,
    phone_number  VARCHAR(20)  NOT NULL UNIQUE, -- E.164 format e.g. +923001234567
    email         VARCHAR(255) UNIQUE,
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('landlord', 'tenant', 'contractor')),
    password_hash TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Properties
CREATE TABLE IF NOT EXISTS properties (
    property_id      SERIAL PRIMARY KEY,
    landlord_id      INTEGER        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title            VARCHAR(200)   NOT NULL,
    address          TEXT           NOT NULL,
    city             VARCHAR(100)   NOT NULL,
    unit_number      VARCHAR(50)    NOT NULL,
    monthly_rent_pkr NUMERIC(12, 2) NOT NULL CHECK (monthly_rent_pkr >= 0),
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 3. Maintenance Tickets
CREATE TABLE IF NOT EXISTS tickets (
    ticket_id        SERIAL PRIMARY KEY,
    property_id      INTEGER     NOT NULL REFERENCES properties(property_id) ON DELETE CASCADE,
    tenant_id        INTEGER     NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    category         VARCHAR(30) NOT NULL DEFAULT 'other'
                     CHECK (category IN ('plumbing', 'electrical', 'hvac', 'structural', 'other')),
    urgency_level    VARCHAR(20) NOT NULL DEFAULT 'medium'
                     CHECK (urgency_level IN ('low', 'medium', 'high', 'critical')),
    raw_text         TEXT,
    transcribed_text TEXT,
    media_url        TEXT,
    status           VARCHAR(20) NOT NULL DEFAULT 'open'
                     CHECK (status IN ('open', 'quoted', 'approved', 'resolved')),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Contractor Quotes & AI Verification
CREATE TABLE IF NOT EXISTS contractor_quotes (
    quote_id             SERIAL PRIMARY KEY,
    ticket_id            INTEGER        NOT NULL REFERENCES tickets(ticket_id) ON DELETE CASCADE,
    contractor_name      VARCHAR(150)   NOT NULL,
    quoted_amount_pkr    NUMERIC(12, 2) NOT NULL CHECK (quoted_amount_pkr >= 0),
    market_benchmark_pkr NUMERIC(12, 2),
    variance_percent     NUMERIC(6, 2),
    is_overcharged_alert BOOLEAN        NOT NULL DEFAULT FALSE,
    ai_justification     TEXT,
    approval_status      VARCHAR(20)    NOT NULL DEFAULT 'pending'
                         CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    created_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- 5. Room Baselines (Move-In / Move-Out 512-d pgvector embeddings)
CREATE TABLE IF NOT EXISTS room_baselines (
    baseline_id      SERIAL PRIMARY KEY,
    property_id      INTEGER     NOT NULL REFERENCES properties(property_id) ON DELETE CASCADE,
    inspection_type  VARCHAR(20) NOT NULL CHECK (inspection_type IN ('move_in', 'move_out')),
    image_url        TEXT        NOT NULL,
    embedding        VECTOR(512),
    similarity_score NUMERIC(5, 4),
    damage_flag      BOOLEAN     NOT NULL DEFAULT FALSE,
    estimated_damage_pkr NUMERIC(12, 2) NOT NULL DEFAULT 0,
    damage_assessment TEXT,
    captured_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE room_baselines
    ADD COLUMN IF NOT EXISTS estimated_damage_pkr NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE room_baselines
    ADD COLUMN IF NOT EXISTS damage_assessment TEXT;

-- 6. Rent Ledger
CREATE TABLE IF NOT EXISTS rent_records (
    rent_id       SERIAL PRIMARY KEY,
    property_id   INTEGER        NOT NULL REFERENCES properties(property_id) ON DELETE CASCADE,
    tenant_name   VARCHAR(150)   NOT NULL,
    billing_month VARCHAR(30)    NOT NULL,
    amount_pkr    NUMERIC(12, 2) NOT NULL CHECK (amount_pkr >= 0),
    status        VARCHAR(20)    NOT NULL DEFAULT 'PENDING'
                  CHECK (status IN ('PAID', 'PENDING', 'UNPAID')),
    created_at    TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_properties_landlord ON properties(landlord_id);
CREATE INDEX IF NOT EXISTS idx_tickets_property_status ON tickets(property_id, status);
CREATE INDEX IF NOT EXISTS idx_tickets_tenant ON tickets(tenant_id);
CREATE INDEX IF NOT EXISTS idx_quotes_ticket ON contractor_quotes(ticket_id);
CREATE INDEX IF NOT EXISTS idx_baselines_property ON room_baselines(property_id);
CREATE INDEX IF NOT EXISTS idx_rent_records_property ON rent_records(property_id);
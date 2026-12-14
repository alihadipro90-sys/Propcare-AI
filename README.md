# Propcare-AI

PropCare AI is a property maintenance and complaint-management platform. Its backend provides REST APIs for property management, tenant complaints, contractor quotations, AI-assisted quote verification, and WhatsApp webhook intake.

## Backend

The backend is a FastAPI application using asynchronous PostgreSQL access, SQLAlchemy 2.x, Pydantic models, Twilio WhatsApp messaging helpers, and Google Gemini for market-price verification.

### Technology Stack

- **Python:** FastAPI, Uvicorn, Pydantic Settings
- **Database:** PostgreSQL with pgvector
- **ORM:** SQLAlchemy AsyncIO with asyncpg
- **AI:** Google Gemini `gemini-2.5-flash`
- **WhatsApp:** Twilio MessagingResponse webhook formatting
- **API documentation:** Swagger UI and ReDoc

### Backend Structure

```text
backend/
|-- app/
|   |-- main.py                 # FastAPI application and router registration
|   |-- config.py               # Environment-based application settings
|   |-- database.py             # Async SQLAlchemy engine and session management
|   |-- models.py               # SQLAlchemy database models
|   |-- schemas.py              # Pydantic request and response schemas
|   |-- routers/
|   |   |-- properties.py       # Property CRUD endpoints
|   |   |-- tickets.py          # Ticket listing, lookup, and status updates
|   |   |-- quotes.py           # Quote submission and approval workflow
|   |   `-- webhook.py          # Twilio WhatsApp webhook
|   `-- services/
|       `-- gemini_verifier.py  # Gemini quote-market verification
|-- sql/
|   `-- schema.sql              # PostgreSQL and pgvector table schema
|-- seed.py                     # Development seed data
|-- requirements.txt
`-- .env                        # Local environment variables
```

### Backend Diagrams

The diagrams below document the current backend structure and implemented request flows.

#### System Architecture

```mermaid
flowchart LR
    Frontend["Frontend application"] -->|HTTP JSON| API["FastAPI application"]
    Twilio["Twilio WhatsApp"] -->|Form webhook| API
    API --> Properties["Properties router"]
    API --> Tickets["Tickets router"]
    API --> Quotes["Quotes router"]
    API --> Webhook["WhatsApp webhook router"]
    Properties --> DB["Async SQLAlchemy"]
    Tickets --> DB
    Quotes --> DB
    Webhook --> DB
    DB --> PostgreSQL[("PostgreSQL + pgvector")]
    Quotes --> Verifier["Gemini quote verifier"]
    Verifier -->|Gemini API + Google Search grounding| Gemini["Google Gemini"]
```

#### Database Entity Relationships

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : owns
    USERS ||--o{ TICKETS : submits
    PROPERTIES ||--o{ TICKETS : receives
    PROPERTIES ||--o{ ROOM_BASELINES : has
    TICKETS ||--o{ CONTRACTOR_QUOTES : receives

    USERS {
        int user_id PK
        string full_name
        string phone_number UK
        string email UK
        string role
        string password_hash
        datetime created_at
    }

    PROPERTIES {
        int property_id PK
        int landlord_id FK
        string title
        string address
        string city
        string unit_number
        decimal monthly_rent_pkr
        datetime created_at
    }

    TICKETS {
        int ticket_id PK
        int property_id FK
        int tenant_id FK
        string category
        string urgency_level
        string raw_text
        string transcribed_text
        string media_url
        string status
        datetime created_at
    }

    CONTRACTOR_QUOTES {
        int quote_id PK
        int ticket_id FK
        string contractor_name
        decimal quoted_amount_pkr
        decimal market_benchmark_pkr
        decimal variance_percent
        boolean is_overcharged_alert
        string ai_justification
        string approval_status
        datetime created_at
    }

    ROOM_BASELINES {
        int baseline_id PK
        int property_id FK
        string inspection_type
        string image_url
        vector embedding
        decimal similarity_score
        boolean damage_flag
        datetime captured_at
    }
```

#### Contractor Quote Verification Flow

```mermaid
flowchart TD
    A["POST /api/v1/quotes"] --> B["Load ticket and property"]
    B --> C{"Ticket exists?"}
    C -->|No| D["Return 404: Ticket not found"]
    C -->|Yes| E["Choose issue text and property city"]
    E --> F{"GEMINI_API_KEY configured?"}
    F -->|Yes| G["Request benchmark from Gemini with Google Search grounding"]
    G --> H["Read benchmark and justification from response"]
    F -->|No| I["Use fallback benchmark: PKR 2,000"]
    H --> J{"Benchmark missing or non-positive?"}
    J -->|Yes| K["Use fallback benchmark: PKR 2,000"]
    J -->|No| L["Keep Gemini benchmark"]
    I --> M["Calculate variance percentage"]
    K --> M
    L --> M
    M --> N{"Variance greater than 20%?"}
    N -->|Yes| O["Set overcharge alert"]
    N -->|No| P["Clear overcharge alert"]
    O --> Q["Save quote and verification details"]
    P --> Q
    Q --> R{"Ticket status is open?"}
    R -->|Yes| S["Change ticket status to quoted"]
    R -->|No| T["Keep existing ticket status"]
    S --> U["Commit changes and return 201 quote"]
    T --> U
```

#### WhatsApp Complaint Intake Flow

```mermaid
flowchart TD
    Start([Twilio sends WhatsApp form webhook]) --> Phone["Normalize sender phone number"]
    Phone --> Lookup{"Phone exists in users?"}
    Lookup -->|No| Unregistered["Reply: phone number not registered"]
    Lookup -->|Yes| Previous{"Tenant has a previous ticket?"}
    Previous -->|Yes| PreviousProperty["Use property from latest ticket"]
    Previous -->|No| AnyProperty{"Any property exists?"}
    AnyProperty -->|No| NoProperty["Reply: no property linked"]
    AnyProperty -->|Yes| FirstProperty["Use first available property"]
    PreviousProperty --> Classify["Infer category from message keywords"]
    FirstProperty --> Classify
    Classify --> Create["Create open ticket with medium urgency"]
    Create --> Media{"Message includes media?"}
    Media -->|Yes| SaveMedia["Store first media URL"]
    Media -->|No| SaveText["Keep complaint text"]
    SaveMedia --> Commit["Commit ticket to database"]
    SaveText --> Commit
    Commit --> Reply["Reply with ticket number"]
    Unregistered --> End([Return TwiML response])
    NoProperty --> End
    Reply --> End
```

#### Local Development Setup

```mermaid
flowchart TD
    A["Create and activate Python virtual environment"] --> B["Install backend/requirements.txt"]
    B --> C["Configure backend/.env"]
    C --> D["Create PostgreSQL database"]
    D --> E["Apply sql/schema.sql and enable pgvector"]
    E --> F{"Need sample records?"}
    F -->|Yes| G["Run python seed.py"]
    F -->|No| H["Start Uvicorn"]
    G --> H
    H["Start Uvicorn"] --> I["Open API at localhost:8000"]
    I --> J["Use /docs or connect the frontend"]
```

### Database Data Model

The database contains the following models:

- `users`: landlords, tenants, and contractors
- `properties`: property details linked to a landlord
- `tickets`: maintenance complaints linked to a property and tenant
- `contractor_quotes`: contractor bids, market benchmarks, variance, and approval decisions
- `room_baselines`: move-in/move-out inspection records with 512-dimensional pgvector embeddings

Delete behavior is configured with database cascades:

- deleting a user deletes their properties or tickets
- deleting a property deletes its tickets and room baselines
- deleting a ticket deletes its contractor quotes

### Prerequisites

- Python 3.10 or newer
- PostgreSQL 13 or newer
- PostgreSQL `pgvector` extension
- A Google Gemini API key for live market-price verification
- A Twilio WhatsApp sandbox or WhatsApp-compatible Twilio number for live webhook testing

### Local Setup

Open PowerShell in the project directory.

```powershell
cd C:\Users\Hp\OneDrive\Desktop\FYP-Propcare\Propcare-AI\backend

py -m venv .venv
.\.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip
pip install -r requirements.txt
```

Create `backend/.env`:

```env
DATABASE_URL=postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/propcare_db
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
FRONTEND_ORIGIN=
```

`DATABASE_URL` may use either `postgresql://` or `postgresql+asyncpg://`. The application automatically converts a `postgresql://` URL to an asyncpg URL.

### Database Initialization

Create the PostgreSQL database, then initialize the `pgvector` extension and schema:

```powershell
createdb propcare_db
psql "postgresql://postgres:YOUR_PASSWORD@localhost:5432/propcare_db" -f sql/schema.sql
```

On hosted PostgreSQL services such as Supabase, run `sql/schema.sql` in the database SQL editor or execute it with a compatible PostgreSQL connection. The database role must have permission to create the `vector` extension.

### Seed Development Data

After the schema exists, populate sample users, properties, tickets, and quotes:

```powershell
python seed.py
```

The seeder skips execution when at least one user already exists. Update the sample phone numbers and emails in `seed.py` before seeding if they are used in the UI or WhatsApp testing.

### Run the Backend

From `backend/`, start the development server:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend will normally be available at:

- API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

### Run the Frontend

From `frontend/`, create `.env` using `.env.example` and set:

```env
VITE_API_URL=http://127.0.0.1:8000/api/v1
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

The Supabase URL and publishable key configure browser sign-in only. Keep the PostgreSQL
connection string and any Supabase service-role key exclusively in `backend/.env`; never put
server secrets in a `VITE_` variable. The email used to sign in must match a landlord's email
in the backend `users` table to add properties. Start the frontend with:

```powershell
cd ..\frontend
npm run dev
```

The dashboard reads properties, tickets, quotes, inspections, users, and rent records through
the FastAPI API. A failed API request is shown as an error and does not get replaced with
sample or in-memory data. Rent records are stored in the `rent_records` PostgreSQL table.

Health check:

```powershell
curl http://localhost:8000/
```

Expected response:

```json
{
  "status": "ok",
  "service": "PropCare AI Backend"
}
```

### API Routes

All application routes use the `/api/v1` prefix.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Application health check |
| `GET` | `/api/v1/properties` | List properties |
| `POST` | `/api/v1/properties` | Create a property |
| `GET` | `/api/v1/tickets` | List tickets ordered by newest first |
| `GET` | `/api/v1/tickets/{ticket_id}` | Get one ticket |
| `PATCH` | `/api/v1/tickets/{ticket_id}/status` | Update a ticket status |
| `GET` | `/api/v1/quotes` | List contractor quotes ordered by newest first |
| `POST` | `/api/v1/quotes` | Submit a quote and run AI market verification |
| `PATCH` | `/api/v1/quotes/{quote_id}/decision` | Approve or reject a quote |
| `POST` | `/api/v1/webhook/whatsapp` | Receive a Twilio WhatsApp complaint |
| `GET` | `/api/v1/rent` | List rent ledger records |
| `POST` | `/api/v1/rent` | Create a rent ledger record |
| `PATCH` | `/api/v1/rent/{rent_id}/status` | Update a rent record status |
| `DELETE` | `/api/v1/inspections/{baseline_id}` | Delete an inspection and its uploaded image |

Example property request:

```json
{
  "landlord_id": 1,
  "title": "Al-Madina Apartments",
  "address": "G.T. Road, near Aziz Bhatti Hospital",
  "city": "Gujrat",
  "unit_number": "Unit 4B",
  "monthly_rent_pkr": "35000.00"
}
```

Example contractor quote request:

```json
{
  "ticket_id": 1,
  "contractor_name": "Ustad Aslam Plumbing",
  "quoted_amount_pkr": "6500.00"
}
```

Example ticket status update:

```json
{
  "status": "resolved"
}
```

Example quote decision update:

```json
{
  "approval_status": "approved"
}
```

Status values represented by the database are:

- **Tickets:** `open`, `quoted`, `approved`, `resolved`
- **Quotes:** `pending`, `approved`, `rejected`
- **Ticket categories:** `plumbing`, `electrical`, `hvac`, `structural`, `other`
- **Urgency levels:** `low`, `medium`, `high`, `critical`

### AI Quote Verification

When a contractor quote is submitted:

1. The backend loads the related ticket and property.
2. It uses the ticket's raw text, transcribed text, or category as the issue description.
3. Gemini estimates a Pakistani market benchmark for the property city.
4. The backend calculates variance with:

```text
((quoted amount - market benchmark) / market benchmark) * 100
```

5. If variance is greater than `20%`, `is_overcharged_alert` is set to `true`.
6. The benchmark, variance, alert, and AI justification are stored with the quote.

Gemini uses Google Search grounding for its live estimate when `GEMINI_API_KEY` is configured. If the key is missing or the generated response cannot provide a valid benchmark, the service returns a safe fallback benchmark of `PKR 2,000` for local testing.

### WhatsApp Complaint Intake

Configure the Twilio WhatsApp webhook URL as:

```text
https://YOUR-PUBLIC-BACKEND-HOST/api/v1/webhook/whatsapp
```

The webhook expects Twilio form fields such as `From`, `Body`, `NumMedia`, `MediaUrl0`, and `MediaContentType0`. The tenant phone number must exist in the `users` table and use an E.164-compatible value.

The webhook:

- rejects unregistered phone numbers
- finds the tenant's latest property, or uses the first available property
- classifies plumbing, electrical, HVAC, structural, and general issues by keywords
- creates an open maintenance ticket
- stores a media URL when one is included
- returns a TwiML WhatsApp reply

For local Twilio testing, expose port `8000` through a temporary public tunnel or deploy the backend before configuring the Twilio webhook.

### CORS

CORS allows:

- `FRONTEND_ORIGIN`
- `http://127.0.0.1:5173`

Credentials and all HTTP methods and headers are allowed. Update `FRONTEND_ORIGIN` when the frontend is deployed to a different host.

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string used by async SQLAlchemy |
| `GEMINI_API_KEY` | Recommended | Enables live Gemini quote benchmarking |
| `FRONTEND_ORIGIN` | Yes for frontend integration | Allowed browser frontend origin |
| `TWILIO_ACCOUNT_SID` | Optional currently | Twilio account identifier |
| `TWILIO_AUTH_TOKEN` | Optional currently | Twilio authentication token |

Do not commit real credentials or API keys. Add `backend/.env` to `.gitignore` and rotate any credentials that have already been exposed.

### Troubleshooting

**Database connection fails**

- Confirm PostgreSQL is running.
- Confirm the database name, user, password, host, and port.
- If using `postgresql://`, verify that the application can convert it to `postgresql+asyncpg://`.

**Tables or `VECTOR` type are missing**

- Run `sql/schema.sql` against the configured database.
- Ensure the database role can enable the `vector` extension.

**Gemini verification uses the fallback benchmark**

- Confirm `GEMINI_API_KEY` is set in `backend/.env`.
- Restart Uvicorn after changing environment variables.
- Verify the key is valid and has access to Gemini `2.5 Flash`.

**Frontend requests fail with CORS errors**

- Set `FRONTEND_ORIGIN` to the exact frontend protocol and host.
- Restart the backend after updating `.env`.

**WhatsApp requests create no ticket**

- Confirm the sender is stored in `users.phone_number`.
- Use an E.164-compatible phone number such as `+923001234567`.
- Confirm at least one property exists or the tenant has a previous ticket.
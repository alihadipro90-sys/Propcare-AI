# PropCare AI

PropCare AI is a full-stack property maintenance and operations platform for landlords and property teams. It combines a React/Vite dashboard with a FastAPI backend, PostgreSQL persistence, Supabase authentication, Twilio WhatsApp complaint intake, Google Gemini price verification, and AI-assisted room inspection analysis.

## Features

- Supabase sign-in, account creation, password reset, and session handling
- Property management linked to landlord accounts
- Maintenance ticket creation and status updates
- Tenant and role listings
- Contractor quote submission and approval or rejection
- Gemini-powered market benchmarking and overcharge alerts
- WhatsApp complaint intake through Twilio
- Monthly rent ledger and payment-status tracking
- Move-in, move-out, and periodic room photo inspection
- Gemini damage assessment and repair-cost estimation
- Inspection image storage, deletion, and live database status indicators
- Interactive dashboard views, charts, counts, refresh controls, and responsive navigation
- Live API data; the frontend does not replace failed requests with sample data

## Technology Stack

### Frontend

- React 19
- Vite 8
- JavaScript and JSX
- Tailwind CSS 4
- Supabase Auth
- Recharts
- Motion
- Lucide React
- Oxlint

### Backend

- Python 3.10+
- FastAPI
- Uvicorn
- Pydantic and Pydantic Settings
- SQLAlchemy async engine
- asyncpg
- PostgreSQL and pgvector
- Google Gemini
- Twilio
- Supabase Python SDK

## Project Structure

```text
FYP-Propcare/
`-- Propcare-AI/
    |-- frontend/
    |   |-- public/
    |   |   |-- propcare-logo.png
    |   |   `-- propcare-icon.png
    |   |-- src/
    |   |   |-- components/
    |   |   |   |-- auth/
    |   |   |   |   |-- LoginPage.jsx
    |   |   |   |   `-- AuthPropertyVisual.jsx
    |   |   |   |-- dashboard/
    |   |   |   |   |-- Sidebar.jsx
    |   |   |   |   |-- KpiStrip.jsx
    |   |   |   |   |-- LiveMarquee.jsx
    |   |   |   |   |-- PropertiesView.jsx
    |   |   |   |   |-- TicketFeed.jsx
    |   |   |   |   |-- TicketStatusChart.jsx
    |   |   |   |   |-- QuotePanel.jsx
    |   |   |   |   |-- QuoteAuditChart.jsx
    |   |   |   |   |-- LedgerBaselinesView.jsx
    |   |   |   |   `-- UsersRolesTable.jsx
    |   |   |   `-- ui/
    |   |   |-- lib/
    |   |   |   `-- supabase.js
    |   |   |-- services/
    |   |   |   `-- api.js
    |   |   |-- App.jsx
    |   |   |-- main.jsx
    |   |   `-- index.css
    |   |-- .env.example
    |   |-- package.json
    |   `-- vite.config.js
    |
    `-- backend/
        |-- app/
        |   |-- main.py
        |   |-- config.py
        |   |-- database.py
        |   |-- models.py
        |   |-- schemas.py
        |   |-- routers/
        |   |   |-- users.py
        |   |   |-- properties.py
        |   |   |-- tickets.py
        |   |   |-- quotes.py
        |   |   |-- inspections.py
        |   |   |-- rent.py
        |   |   `-- webhook.py
        |   `-- services/
        |       |-- gemini_client.py
        |       `-- gemini_verifier.py
        |-- sql/
        |   `-- schema.sql
        |-- uploads/
        |-- seed.py
        |-- requirements.txt
        `-- .env
```

## System Architecture

```mermaid
flowchart LR
    User["Landlord or property user"] --> Browser["React 19 dashboard"]
    Browser -->|Supabase Auth| Supabase["Supabase Auth"]
    Browser -->|VITE_API_URL /api/v1| FastAPI["FastAPI backend"]

    Tenant["Tenant"] --> Twilio["Twilio WhatsApp"]
    Twilio -->|Webhook form data| FastAPI

    FastAPI --> Users["Users router"]
    FastAPI --> Properties["Properties router"]
    FastAPI --> Tickets["Tickets router"]
    FastAPI --> Quotes["Quotes router"]
    FastAPI --> Inspections["Inspections router"]
    FastAPI --> Rent["Rent router"]
    FastAPI --> Webhook["WhatsApp webhook"]

    Users --> ORM["SQLAlchemy async sessions"]
    Properties --> ORM
    Tickets --> ORM
    Quotes --> ORM
    Inspections --> ORM
    Rent --> ORM
    Webhook --> ORM

    ORM --> PostgreSQL[("PostgreSQL + pgvector")]
    FastAPI --> Gemini["Google Gemini"]
    FastAPI --> Uploads["Backend uploads directory"]
```

## Frontend Architecture

```mermaid
flowchart TD
    Main["main.jsx"] --> App["App.jsx"]
    App --> Auth{"Supabase session?"}
    Auth -->|No session| Login["LoginPage"]
    Auth -->|Session found| Snapshot["fetchDashboardSnapshot"]

    Login --> Supabase["Supabase Auth"]
    Supabase --> App

    Snapshot --> PropertiesAPI["/properties"]
    Snapshot --> TicketsAPI["/tickets"]
    Snapshot --> QuotesAPI["/quotes"]
    Snapshot --> InspectionsAPI["/inspections"]
    Snapshot --> UsersAPI["/users"]
    Snapshot --> RentAPI["/rent"]

    App --> Overview["Overview"]
    App --> Tickets["Tickets view"]
    App --> Quotes["Quotes view"]
    App --> Properties["Properties view"]
    App --> Ledger["Rent and baselines view"]

    Overview --> KPI["KPI strip"]
    Overview --> Chart1["Quote audit chart"]
    Overview --> Chart2["Ticket status chart"]
    Overview --> Feed["Ticket feed"]
    Overview --> QuotePanel["Quote panel"]
    Overview --> Roles["Users and roles"]

    Properties --> PropertyActions["Create property"]
    Tickets --> TicketActions["Create or update ticket"]
    Quotes --> QuoteActions["Create or decide quote"]
    Ledger --> RentActions["Add or update rent"]
    Ledger --> InspectionActions["Upload or delete inspection"]
```

## Frontend Dashboard

The responsive dashboard contains five navigation views:

| View | Main responsibilities |
|---|---|
| Overview | KPIs, quote audit chart, ticket status chart, ticket feed, quote panel, and users table |
| Tickets | Maintenance tickets, urgency, category, property, tenant, and status updates |
| Quotes | Contractor submissions, AI benchmarks, overcharge flags, approval, and rejection |
| Properties | Managed property listing and property creation |
| Rent and Baselines | Rent ledger, rent status updates, room photo upload, Gemini inspection, and inspection deletion |

The dashboard loads all live collections in parallel. A failed backend request is shown in the dashboard error banner and no mock or in-memory fallback replaces the missing live data.

## Authentication Flow

```mermaid
sequenceDiagram
    actor User
    participant Login as LoginPage
    participant Supabase
    participant App
    participant API as FastAPI
    participant DB as PostgreSQL

    User->>Login: Enter email and password
    Login->>Supabase: signInWithPassword
    Supabase-->>Login: Authenticated session
    Login->>App: onAuthenticated(user)
    App->>API: GET properties, tickets, quotes,<br/>inspections, users, rent
    API->>DB: Execute async SQLAlchemy queries
    DB-->>API: Live records
    API-->>App: JSON collections
    App->>DB: Match authenticated email to users table
    App-->>User: Render role-aware dashboard
```

The email used to sign in must match a user email in the backend `users` table. Only a matching landlord profile can create a property.

## Database Entity Relationships

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : owns
    USERS ||--o{ TICKETS : submits
    PROPERTIES ||--o{ TICKETS : receives
    PROPERTIES ||--o{ ROOM_BASELINES : has
    PROPERTIES ||--o{ RENT_RECORDS : has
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
        decimal estimated_damage_pkr
        text damage_assessment
        boolean damage_flag
        datetime captured_at
    }

    RENT_RECORDS {
        int rent_id PK
        int property_id FK
        string tenant_name
        string billing_month
        decimal amount_pkr
        string status
        datetime created_at
    }
```

## Data Flow

```mermaid
sequenceDiagram
    actor Landlord
    participant React as React dashboard
    participant API as FastAPI
    participant SQL as SQLAlchemy
    participant DB as PostgreSQL
    participant Gemini

    Landlord->>React: Create or change record
    React->>API: HTTP JSON request
    API->>SQL: Validate and prepare model operation
    SQL->>DB: Execute PostgreSQL statement
    DB-->>SQL: Result
    SQL-->>API: Pydantic response model

    opt Quote market verification
        API->>Gemini: Analyze issue and quoted amount
        Gemini-->>API: Market benchmark and justification
    end

    opt Room photo inspection
        React->>API: POST compressed image
        API->>API: Save upload and process inspection
        API->>Gemini: Analyze room damage
        Gemini-->>API: Damage assessment and estimate
    end

    API-->>React: 2xx JSON response
    React-->>Landlord: Update view optimistically or refresh
```

## Contractor Quote Verification

```mermaid
flowchart TD
    Start["POST /api/v1/quotes"] --> Load["Load ticket and property"]
    Load --> Exists{"Ticket exists?"}
    Exists -->|No| NotFound["Return 404"]
    Exists -->|Yes| Issue["Select issue text and city"]
    Issue --> Configured{"GEMINI_API_KEY configured?"}
    Configured -->|Yes| Request["Ask Gemini for a Pakistani market benchmark"]
    Request --> Valid{"Valid positive benchmark?"}
    Configured -->|No| CategoryFallback["Use category or local fallback benchmark"]
    Valid -->|No| CategoryFallback
    Valid -->|Yes| Benchmark["Use Gemini benchmark"]
    Benchmark --> Variance["Calculate variance"]
    CategoryFallback --> Variance
    Variance --> High{"Variance greater than 20%?"}
    High -->|Yes| Alert["Set overcharge alert"]
    High -->|No| Clear["Clear overcharge alert"]
    Alert --> Save["Save quote verification fields"]
    Clear --> Save
    Save --> Status{"Ticket is open?"}
    Status -->|Yes| Quoted["Set ticket status to quoted"]
    Status -->|No| Keep["Keep existing ticket status"]
    Quoted --> Commit["Commit and return quote"]
    Keep --> Commit
```

Variance is calculated as:

```text
((quoted amount - market benchmark) / market benchmark) * 100
```

## Room Inspection Flow

```mermaid
flowchart TD
    Upload["User selects property, inspection type, and image"] --> Compress["Compress image to JPEG data URL"]
    Compress --> Post["POST /api/v1/inspections"]
    Post --> SaveFile["Save image under backend/uploads"]
    SaveFile --> Analyze{"Gemini inspection available?"}
    Analyze -->|Yes| Gemini["Analyze room image"]
    Gemini --> Assessment["Create damage assessment and repair estimate"]
    Analyze -->|No| Fallback["Create local inspection fallback"]
    Assessment --> Record["Create room baseline record"]
    Fallback --> Record
    Record --> List["Refresh inspection cards"]
    List --> Delete{"User deletes inspection?"}
    Delete -->|Yes| RemoveDB["Delete database record"]
    RemoveDB --> RemoveFile["Delete stored image"]
    Delete -->|No| End["Keep inspection"]
```

## WhatsApp Complaint Intake

```mermaid
flowchart TD
    Start(["Twilio sends WhatsApp webhook"]) --> Normalize["Normalize From phone number"]
    Normalize --> Lookup["Find user in users table"]
    Lookup --> Registered{"Phone registered?"}
    Registered -->|No| Reject["Reply: phone not registered"]
    Registered -->|Yes| Property["Find latest property or first available property"]
    Property --> Exists{"Property available?"}
    Exists -->|No| NoProperty["Reply: no property available"]
    Exists -->|Yes| Classify["Infer category and urgency"]
    Classify --> Ticket["Create open maintenance ticket"]
    Ticket --> Media{"NumMedia greater than zero?"}
    Media -->|Yes| StoreMedia["Store MediaUrl0"]
    Media -->|No| StoreText["Store message text"]
    StoreMedia --> Commit["Commit ticket"]
    StoreText --> Commit
    Commit --> Reply["Return ticket number in TwiML"]
    Reject --> End(["Return TwiML"])
    NoProperty --> End
    Reply --> End
```

Configure the Twilio WhatsApp webhook as:

```text
https://YOUR-PUBLIC-BACKEND-HOST/api/v1/webhook/whatsapp
```

For local testing, expose port `8000` with a temporary public tunnel before configuring Twilio.

## API Routes

All application API routes use the `/api/v1` prefix.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Application health check |
| `GET` | `/api/v1/users` | List users and roles |
| `GET` | `/api/v1/properties` | List properties |
| `POST` | `/api/v1/properties` | Create a property |
| `GET` | `/api/v1/tickets` | List tickets |
| `PATCH` | `/api/v1/tickets/{ticket_id}/status` | Update a ticket status |
| `GET` | `/api/v1/quotes` | List contractor quotes |
| `POST` | `/api/v1/quotes` | Submit a quote and run market verification |
| `PATCH` | `/api/v1/quotes/{quote_id}/decision` | Approve or reject a quote |
| `GET` | `/api/v1/inspections` | List room inspections |
| `POST` | `/api/v1/inspections` | Upload and analyze an inspection image |
| `DELETE` | `/api/v1/inspections/{baseline_id}` | Delete an inspection and its image |
| `GET` | `/api/v1/rent` | List rent ledger records |
| `POST` | `/api/v1/rent` | Create a rent ledger record |
| `PATCH` | `/api/v1/rent/{rent_id}/status` | Update rent status |
| `POST` | `/api/v1/webhook/whatsapp` | Receive WhatsApp complaint data |
| `GET` | `/api/v1/webhook/whatsapp` | WhatsApp webhook health or verification endpoint |

## Status Values

- Tickets: `open`, `quoted`, `approved`, `resolved`
- Quotes: `pending`, `approved`, `rejected`
- Rent: `PAID`, `PENDING`, `UNPAID`
- Ticket categories: `plumbing`, `electrical`, `hvac`, `structural`, `other`
- Urgency levels: `low`, `medium`, `high`, `critical`
- Inspection types: `move_in`, `move_out`, `periodic`

## Prerequisites

- Windows PowerShell
- Python 3.10 or newer
- Node.js and npm
- PostgreSQL 13 or newer
- PostgreSQL `pgvector` extension
- A Supabase project
- A Google Gemini API key for live quote and inspection analysis
- A Twilio WhatsApp sandbox or WhatsApp-compatible Twilio number

## Local Development Setup

```mermaid
flowchart TD
    Start["Open project in terminal"] --> Backend["Configure and start backend"]
    Start --> Frontend["Configure and start frontend"]
    Backend --> Python["Create Python virtual environment"]
    Python --> InstallBackend["pip install -r requirements.txt"]
    InstallBackend --> Database["Create PostgreSQL database"]
    Database --> Schema["Apply sql/schema.sql"]
    Schema --> BackendEnv["Configure backend/.env"]
    BackendEnv --> Uvicorn["Run uvicorn on port 8000"]
    Frontend --> Supabase["Create Supabase project"]
    Supabase --> FrontendEnv["Configure frontend/.env"]
    FrontendEnv --> Npm["npm install"]
    Npm --> Vite["Run npm run dev on port 5173"]
    Uvicorn --> Docs["Open /docs"]
    Vite --> App["Open localhost:5173"]
    App --> SignIn["Create account and sign in"]
    SignIn --> Sync["Load live backend data"]
```

### 1. Start the Backend

Open PowerShell in the project directory:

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
FRONTEND_ORIGIN=http://localhost:5173
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
```

`DATABASE_URL` may use `postgresql://` or `postgresql+asyncpg://`. The backend converts PostgreSQL URLs to asyncpg automatically.

### 2. Initialize PostgreSQL

Create the database and apply the schema:

```powershell
createdb propcare_db
psql "postgresql://postgres:YOUR_PASSWORD@localhost:5432/propcare_db" -f sql/schema.sql
```

On hosted PostgreSQL such as Supabase, run `sql/schema.sql` in the SQL editor or execute it through a compatible PostgreSQL connection. The database role must be allowed to create the `vector` extension.

Optionally seed development data:

```powershell
python seed.py
```

The seeder skips execution if at least one user already exists.

### 3. Run the Backend

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend endpoints:

- API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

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

### 4. Configure and Start the Frontend

Open a second terminal:

```powershell
cd C:\Users\Hp\OneDrive\Desktop\FYP-Propcare\Propcare-AI\frontend
npm install
```

Create `frontend/.env` from `.env.example`:

```env
VITE_API_URL=http://127.0.0.1:8000/api/v1
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Start the dashboard:

```powershell
npm run dev
```

Open `http://localhost:5173`.

Available frontend commands:

```powershell
npm run dev      # Start Vite development server
npm run build    # Create production build
npm run preview  # Preview production build
npm run lint     # Run Oxlint
```

## Environment Variables

### Backend

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string for async SQLAlchemy |
| `GEMINI_API_KEY` | Recommended | Enables Gemini quote benchmarking and room analysis |
| `FRONTEND_ORIGIN` | Yes for browser integration | Exact allowed frontend origin |
| `TWILIO_ACCOUNT_SID` | Optional currently | Twilio account identifier |
| `TWILIO_AUTH_TOKEN` | Optional currently | Twilio authentication token |

### Frontend

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes | FastAPI `/api/v1` URL |
| `VITE_SUPABASE_URL` | Yes for authentication | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes for authentication | Supabase browser publishable key |

Never put database passwords, Supabase service-role keys, Twilio tokens, or Gemini keys in `VITE_` variables. Vite exposes every `VITE_` value to browser code.

## CORS

The FastAPI backend allows:

- The exact origin in `FRONTEND_ORIGIN`
- `http://localhost:5173`
- `http://127.0.0.1:5173`

If the frontend is deployed elsewhere, update `FRONTEND_ORIGIN` and restart the backend.

## Troubleshooting

### Database connection fails

- Confirm PostgreSQL is running.
- Confirm the database name, user, password, host, and port.
- Verify `postgresql+asyncpg://` or `postgresql://` is used in `DATABASE_URL`.
- Apply `sql/schema.sql` if tables are missing.

### The frontend shows authentication not configured

- Create `frontend/.env`.
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Restart `npm run dev` after changing environment variables.

### Signed-in email cannot add properties

- Check that the email exists in the backend `users` table.
- Confirm the matching user role is `landlord`.
- Restart or refresh the dashboard after updating user data.

### Frontend requests fail with CORS errors

- Set `FRONTEND_ORIGIN` to the exact frontend protocol and host.
- Restart Uvicorn after editing `backend/.env`.

### Gemini verification or room analysis uses fallback behavior

- Confirm `GEMINI_API_KEY` is set in `backend/.env`.
- Restart Uvicorn after changing environment variables.
- Verify the key has access to the configured Gemini model.

### WhatsApp creates no ticket

- Confirm the sender exists in `users.phone_number`.
- Use an E.164-compatible number such as `+923001234567`.
- Confirm at least one property exists or the tenant has a previous ticket.
- Confirm the public Twilio webhook URL points to `/api/v1/webhook/whatsapp`.

### Inspection upload fails

- Confirm the backend `uploads/` directory is writable.
- Ensure a property and image file are selected.
- Confirm the dashboard is connected to the live backend.

## Security Notes

- Do not commit `backend/.env`, `frontend/.env`, API keys, passwords, or service-role credentials.
- Use Supabase publishable keys only in browser configuration.
- Restrict service-role access to trusted backend code.
- Restrict CORS origins to deployed frontend hosts.
- Rotate credentials immediately if they are exposed.
- Run database migrations and schema changes through controlled deployment scripts.

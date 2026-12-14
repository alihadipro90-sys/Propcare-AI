from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import get_settings
from app.routers import inspections, properties, quotes, rent, tickets, users, webhook

settings = get_settings()
app = FastAPI(title="PropCare AI Backend", version="0.4.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

uploads_dir = Path(__file__).resolve().parent.parent / "uploads"
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

app.include_router(users.router, prefix="/api/v1")
app.include_router(properties.router, prefix="/api/v1")
app.include_router(tickets.router, prefix="/api/v1")
app.include_router(quotes.router, prefix="/api/v1")
app.include_router(inspections.router, prefix="/api/v1")
app.include_router(rent.router, prefix="/api/v1")
app.include_router(webhook.router, prefix="/api/v1")


@app.get("/")
async def health_check():
    return {"status": "ok", "service": "PropCare AI Backend"}

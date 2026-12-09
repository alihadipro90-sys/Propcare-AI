from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import properties, quotes, tickets, webhook

settings = get_settings()

app = FastAPI(
    title="PropCare AI Backend",
    version="0.3.0",
    description="AI-Driven Property Operations & Complaint Management Platform",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(properties.router, prefix="/api/v1")
app.include_router(tickets.router, prefix="/api/v1")
app.include_router(quotes.router, prefix="/api/v1")
app.include_router(webhook.router, prefix="/api/v1")


@app.get("/")
async def health_check():
    return {"status": "ok", "service": "PropCare AI Backend"}
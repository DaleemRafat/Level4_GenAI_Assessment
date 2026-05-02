"""
FastAPI application entry point.
Run with: uvicorn main:app --reload --port 8000
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from database.schema import init_db
from api.users import router as users_router
from api.documents import router as documents_router
from api.concepts import router as concepts_router
from api.quiz import router as quiz_router
from api.progress import router as progress_router
from api.schedule import router as schedule_router

# Initialize database on startup
init_db()

# App
app = FastAPI(
    title="Smart Study Buddy API",
    description="Adaptive learning backend using Gemini, ChromaDB, and SQLite",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(users_router,     prefix="/api")
app.include_router(documents_router, prefix="/api")
app.include_router(concepts_router,  prefix="/api")
app.include_router(quiz_router,      prefix="/api")
app.include_router(progress_router,  prefix="/api")
app.include_router(schedule_router,  prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok", "app": "Smart Study Buddy", "version": "1.0.0"}

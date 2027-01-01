import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from app.config.database import close_mongo_connection, connect_to_mongo, get_db
from app.config.settings import get_settings
from app.routes import admin, auth, dashboard, jobs, resume
from app.services.seed_service import seed_database

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("smartcv")

_seed_done = False


def ensure_startup_seed() -> None:
    """Idempotent seed helper for both local ASGI lifespan and Vercel serverless cold starts."""
    global _seed_done
    if _seed_done:
        return
    try:
        db = connect_to_mongo()
        seed_database(db)
        _seed_done = True
    except PyMongoError as exc:
        logger.warning("Database seeding skipped due to MongoDB error: %s", exc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_startup_seed()
    yield
    close_mongo_connection()


settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "REST API for **SmartCV — AI-Powered Resume Analyzer & Job Recommendation System**. "
        "Includes JWT authentication, PDF/DOCX extraction, hybrid NLP analysis (TF-IDF + Cosine Similarity "
        "with optional Sentence Transformers), transparent scoring, skill-gap analysis, sample job recommendations, "
        "learning roadmaps, downloadable PDF reports, and admin management."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def ensure_seeded_middleware(request: Request, call_next):
    path = request.url.path.rstrip("/") or "/"
    skip_paths = {"/", "/api", "/health", "/api/health", "/docs", "/api/docs", "/openapi.json", "/api/openapi.json"}
    if not _seed_done and path not in skip_paths:
        ensure_startup_seed()
    return await call_next(request)


@app.exception_handler(PyMongoError)
async def pymongo_exception_handler(_request: Request, exc: PyMongoError):
    logger.error("MongoDB error: %s", exc)
    return JSONResponse(
        status_code=503,
        content={
            "detail": "Database connection unavailable. Please verify MongoDB is running and check MONGODB_URI."
        },
    )


@app.get("/", tags=["Health"])
def root():
    return {
        "app": settings.APP_NAME,
        "status": "running",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", tags=["Health"])
def health():
    mongo_status = "connected"
    try:
        db = get_db()
        db.client.admin.command("ping")
    except Exception:
        mongo_status = "disconnected"

    return {
        "status": "ok" if mongo_status == "connected" else "degraded",
        "mongodb": mongo_status,
        "nlp_engine": (
            "Sentence Transformers (with TF-IDF fallback)"
            if settings.USE_SENTENCE_TRANSFORMERS
            else "TF-IDF + Cosine Similarity + Skill Alias Matcher"
        ),
    }


app.include_router(auth.router)
app.include_router(resume.router)
app.include_router(jobs.router)
app.include_router(dashboard.router)
app.include_router(admin.router)

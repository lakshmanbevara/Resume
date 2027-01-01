"""Vercel Python Serverless entrypoint serving the FastAPI backend under /api."""

import sys
from pathlib import Path
from fastapi import FastAPI

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app as backend_app  # noqa: E402

# Mount backend at /api so Vercel requests like /api/auth/login map cleanly to /auth/login
# and Swagger docs are reachable at /api/docs.
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/api", backend_app)

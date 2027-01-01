"""Vercel Python Serverless entrypoint serving the FastAPI backend under /api."""

import sys
import traceback
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import JSONResponse

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

try:
    from app.main import app as backend_app  # noqa: E402

    # Mount backend at /api so Vercel requests like /api/auth/login map cleanly to /auth/login
    # and Swagger docs are reachable at /api/docs.
    app.mount("/api", backend_app)
except Exception as exc:
    _err = f"{type(exc).__name__}: {exc}"
    _tb = traceback.format_exc()
    print("SMARTCV STARTUP ERROR:", _err, flush=True)
    print(_tb, flush=True)

    @app.api_route("/{full_path:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])
    def startup_error_handler(full_path: str):
        return JSONResponse(
            status_code=500,
            content={"detail": "Backend startup failed", "error": _err},
        )

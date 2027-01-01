from functools import lru_cache
import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "SmartCV API"
    APP_ENV: str = "development"
    DEBUG: bool = True

    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "smartcv"

    JWT_SECRET_KEY: str = "smartcv-dev-secret-key-please-change-in-production-2027"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 5

    USE_SENTENCE_TRANSFORMERS: bool = False
    SENTENCE_TRANSFORMER_MODEL: str = "all-MiniLM-L6-v2"

    SEED_DEMO_ADMIN: bool = True
    DEMO_ADMIN_EMAIL: str = "admin@smartcv.local"
    DEMO_ADMIN_PASSWORD: str = "Admin@12345"
    DEMO_ADMIN_NAME: str = "SmartCV Admin"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def upload_path(self) -> Path:
        # Vercel serverless filesystem is read-only outside /tmp
        if os.getenv("VERCEL") == "1" or os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
            p = Path("/tmp/smartcv_uploads")
            p.mkdir(parents=True, exist_ok=True)
            return p
        p = Path(self.UPLOAD_DIR)
        if not p.is_absolute():
            p = BASE_DIR / p
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def max_upload_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()

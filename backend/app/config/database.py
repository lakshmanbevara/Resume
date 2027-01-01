from datetime import datetime, timezone
from typing import Optional
import logging
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.config.settings import get_settings

logger = logging.getLogger(__name__)


class MongoManager:
    client: Optional[MongoClient] = None
    db: Optional[Database] = None


mongo = MongoManager()


def connect_to_mongo() -> Database:
    settings = get_settings()
    if mongo.db is not None:
        return mongo.db
    client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=5000)
    db = client[settings.MONGODB_DB_NAME]
    mongo.client = client
    mongo.db = db
    try:
        client.admin.command("ping")
        logger.info("Connected to MongoDB database '%s'", settings.MONGODB_DB_NAME)
        ensure_indexes(db)
    except PyMongoError as exc:
        logger.warning("MongoDB ping failed during startup: %s", exc)
    return db


def close_mongo_connection() -> None:
    if mongo.client is not None:
        mongo.client.close()
        mongo.client = None
        mongo.db = None
        logger.info("Closed MongoDB connection")


def get_db() -> Database:
    if mongo.db is None:
        return connect_to_mongo()
    return mongo.db


def ensure_indexes(db: Database) -> None:
    db.users.create_index([("email", ASCENDING)], unique=True)
    db.resumes.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
    db.analysis_results.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
    db.analysis_results.create_index([("resume_id", ASCENDING)])
    db.job_roles.create_index([("slug", ASCENDING)], unique=True)
    db.job_listings.create_index([("role_slug", ASCENDING)])
    db.job_listings.create_index([("created_at", DESCENDING)])
    db.recommendations.create_index([("user_id", ASCENDING), ("resume_id", ASCENDING)])
    db.password_resets.create_index([("token_hash", ASCENDING)], unique=True)
    db.password_resets.create_index([("expires_at", ASCENDING)], expireAfterSeconds=0)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def serialize_doc(doc: Optional[dict]) -> Optional[dict]:
    if not doc:
        return None
    out = {}
    for k, v in doc.items():
        if k == "_id":
            out["id"] = str(v)
        elif isinstance(v, datetime):
            out[k] = v.isoformat()
        elif isinstance(v, list):
            out[k] = [
                serialize_doc(item) if isinstance(item, dict) else item
                for item in v
            ]
        elif isinstance(v, dict):
            out[k] = serialize_doc(v)
        else:
            out[k] = v
    return out

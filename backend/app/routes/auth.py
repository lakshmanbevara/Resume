from datetime import timedelta
import hashlib
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.config.database import get_db, serialize_doc, utcnow
from app.config.settings import get_settings
from app.models.schemas import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.utils.security import (
    create_access_token,
    get_current_user,
    hash_password,
    parse_object_id,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

RESET_TOKEN_EXPIRE_MINUTES = 15


def _hash_reset_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _safe_user(doc: dict) -> dict:
    s = serialize_doc(doc) or {}
    s.pop("password_hash", None)
    return s


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    db = get_db()
    email = payload.email.lower().strip()
    if db.users.find_one({"email": email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = utcnow()
    user_doc = {
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "target_role": payload.target_role or "full-stack-developer",
        "headline": "",
        "location": "",
        "created_at": now,
        "updated_at": now,
    }
    try:
        res = db.users.insert_one(user_doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user_doc["_id"] = res.inserted_id
    token = create_access_token(str(res.inserted_id), email, "user")
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _safe_user(user_doc),
    }


@router.post("/login")
def login(payload: LoginRequest):
    db = get_db()
    email = payload.email.lower().strip()
    user = db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(str(user["_id"]), user["email"], user.get("role", "user"))
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _safe_user(user),
    }


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}


@router.put("/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.target_role is not None:
        updates["target_role"] = payload.target_role.strip()
    if payload.headline is not None:
        updates["headline"] = payload.headline.strip()
    if payload.location is not None:
        updates["location"] = payload.location.strip()

    if not updates:
        return {"user": current_user}

    updates["updated_at"] = utcnow()
    uid = parse_object_id(current_user["id"], "user")
    db.users.update_one({"_id": uid}, {"$set": updates})
    updated = db.users.find_one({"_id": uid})
    return {"user": _safe_user(updated)}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    db = get_db()
    settings = get_settings()
    email = payload.email.lower().strip()
    user = db.users.find_one({"email": email})

    generic_msg = (
        "If an account exists for that email address, a password reset link has been generated "
        f"(valid for {RESET_TOKEN_EXPIRE_MINUTES} minutes)."
    )

    if not user:
        return {"message": generic_msg, "dev_mode": False}

    raw_token = secrets.token_urlsafe(32)
    now = utcnow()
    expires_at = now + timedelta(minutes=RESET_TOKEN_EXPIRE_MINUTES)

    # Invalidate older unused tokens for this user
    db.password_resets.delete_many({"user_id": str(user["_id"]), "used": False})
    db.password_resets.insert_one(
        {
            "user_id": str(user["_id"]),
            "email": email,
            "token_hash": _hash_reset_token(raw_token),
            "used": False,
            "created_at": now,
            "expires_at": expires_at,
        }
    )

    # In local development / demo mode (no SMTP server configured), return the token
    # so the user can complete the reset flow directly in the browser UI.
    is_dev = settings.APP_ENV.lower() == "development" or settings.DEBUG
    response = {"message": generic_msg, "dev_mode": is_dev}
    if is_dev:
        response["dev_reset_token"] = raw_token
        response["dev_note"] = (
            "Local development mode (no email/SMTP server configured). "
            "Use the button below to reset your password in the browser."
        )
    return response


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest):
    db = get_db()
    token_hash = _hash_reset_token(payload.token.strip())
    record = db.password_resets.find_one({"token_hash": token_hash, "used": False})
    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or already-used password reset token.",
        )

    now = utcnow()
    expires_at = record.get("expires_at")
    if expires_at is not None:
        # MongoDB stores naive UTC datetimes unless tz_aware=True
        if expires_at.tzinfo is None:
            from datetime import timezone
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < now:
            db.password_resets.update_one({"_id": record["_id"]}, {"$set": {"used": True}})
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This password reset token has expired. Please request a new one.",
            )

    uid = parse_object_id(record["user_id"], "user")
    user = db.users.find_one({"_id": uid})
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")

    db.users.update_one(
        {"_id": uid},
        {"$set": {"password_hash": hash_password(payload.new_password), "updated_at": now}},
    )
    db.password_resets.update_one({"_id": record["_id"]}, {"$set": {"used": True, "used_at": now}})

    return {"message": "Your password has been reset successfully. You can now sign in."}


@router.put("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    uid = parse_object_id(current_user["id"], "user")
    user = db.users.find_one({"_id": uid})
    if not user or not verify_password(payload.current_password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    db.users.update_one(
        {"_id": uid},
        {"$set": {"password_hash": hash_password(payload.new_password), "updated_at": utcnow()}},
    )
    return {"message": "Password changed successfully."}

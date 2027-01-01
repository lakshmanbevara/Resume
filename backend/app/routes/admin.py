from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import DESCENDING

from app.config.database import get_db, serialize_doc, utcnow
from app.models.schemas import JobListingCreateRequest, JobListingUpdateRequest
from app.utils.security import parse_object_id, require_admin

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


@router.get("/stats")
def get_admin_stats(_admin: dict = Depends(require_admin)):
    db = get_db()
    return {
        "total_users": db.users.count_documents({}),
        "total_resumes": db.resumes.count_documents({}),
        "total_analyses": db.analysis_results.count_documents({}),
        "total_jobs": db.job_listings.count_documents({}),
        "total_roles": db.job_roles.count_documents({}),
    }


@router.get("/users")
def list_users(_admin: dict = Depends(require_admin)):
    db = get_db()
    users = []
    for u in db.users.find({}, {"password_hash": 0}).sort("created_at", DESCENDING):
        item = serialize_doc(u)
        item["resumes_count"] = db.resumes.count_documents({"user_id": item["id"]})
        users.append(item)
    return {"users": users, "total": len(users)}


@router.post("/jobs", status_code=status.HTTP_201_CREATED)
def create_sample_job(
    payload: JobListingCreateRequest,
    _admin: dict = Depends(require_admin),
):
    db = get_db()
    now = utcnow()
    doc = {
        "title": payload.title.strip(),
        "company": payload.company.strip(),
        "location": payload.location.strip(),
        "work_mode": payload.work_mode.strip(),
        "experience_level": payload.experience_level.strip(),
        "role_slug": payload.role_slug.strip(),
        "description": payload.description.strip(),
        "required_skills": [s.strip() for s in payload.required_skills if s.strip()],
        "salary_range": payload.salary_range or "Not disclosed",
        "is_sample": True,
        "apply_note": payload.apply_note
        or "Sample dataset listing for academic demonstration. No live external application link.",
        "created_at": now,
        "updated_at": now,
    }
    res = db.job_listings.insert_one(doc)
    doc["_id"] = res.inserted_id
    return {"message": "Sample job listing created.", "job": serialize_doc(doc)}


@router.put("/jobs/{job_id}")
def update_sample_job(
    job_id: str,
    payload: JobListingUpdateRequest,
    _admin: dict = Depends(require_admin),
):
    db = get_db()
    oid = parse_object_id(job_id, "job")
    existing = db.job_listings.find_one({"_id": oid})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job listing not found.")

    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if "required_skills" in updates:
        updates["required_skills"] = [s.strip() for s in updates["required_skills"] if s.strip()]
    updates["updated_at"] = utcnow()

    db.job_listings.update_one({"_id": oid}, {"$set": updates})
    updated = db.job_listings.find_one({"_id": oid})
    return {"message": "Sample job listing updated.", "job": serialize_doc(updated)}


@router.delete("/jobs/{job_id}")
def delete_sample_job(
    job_id: str,
    _admin: dict = Depends(require_admin),
):
    db = get_db()
    oid = parse_object_id(job_id, "job")
    res = db.job_listings.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job listing not found.")
    return {"message": "Sample job listing deleted."}

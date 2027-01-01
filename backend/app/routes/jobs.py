from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo import DESCENDING

from app.config.database import get_db, serialize_doc, utcnow
from app.models.schemas import JobMatchRequest, JobRecommendRequest
from app.routes.resume import _get_owned_resume
from app.services.nlp_analyzer import match_resume_to_job, match_resume_to_role
from app.utils.security import get_current_user

router = APIRouter(prefix="/jobs", tags=["Jobs & Matching"])


@router.get("/roles")
def list_job_roles():
    db = get_db()
    roles = [serialize_doc(r) for r in db.job_roles.find().sort("title", 1)]
    return {"roles": roles, "total": len(roles)}


@router.get("")
def list_sample_jobs(
    role_slug: Optional[str] = Query(None),
    location: Optional[str] = Query(None),
    experience_level: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    db = get_db()
    query: dict = {}
    if role_slug:
        query["role_slug"] = role_slug
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    if experience_level:
        query["experience_level"] = {"$regex": experience_level, "$options": "i"}
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"company": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
        ]

    jobs = [serialize_doc(j) for j in db.job_listings.find(query).sort("created_at", DESCENDING)]
    return {
        "jobs": jobs,
        "total": len(jobs),
        "dataset_notice": "Sample job dataset stored in MongoDB for academic demonstration. No live external postings or links.",
    }


@router.post("/match")
def match_role(
    payload: JobMatchRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    resume_doc = _get_owned_resume(db, payload.resume_id, current_user)
    role_doc = db.job_roles.find_one({"slug": payload.target_role})
    if not role_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job role '{payload.target_role}' not found.",
        )

    result = match_resume_to_role(
        resume_doc.get("extracted_text", ""),
        resume_doc.get("parsed_data", {}),
        role_doc,
    )
    return {
        "resume_id": payload.resume_id,
        "filename": resume_doc.get("original_filename"),
        "role": serialize_doc(role_doc),
        "match": result,
    }


@router.post("/recommend")
def recommend_jobs(
    payload: JobRecommendRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    resume_doc = _get_owned_resume(db, payload.resume_id, current_user)

    query: dict = {}
    if payload.target_role and payload.target_role != "all":
        query["role_slug"] = payload.target_role
    if payload.location and payload.location != "all":
        query["location"] = {"$regex": payload.location, "$options": "i"}
    if payload.experience_level and payload.experience_level != "all":
        query["experience_level"] = {"$regex": payload.experience_level, "$options": "i"}
    if payload.search:
        query["$or"] = [
            {"title": {"$regex": payload.search, "$options": "i"}},
            {"company": {"$regex": payload.search, "$options": "i"}},
            {"description": {"$regex": payload.search, "$options": "i"}},
        ]

    raw_jobs = list(db.job_listings.find(query))
    extracted_text = resume_doc.get("extracted_text", "")
    parsed_data = resume_doc.get("parsed_data", {})

    ranked = []
    for job in raw_jobs:
        m = match_resume_to_job(extracted_text, parsed_data, job)
        j_out = serialize_doc(job)
        j_out.update(m)
        ranked.append(j_out)

    ranked.sort(key=lambda x: x["match_percentage"], reverse=True)
    ranked = ranked[: payload.limit]

    # Persist recommendation snapshot
    db.recommendations.insert_one(
        {
            "user_id": current_user["id"],
            "resume_id": str(resume_doc["_id"]),
            "role_slug": payload.target_role or "all",
            "top_match_percentage": ranked[0]["match_percentage"] if ranked else 0.0,
            "recommended_count": len(ranked),
            "job_ids": [r["id"] for r in ranked[:10]],
            "created_at": utcnow(),
        }
    )

    return {
        "resume_id": payload.resume_id,
        "recommendations": ranked,
        "total": len(ranked),
        "dataset_notice": (
            "These listings belong to a clearly labelled SAMPLE dataset stored in MongoDB "
            "for demonstration purposes. No real job openings or external application URLs are invented."
        ),
    }

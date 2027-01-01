from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from pymongo import DESCENDING

from app.config.database import get_db, serialize_doc
from app.models.schemas import RoadmapRequest
from app.routes.resume import _get_owned_resume
from app.services.nlp_analyzer import (
    generate_learning_roadmap,
    match_resume_to_job,
    match_resume_to_role,
)
from app.services.pdf_report import build_resume_pdf_report
from app.utils.security import get_current_user

router = APIRouter(tags=["Dashboard, Roadmap & Reports"])


@router.get("/dashboard/stats")
def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    db = get_db()
    uid = current_user["id"]

    resumes = list(
        db.resumes.find({"user_id": uid}).sort("created_at", DESCENDING)
    )
    total_resumes = len(resumes)

    if total_resumes == 0:
        return {
            "total_resumes": 0,
            "latest_resume_id": None,
            "latest_score": 0,
            "detected_skills_count": 0,
            "recommended_jobs_count": db.job_listings.count_documents({}),
            "best_job_match": 0,
            "missing_skills": [],
            "skill_distribution": [],
            "job_compatibility_chart": [],
            "score_trend": [],
            "recent_analyses": [],
            "top_suggestions": [],
        }

    latest_resume = resumes[0]
    latest_parsed = latest_resume.get("parsed_data", {})
    latest_analysis = db.analysis_results.find_one(
        {"resume_id": str(latest_resume["_id"])},
        sort=[("created_at", DESCENDING)],
    )

    # Skill distribution by category
    by_cat = latest_parsed.get("skills_by_category", {})
    skill_distribution = [
        {"category": cat, "count": len(skills)}
        for cat, skills in by_cat.items()
    ]
    skill_distribution.sort(key=lambda x: x["count"], reverse=True)

    # Job compatibility chart across all seeded roles for the latest resume
    roles = list(db.job_roles.find())
    role_chart = []
    for role in roles:
        m = match_resume_to_role(
            latest_resume.get("extracted_text", ""),
            latest_parsed,
            role,
        )
        role_chart.append(
            {
                "role": role["title"].replace(" Developer", " Dev").replace(" Engineer", " Eng").replace(" Analyst", " Anlyst"),
                "full_role": role["title"],
                "slug": role["slug"],
                "compatibility": m["compatibility_percentage"],
            }
        )
    role_chart.sort(key=lambda x: x["compatibility"], reverse=True)

    # Top matching sample jobs count & best match %
    sample_jobs = list(db.job_listings.find())
    job_matches = [
        match_resume_to_job(latest_resume.get("extracted_text", ""), latest_parsed, j)["match_percentage"]
        for j in sample_jobs
    ]
    best_job_match = max(job_matches) if job_matches else 0
    good_jobs_count = sum(1 for pct in job_matches if pct >= 30)

    # Recent analyses list & score trend
    recent_docs = list(
        db.analysis_results.find({"user_id": uid})
        .sort("created_at", DESCENDING)
        .limit(8)
    )
    resume_names = {str(r["_id"]): r.get("original_filename", "Resume") for r in resumes}
    recent_analyses = []
    for a in recent_docs:
        recent_analyses.append(
            {
                "id": str(a["_id"]),
                "resume_id": a.get("resume_id"),
                "filename": resume_names.get(a.get("resume_id"), "Resume"),
                "target_role_title": a.get("target_role_title", "Role"),
                "score": a.get("scores", {}).get("overall", 0),
                "compatibility": a.get("role_match", {}).get("compatibility_percentage", 0),
                "created_at": a.get("created_at").isoformat() if a.get("created_at") else None,
            }
        )

    score_trend = list(reversed(recent_analyses[:6]))

    latest_score = (
        latest_analysis.get("scores", {}).get("overall", 0)
        if latest_analysis
        else latest_resume.get("latest_score", 0) or 0
    )
    missing_skills = (
        latest_analysis.get("role_match", {}).get("missing_skills", [])
        if latest_analysis
        else []
    )
    top_suggestions = (
        latest_analysis.get("improvements", {}).get("suggestions", [])[:4]
        if latest_analysis
        else []
    )

    return {
        "total_resumes": total_resumes,
        "latest_resume_id": str(latest_resume["_id"]),
        "latest_filename": latest_resume.get("original_filename"),
        "latest_score": latest_score,
        "detected_skills_count": len(latest_parsed.get("technical_skills", [])) + len(latest_parsed.get("soft_skills", [])),
        "recommended_jobs_count": good_jobs_count,
        "best_job_match": best_job_match,
        "missing_skills": missing_skills,
        "skill_distribution": skill_distribution,
        "job_compatibility_chart": role_chart,
        "score_trend": score_trend,
        "recent_analyses": recent_analyses,
        "top_suggestions": top_suggestions,
    }


@router.get("/analysis/{resume_id}/improvements")
def get_improvements(resume_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    resume_doc = _get_owned_resume(db, resume_id, current_user)
    latest_analysis = db.analysis_results.find_one(
        {"resume_id": str(resume_doc["_id"])},
        sort=[("created_at", DESCENDING)],
    )
    if not latest_analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No analysis found for this resume yet. Please run resume analysis first.",
        )
    return {
        "resume_id": resume_id,
        "filename": resume_doc.get("original_filename"),
        "target_role_title": latest_analysis.get("target_role_title"),
        "improvements": latest_analysis.get("improvements", {}),
        "role_match": latest_analysis.get("role_match", {}),
    }


@router.post("/roadmap/generate")
def build_roadmap(
    payload: RoadmapRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    role_doc = db.job_roles.find_one({"slug": payload.target_role})
    if not role_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job role '{payload.target_role}' not found.",
        )

    skills_to_learn = payload.missing_skills or []
    if not skills_to_learn and payload.resume_id:
        resume_doc = _get_owned_resume(db, payload.resume_id, current_user)
        match = match_resume_to_role(
            resume_doc.get("extracted_text", ""),
            resume_doc.get("parsed_data", {}),
            role_doc,
        )
        skills_to_learn = match.get("recommended_to_learn", []) or match.get("missing_skills", [])

    if not skills_to_learn:
        skills_to_learn = role_doc.get("required_skills", [])

    roadmap = generate_learning_roadmap(role_doc["title"], skills_to_learn)
    return {"role": serialize_doc(role_doc), "roadmap": roadmap}


@router.get("/reports/{resume_id}")
def download_pdf_report(resume_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    resume_doc = _get_owned_resume(db, resume_id, current_user)
    latest_analysis = db.analysis_results.find_one(
        {"resume_id": str(resume_doc["_id"])},
        sort=[("created_at", DESCENDING)],
    )
    if not latest_analysis:
        # Auto-compute quick analysis against user's target role so report download always works
        role_slug = current_user.get("target_role", "full-stack-developer")
        role_doc = db.job_roles.find_one({"slug": role_slug}) or db.job_roles.find_one()
        if not role_doc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please analyze the resume before downloading a report.",
            )
        from app.services.nlp_analyzer import calculate_transparent_scores, generate_improvements

        rm = match_resume_to_role(resume_doc.get("extracted_text", ""), resume_doc.get("parsed_data", {}), role_doc)
        sc = calculate_transparent_scores(resume_doc.get("extracted_text", ""), resume_doc.get("parsed_data", {}), rm)
        imp = generate_improvements(resume_doc.get("extracted_text", ""), resume_doc.get("parsed_data", {}), rm)
        latest_analysis = {"scores": sc, "role_match": rm, "improvements": imp}

    pdf_buffer = build_resume_pdf_report(resume_doc, latest_analysis)
    safe_name = (resume_doc.get("parsed_data", {}).get("candidate_name") or "resume").replace(" ", "_")
    filename = f"SmartCV_Report_{safe_name}.pdf"

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

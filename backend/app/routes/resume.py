import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pymongo import DESCENDING

from app.config.database import get_db, serialize_doc, utcnow
from app.config.settings import get_settings
from app.models.schemas import AnalyzeRequest
from app.services.nlp_analyzer import (
    calculate_transparent_scores,
    generate_improvements,
    match_resume_to_role,
)
from app.services.resume_parser import (
    ALLOWED_EXTENSIONS,
    extract_resume_text,
    parse_resume_content,
    validate_file_magic,
)
from app.utils.security import get_current_user, parse_object_id

router = APIRouter(prefix="/resume", tags=["Resumes & Analysis"])


def _get_owned_resume(db, resume_id: str, current_user: dict) -> dict:
    oid = parse_object_id(resume_id, "resume")
    doc = db.resumes.find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
    if doc.get("user_id") != current_user["id"] and current_user.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this resume.")
    return doc


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    settings = get_settings()
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No file provided.")

    original_name = Path(file.filename).name
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload a PDF (.pdf) or Word (.docx) document.",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )
    if not validate_file_magic(content, ext):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match the declared PDF or DOCX format.",
        )

    stored_filename = f"{uuid.uuid4().hex}{ext}"
    file_path = settings.upload_path / stored_filename
    file_path.write_bytes(content)

    try:
        extracted_text, page_count = extract_resume_text(file_path, ext)
    except Exception:
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Unable to read the document. It may be corrupted, password-protected, or invalid.",
        )

    if len(extracted_text.strip()) < 30:
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No readable text was found in this document. If it is a scanned image PDF, please upload a text-based PDF or DOCX.",
        )

    parsed_data = parse_resume_content(extracted_text, page_count=page_count)
    now = utcnow()
    resume_doc = {
        "user_id": current_user["id"],
        "original_filename": original_name,
        "stored_filename": stored_filename,
        "file_type": ext.lstrip(".").upper(),
        "file_size": len(content),
        "extracted_text": extracted_text,
        "parsed_data": parsed_data,
        "created_at": now,
    }
    db = get_db()
    res = db.resumes.insert_one(resume_doc)
    resume_doc["_id"] = res.inserted_id

    return {
        "message": "Resume uploaded and parsed successfully.",
        "resume": serialize_doc(resume_doc),
    }


@router.post("/analyze")
def analyze_resume(
    payload: AnalyzeRequest,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    resume_doc = _get_owned_resume(db, payload.resume_id, current_user)

    role_doc = db.job_roles.find_one({"slug": payload.target_role})
    if not role_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Target job role '{payload.target_role}' not found.",
        )

    extracted_text = resume_doc.get("extracted_text", "")
    parsed_data = resume_doc.get("parsed_data", {})

    role_match = match_resume_to_role(extracted_text, parsed_data, role_doc)
    scores = calculate_transparent_scores(extracted_text, parsed_data, role_match)
    improvements = generate_improvements(extracted_text, parsed_data, role_match)

    now = utcnow()
    analysis_doc = {
        "resume_id": str(resume_doc["_id"]),
        "user_id": current_user["id"],
        "target_role": role_doc["slug"],
        "target_role_title": role_doc["title"],
        "scores": scores,
        "role_match": role_match,
        "improvements": improvements,
        "skills_summary": {
            "technical_count": len(parsed_data.get("technical_skills", [])),
            "soft_count": len(parsed_data.get("soft_skills", [])),
            "by_category": parsed_data.get("skills_by_category", {}),
        },
        "matching_engine": role_match["matching_engine"],
        "created_at": now,
    }
    res = db.analysis_results.insert_one(analysis_doc)
    analysis_doc["_id"] = res.inserted_id

    # Track latest score/role on the resume document for quick history queries
    db.resumes.update_one(
        {"_id": resume_doc["_id"]},
        {
            "$set": {
                "latest_analysis_id": str(res.inserted_id),
                "latest_score": scores["overall"],
                "latest_role_slug": role_doc["slug"],
                "latest_role_title": role_doc["title"],
                "latest_compatibility": role_match["compatibility_percentage"],
                "analyzed_at": now,
            }
        },
    )

    return {
        "message": "Resume analysis completed.",
        "resume": serialize_doc(resume_doc),
        "analysis": serialize_doc(analysis_doc),
    }


@router.get("/history")
def get_resume_history(current_user: dict = Depends(get_current_user)):
    db = get_db()
    cursor = db.resumes.find(
        {"user_id": current_user["id"]},
        {"extracted_text": 0, "stored_filename": 0},
    ).sort("created_at", DESCENDING)

    items = []
    for doc in cursor:
        serialized = serialize_doc(doc)
        items.append(serialized)

    return {"resumes": items, "total": len(items)}


@router.get("/{resume_id}")
def get_resume_detail(resume_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    resume_doc = _get_owned_resume(db, resume_id, current_user)
    latest_analysis = db.analysis_results.find_one(
        {"resume_id": str(resume_doc["_id"])},
        sort=[("created_at", DESCENDING)],
    )
    all_analyses = list(
        db.analysis_results.find(
            {"resume_id": str(resume_doc["_id"])},
            {"improvements": 0},
        ).sort("created_at", DESCENDING).limit(10)
    )
    r_out = serialize_doc(resume_doc)
    r_out.pop("stored_filename", None)
    return {
        "resume": r_out,
        "analysis": serialize_doc(latest_analysis),
        "analysis_history": [serialize_doc(a) for a in all_analyses],
    }


@router.delete("/{resume_id}")
def delete_resume(resume_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    settings = get_settings()
    resume_doc = _get_owned_resume(db, resume_id, current_user)

    stored = resume_doc.get("stored_filename")
    if stored:
        file_path = settings.upload_path / Path(stored).name
        file_path.unlink(missing_ok=True)

    rid_str = str(resume_doc["_id"])
    db.analysis_results.delete_many({"resume_id": rid_str})
    db.recommendations.delete_many({"resume_id": rid_str})
    db.resumes.delete_one({"_id": resume_doc["_id"]})

    return {"message": "Resume and associated analysis records deleted successfully."}

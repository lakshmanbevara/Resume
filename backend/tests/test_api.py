"""SmartCV backend unit & integration tests (PDF/DOCX parsing, NLP scoring, PDF report, API routes)."""

from io import BytesIO
import sys
from pathlib import Path
import pytest
from docx import Document
from reportlab.pdfgen import canvas

# Ensure backend root is on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.resume_parser import (
    extract_resume_text,
    parse_resume_content,
    validate_file_magic,
)
from app.services.nlp_analyzer import (
    calculate_transparent_scores,
    generate_improvements,
    generate_learning_roadmap,
    match_resume_to_job,
    match_resume_to_role,
)
from app.services.pdf_report import build_resume_pdf_report
from app.services.seed_service import JOB_ROLES, SAMPLE_JOB_LISTINGS
from app.utils.security import create_access_token, hash_password, verify_password

SAMPLE_RESUME_TEXT = """
Aarav Sharma
aarav.sharma@example.com | +91 9876543210
linkedin.com/in/aaravsharma | github.com/aaravsharma

PROFESSIONAL SUMMARY
B.Tech Computer Science student skilled in Python, FastAPI, React, MongoDB, and Scikit-learn.

EDUCATION
B.Tech in Computer Science and Technology, State Institute of Technology (2023 - 2027), CGPA: 8.7/10

TECHNICAL SKILLS
Python, JavaScript, React, Tailwind CSS, FastAPI, MongoDB, SQL, Git, Docker, Scikit-learn, Pandas, REST API

SOFT SKILLS
Problem Solving, Teamwork, Communication, Leadership

EXPERIENCE
Software Developer Intern | TechNova Labs (May 2026 - Jul 2026)
- Built REST API endpoints in FastAPI and reduced query latency by 35%.
- Collaborated with 4 engineers using Git feature branches and code reviews.

PROJECTS
SmartCV Analyzer
- Engineered an AI resume analyzer using React, FastAPI, MongoDB, and TF-IDF cosine similarity serving 120+ test resumes.
- Implemented JWT authentication and automated PDF report generation.

CERTIFICATIONS
Python for Data Science - Verified Course (2025)
"""


def _make_sample_pdf_bytes(text: str) -> bytes:
    buf = BytesIO()
    c = canvas.Canvas(buf)
    y = 780
    for line in text.strip().splitlines():
        c.drawString(50, y, line)
        y -= 14
        if y < 50:
            c.showPage()
            y = 780
    c.save()
    return buf.getvalue()


def _make_sample_docx_bytes(text: str) -> bytes:
    doc = Document()
    for line in text.strip().splitlines():
        doc.add_paragraph(line)
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def test_password_hashing_and_jwt():
    hashed = hash_password("SecurePass@123")
    assert hashed != "SecurePass@123"
    assert verify_password("SecurePass@123", hashed)
    assert not verify_password("WrongPass", hashed)
    token = create_access_token("507f1f77bcf86cd799439011", "user@example.com", "user")
    assert isinstance(token, str) and len(token) > 20


def test_pdf_and_docx_extraction_and_magic_validation(tmp_path: Path):
    pdf_bytes = _make_sample_pdf_bytes(SAMPLE_RESUME_TEXT)
    assert validate_file_magic(pdf_bytes, ".pdf")
    assert not validate_file_magic(b"NOT_A_PDF", ".pdf")
    pdf_file = tmp_path / "sample.pdf"
    pdf_file.write_bytes(pdf_bytes)
    text_pdf, pages_pdf = extract_resume_text(pdf_file, ".pdf")
    assert pages_pdf == 1
    assert "Aarav Sharma" in text_pdf
    assert "FastAPI" in text_pdf

    docx_bytes = _make_sample_docx_bytes(SAMPLE_RESUME_TEXT)
    assert validate_file_magic(docx_bytes, ".docx")
    assert not validate_file_magic(b"FAKE_DOCX", ".docx")
    docx_file = tmp_path / "sample.docx"
    docx_file.write_bytes(docx_bytes)
    text_docx, pages_docx = extract_resume_text(docx_file, ".docx")
    assert pages_docx >= 1
    assert "Aarav Sharma" in text_docx
    assert "MongoDB" in text_docx


def test_resume_parsing_fields():
    parsed = parse_resume_content(SAMPLE_RESUME_TEXT, page_count=1)
    assert parsed["candidate_name"] == "Aarav Sharma"
    assert parsed["email"] == "aarav.sharma@example.com"
    assert "9876543210" in parsed["phone"].replace(" ", "").replace("-", "")
    assert "Python" in parsed["technical_skills"]
    assert "React" in parsed["technical_skills"]
    assert "FastAPI" in parsed["technical_skills"]
    assert "Problem Solving" in parsed["soft_skills"]
    assert len(parsed["education"]) >= 1
    assert len(parsed["experience"]) >= 1
    assert len(parsed["projects"]) >= 1
    assert len(parsed["certifications"]) >= 1


def test_scoring_role_matching_and_pdf_report():
    parsed = parse_resume_content(SAMPLE_RESUME_TEXT, page_count=1)
    role = next(r for r in JOB_ROLES if r["slug"] == "python-developer")
    match = match_resume_to_role(SAMPLE_RESUME_TEXT, parsed, role)
    assert 0 <= match["compatibility_percentage"] <= 100
    assert "Python" in match["acquired_skills"]
    assert "FastAPI" in match["acquired_skills"]

    scores = calculate_transparent_scores(SAMPLE_RESUME_TEXT, parsed, match)
    assert 0 <= scores["overall"] <= 100
    assert "NOT an official" in scores["disclaimer"]

    improvements = generate_improvements(SAMPLE_RESUME_TEXT, parsed, match)
    assert len(improvements["before_after_examples"]) >= 3

    roadmap = generate_learning_roadmap(role["title"], match["missing_skills"] or ["Docker", "Kubernetes"])
    assert roadmap["total_skills"] >= 1
    assert len(roadmap["stages"]) == 3

    sample_job = SAMPLE_JOB_LISTINGS[0]
    jm = match_resume_to_job(SAMPLE_RESUME_TEXT, parsed, sample_job)
    assert 5 <= jm["match_percentage"] <= 99

    pdf_buf = build_resume_pdf_report(
        {"original_filename": "aarav.pdf", "parsed_data": parsed},
        {"scores": scores, "role_match": match, "improvements": improvements},
    )
    pdf_data = pdf_buf.read()
    assert pdf_data.startswith(b"%PDF")
    assert len(pdf_data) > 1500

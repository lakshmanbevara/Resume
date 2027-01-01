"""Secure resume text extraction (PDF via PyMuPDF, DOCX via python-docx) and structured parsing."""

import re
from pathlib import Path
from typing import Dict, List, Tuple
from pypdf import PdfReader
from docx import Document

from app.services.skills_data import SKILL_TAXONOMY, SOFT_SKILLS

ALLOWED_EXTENSIONS = {".pdf", ".docx"}

SECTION_HEADERS = {
    "education": [
        "education", "academic background", "academics", "qualifications", "educational qualifications"
    ],
    "experience": [
        "experience", "work experience", "employment", "employment history",
        "professional experience", "internships", "internship"
    ],
    "projects": [
        "projects", "academic projects", "personal projects", "key projects", "selected projects"
    ],
    "certifications": [
        "certifications", "certificates", "licenses & certifications", "licenses", "awards & certifications", "courses"
    ],
    "skills": [
        "skills", "technical skills", "core competencies", "technologies", "skills & tools", "key skills"
    ],
    "summary": [
        "summary", "professional summary", "objective", "career objective", "profile", "about me"
    ],
}

DEGREE_KEYWORDS = [
    r"b\.?\s*tech", r"b\.?\s*e\.?", r"m\.?\s*tech", r"m\.?\s*s\.?", r"b\.?\s*sc", r"m\.?\s*sc",
    r"b\.?\s*c\.?\s*a", r"m\.?\s*c\.?\s*a", r"bachelor", r"master", r"ph\.?\s*d", r"diploma",
    r"computer science", r"information technology", r"engineering", r"university", r"college",
    r"institute of technology", r"cgpa", r"gpa",
]


def validate_file_magic(content: bytes, ext: str) -> bool:
    if ext == ".pdf":
        return content.startswith(b"%PDF")
    if ext == ".docx":
        # DOCX is a ZIP archive starting with PK\x03\x04
        return content.startswith(b"PK\x03\x04")
    return False


def extract_text_from_pdf(file_path: Path) -> Tuple[str, int]:
    pages_text: List[str] = []
    reader = PdfReader(str(file_path))
    page_count = len(reader.pages)
    if page_count == 0:
        return "", 0
    for page in reader.pages:
        pages_text.append(page.extract_text() or "")
    return "\n".join(pages_text).strip(), page_count


def extract_text_from_docx(file_path: Path) -> Tuple[str, int]:
    doc = Document(str(file_path))
    parts: List[str] = []
    for para in doc.paragraphs:
        if para.text and para.text.strip():
            parts.append(para.text.strip())
    for table in doc.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                parts.append(row_text)
    full_text = "\n".join(parts).strip()
    approx_pages = max(1, (len(full_text) // 2500) + 1) if full_text else 0
    return full_text, approx_pages


def extract_resume_text(file_path: Path, ext: str) -> Tuple[str, int]:
    ext = ext.lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_path)
    if ext == ".docx":
        return extract_text_from_docx(file_path)
    raise ValueError(f"Unsupported file format: {ext}")


def _split_sections(text: str) -> Dict[str, List[str]]:
    sections: Dict[str, List[str]] = {"header": []}
    current_section = "header"

    all_headers: Dict[str, str] = {}
    for canonical, variants in SECTION_HEADERS.items():
        for v in variants:
            all_headers[v.lower()] = canonical

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        cleaned_header = re.sub(r"[:\-_|•]+$", "", line).strip().lower()
        cleaned_header = re.sub(r"\s+", " ", cleaned_header)
        if cleaned_header in all_headers and len(line) <= 45:
            current_section = all_headers[cleaned_header]
            sections.setdefault(current_section, [])
            continue
        sections.setdefault(current_section, []).append(line)

    return sections


def _extract_email(text: str) -> str:
    match = re.search(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}", text)
    return match.group(0) if match else ""


def _extract_phone(text: str) -> str:
    patterns = [
        r"(?:\+\d{1,3}[\s\-]?)?(?:\(?\d{3}\)?[\s\-]?)\d{3}[\s\-]?\d{4}",
        r"(?:\+91[\s\-]?)?[6-9]\d{4}[\s\-]?\d{5}",
    ]
    for pattern in patterns:
        match = re.search(pattern, text)
        if match:
            candidate = match.group(0).strip()
            digits = re.sub(r"\D", "", candidate)
            if 10 <= len(digits) <= 13:
                return candidate
    return ""


def _extract_links(text: str) -> Dict[str, str]:
    linkedin = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[A-Za-z0-9\-_%]+/?", text, re.I)
    github = re.search(r"(?:https?://)?(?:www\.)?github\.com/[A-Za-z0-9\-_]+/?", text, re.I)
    return {
        "linkedin": linkedin.group(0) if linkedin else "",
        "github": github.group(0) if github else "",
    }


def _extract_name(lines: List[str], email: str) -> str:
    skip_words = {
        "resume", "curriculum vitae", "cv", "profile", "summary",
        "objective", "contact", "skills", "education", "experience",
    }
    for line in lines[:8]:
        clean = line.strip()
        if not clean or len(clean) > 48:
            continue
        low = clean.lower()
        if low in skip_words or "@" in clean or "http" in low or "linkedin" in low or "github" in low:
            continue
        if re.search(r"\d{4,}", clean):
            continue
        words = [w for w in re.split(r"\s+", clean) if re.match(r"^[A-Za-z][A-Za-z.\-']*$", w)]
        if 1 <= len(words) <= 4 and len(words) == len(clean.split()):
            return " ".join(w.capitalize() if w.isupper() else w for w in words)

    if email:
        local = email.split("@")[0]
        parts = [p.capitalize() for p in re.split(r"[._\-]+", local) if p.isalpha() and len(p) > 1]
        if parts:
            return " ".join(parts[:3])
    return "Unknown Candidate"


def extract_skills(text: str) -> Dict[str, List[str]]:
    lower_text = text.lower()
    technical: List[str] = []
    by_category: Dict[str, List[str]] = {}

    for skill, meta in SKILL_TAXONOMY.items():
        terms = [skill.lower()] + [a.lower() for a in meta.get("aliases", [])]
        matched = False
        for term in terms:
            if len(term) <= 2 and term in {"c", "r", "go", "py", "js", "ts", "cv", "ml", "dl", "ai"}:
                if term == "c":
                    pattern = r"(?<![a-zA-Z0-9+#])c(?![a-zA-Z0-9+#])"
                    # Guard against matching standalone "C" in initials unless programming context appears
                    if re.search(r"\b(?:c\s*/\s*c\+\+|c\s+programming|languages?\s*[:\-].*\bc\b|\bc\s*,\s*c\+\+)\b", lower_text):
                        matched = True
                elif term == "r":
                    if re.search(r"\b(?:r\s+programming|languages?\s*[:\-].*\br\b|\br\s*,\s*python|python\s*,\s*r\b)\b", lower_text):
                        matched = True
                elif term == "go":
                    if re.search(r"\b(?:golang|go\s+programming|\bgo\s*,\s*(?:python|java|rust|c\+\+))\b", lower_text):
                        matched = True
                else:
                    pattern = rf"(?<![a-zA-Z0-9]){re.escape(term)}(?![a-zA-Z0-9])"
                    if re.search(pattern, lower_text):
                        matched = True
            else:
                pattern = rf"(?<![a-zA-Z0-9]){re.escape(term)}(?![a-zA-Z0-9])"
                if re.search(pattern, lower_text):
                    matched = True
            if matched:
                break

        if matched:
            technical.append(skill)
            cat = meta["category"]
            by_category.setdefault(cat, []).append(skill)

    soft: List[str] = []
    for s in SOFT_SKILLS:
        if re.search(rf"(?<![a-zA-Z]){re.escape(s.lower())}(?![a-zA-Z])", lower_text):
            soft.append(s)

    languages = by_category.get("Languages", [])
    frameworks = by_category.get("Frameworks", [])

    return {
        "technical_skills": sorted(technical),
        "soft_skills": sorted(soft),
        "programming_languages": sorted(languages),
        "frameworks": sorted(frameworks),
        "by_category": {k: sorted(v) for k, v in sorted(by_category.items())},
    }


def _extract_section_items(lines: List[str], max_items: int = 12) -> List[str]:
    items: List[str] = []
    for line in lines:
        cleaned = re.sub(r"^[\s•\-*▪◦▸►]+", "", line).strip()
        if len(cleaned) >= 4:
            items.append(cleaned)
        if len(items) >= max_items:
            break
    return items


def _extract_education(sections: Dict[str, List[str]], full_text: str) -> List[str]:
    edu_lines = sections.get("education", [])
    if edu_lines:
        return _extract_section_items(edu_lines, max_items=8)
    # Fallback search across text lines
    matches = []
    for line in full_text.splitlines():
        s = line.strip()
        if 8 <= len(s) <= 160 and any(re.search(kw, s, re.I) for kw in DEGREE_KEYWORDS[:12]):
            matches.append(s)
        if len(matches) >= 5:
            break
    return matches


def _estimate_experience_years(text: str, experience_lines: List[str]) -> float:
    explicit = re.search(r"(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience", text, re.I)
    if explicit:
        try:
            return min(25.0, float(explicit.group(1)))
        except ValueError:
            pass
    exp_blob = "\n".join(experience_lines)
    years = sorted({int(y) for y in re.findall(r"\b(20\d{2}|19\d{2})\b", exp_blob)})
    if len(years) >= 2:
        diff = years[-1] - years[0]
        if 0 < diff <= 25:
            return float(diff)
    if experience_lines:
        return 0.5
    return 0.0


def _extract_bullets(text: str) -> List[str]:
    bullets = []
    for line in text.splitlines():
        stripped = line.strip()
        if re.match(r"^[•\-*▪◦▸►]\s+", stripped):
            clean = re.sub(r"^[•\-*▪◦▸►]\s+", "", stripped).strip()
            if len(clean) >= 12:
                bullets.append(clean)
    return bullets


def parse_resume_content(text: str, page_count: int = 1) -> Dict:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    sections = _split_sections(text)
    email = _extract_email(text)
    phone = _extract_phone(text)
    links = _extract_links(text)
    name = _extract_name(sections.get("header", lines), email)
    skills = extract_skills(text)
    education = _extract_education(sections, text)
    experience = _extract_section_items(sections.get("experience", []), max_items=15)
    projects = _extract_section_items(sections.get("projects", []), max_items=15)
    certifications = _extract_section_items(sections.get("certifications", []), max_items=10)
    summary = " ".join(sections.get("summary", []))[:600]
    bullets = _extract_bullets(text)
    words = re.findall(r"\b\w+\b", text)
    exp_years = _estimate_experience_years(text, experience)

    return {
        "candidate_name": name,
        "email": email,
        "phone": phone,
        "links": links,
        "summary": summary,
        "education": education,
        "experience": experience,
        "estimated_experience_years": exp_years,
        "projects": projects,
        "certifications": certifications,
        "technical_skills": skills["technical_skills"],
        "soft_skills": skills["soft_skills"],
        "programming_languages": skills["programming_languages"],
        "frameworks": skills["frameworks"],
        "skills_by_category": skills["by_category"],
        "sections_detected": sorted([k for k, v in sections.items() if k != "header" and v]),
        "bullet_count": len(bullets),
        "sample_bullets": bullets[:12],
        "word_count": len(words),
        "page_count": page_count,
    }

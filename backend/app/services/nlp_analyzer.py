"""Hybrid NLP analyzer: pure-Python TF-IDF + Cosine Similarity (Vercel-friendly, zero heavy ML libs,
with optional Sentence Transformers when installed locally), transparent indicative ATS scoring,
skill gap analysis, improvement suggestions, and roadmaps."""

from collections import Counter
import logging
import math
import re
from typing import Dict, List, Set, Tuple

from app.config.settings import get_settings
from app.services.skills_data import (
    ROADMAP_LIBRARY,
    SKILL_SIMILARITY_GROUPS,
    STRONG_ACTION_VERBS,
    WEAK_PHRASES,
)

logger = logging.getLogger(__name__)

_st_model = None
_st_attempted = False

_STOP_WORDS: Set[str] = {
    "a", "an", "the", "and", "or", "but", "if", "while", "with", "without", "for", "from",
    "to", "of", "in", "on", "at", "by", "as", "is", "are", "was", "were", "be", "been",
    "being", "have", "has", "had", "do", "does", "did", "will", "would", "shall", "should",
    "can", "could", "may", "might", "must", "this", "that", "these", "those", "it", "its",
    "they", "them", "their", "we", "our", "you", "your", "i", "my", "me", "he", "she", "his",
    "her", "who", "which", "what", "when", "where", "why", "how", "all", "any", "both", "each",
    "more", "most", "other", "some", "such", "no", "nor", "not", "only", "own", "same", "so",
    "than", "too", "very", "just", "also", "about", "into", "through", "during", "before",
    "after", "above", "below", "between", "under", "again", "further", "then", "once", "here",
    "there", "using", "used", "use", "built", "work", "worked",
}


def _get_sentence_transformer():
    """Lazily load Sentence Transformers model only when enabled and installed."""
    global _st_model, _st_attempted
    settings = get_settings()
    if not settings.USE_SENTENCE_TRANSFORMERS:
        return None
    if _st_attempted:
        return _st_model
    _st_attempted = True
    try:
        from sentence_transformers import SentenceTransformer  # type: ignore

        _st_model = SentenceTransformer(settings.SENTENCE_TRANSFORMER_MODEL)
        logger.info("Loaded SentenceTransformer model: %s", settings.SENTENCE_TRANSFORMER_MODEL)
    except Exception as exc:
        logger.warning(
            "Sentence Transformers unavailable (%s). Falling back to TF-IDF + Cosine Similarity.",
            exc,
        )
        _st_model = None
    return _st_model


def _tokenize_ngrams(text: str) -> List[str]:
    """Lowercase tokenization preserving tech tokens like c++, c#, node.js, plus 2-grams."""
    raw_tokens = re.findall(r"[a-z0-9][a-z0-9+#.\-]*", text.lower())
    tokens = [t.strip(".-") for t in raw_tokens if len(t.strip(".-")) > 1 and t.strip(".-") not in _STOP_WORDS]
    bigrams = [f"{tokens[i]} {tokens[i + 1]}" for i in range(len(tokens) - 1)]
    return tokens + bigrams


def _tfidf_cosine_similarity(text_a: str, text_b: str) -> float:
    """Lightweight pure-Python TF-IDF (sublinear TF + smoothed IDF) cosine similarity."""
    tokens_a = _tokenize_ngrams(text_a)
    tokens_b = _tokenize_ngrams(text_b)
    if not tokens_a or not tokens_b:
        return 0.0

    tf_a = Counter(tokens_a)
    tf_b = Counter(tokens_b)
    vocab = set(tf_a.keys()) | set(tf_b.keys())
    n_docs = 2

    dot = 0.0
    norm_a = 0.0
    norm_b = 0.0
    for term in vocab:
        df = (1 if term in tf_a else 0) + (1 if term in tf_b else 0)
        idf = math.log((1 + n_docs) / (1 + df)) + 1.0
        wa = (1.0 + math.log(tf_a[term])) * idf if term in tf_a else 0.0
        wb = (1.0 + math.log(tf_b[term])) * idf if term in tf_b else 0.0
        dot += wa * wb
        norm_a += wa * wa
        norm_b += wb * wb

    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return max(0.0, min(1.0, dot / (math.sqrt(norm_a) * math.sqrt(norm_b))))


def compute_semantic_similarity(text_a: str, text_b: str) -> Tuple[float, str]:
    """Return (similarity_0_to_1, engine_name)."""
    if not text_a.strip() or not text_b.strip():
        return 0.0, "TF-IDF + Cosine Similarity"

    model = _get_sentence_transformer()
    if model is not None:
        try:
            embeddings = model.encode([text_a[:4000], text_b[:4000]], normalize_embeddings=True)
            sim = float(sum(float(a) * float(b) for a, b in zip(embeddings[0], embeddings[1])))
            return max(0.0, min(1.0, sim)), "Sentence Transformers (all-MiniLM-L6-v2)"
        except Exception as exc:
            logger.warning("Sentence Transformer inference failed: %s", exc)

    sim = _tfidf_cosine_similarity(text_a, text_b)
    return sim, "TF-IDF + Cosine Similarity"


def _are_skills_related(skill_a: str, skill_b: str) -> bool:
    if skill_a.lower() == skill_b.lower():
        return True
    for group in SKILL_SIMILARITY_GROUPS:
        g_low = {s.lower() for s in group}
        if skill_a.lower() in g_low and skill_b.lower() in g_low:
            return True
    return False


def match_resume_to_role(
    resume_text: str,
    parsed_data: Dict,
    job_role: Dict,
) -> Dict:
    candidate_skills = set(parsed_data.get("technical_skills", []))
    candidate_lower = {s.lower() for s in candidate_skills}

    required = job_role.get("required_skills", [])
    optional = job_role.get("optional_skills", [])

    acquired: List[str] = []
    partial: List[str] = []
    missing: List[str] = []

    for req in required:
        if req.lower() in candidate_lower:
            acquired.append(req)
        elif any(_are_skills_related(req, cs) for cs in candidate_skills):
            partial.append(req)
        else:
            missing.append(req)

    optional_matched = [s for s in optional if s.lower() in candidate_lower]
    optional_missing = [s for s in optional if s.lower() not in candidate_lower]

    req_score = (
        (len(acquired) * 1.0 + len(partial) * 0.45) / len(required)
        if required
        else 0.0
    )
    opt_score = len(optional_matched) / len(optional) if optional else 0.0

    role_corpus = " ".join(
        [
            job_role.get("title", ""),
            job_role.get("description", ""),
            " ".join(required),
            " ".join(optional),
            " ".join(job_role.get("keywords", [])),
        ]
    )
    semantic_sim, engine_name = compute_semantic_similarity(resume_text, role_corpus)

    # Blend transparent weights: 60% required skills, 25% TF-IDF/semantic similarity, 15% optional skills
    compatibility = round(
        min(100.0, max(0.0, (req_score * 60.0) + (semantic_sim * 25.0) + (opt_score * 15.0))),
        1,
    )

    recommended_to_learn = missing + optional_missing[:4]

    suggestions: List[str] = []
    if missing:
        suggestions.append(
            f"Prioritize learning {', '.join(missing[:4])} — these are core requirements for {job_role['title']}."
        )
    if partial:
        suggestions.append(
            f"You have adjacent skills for {', '.join(partial)}. Highlight transferable experience and add explicit projects using them."
        )
    if semantic_sim < 0.25:
        suggestions.append(
            f"Align your summary and project bullet keywords closer to {job_role['title']} terminology (e.g., {', '.join(job_role.get('keywords', [])[:5])})."
        )
    if not suggestions:
        suggestions.append(
            f"Strong skill alignment with {job_role['title']}! Focus on quantified project outcomes and system-level depth to stand out."
        )

    return {
        "role_slug": job_role["slug"],
        "role_title": job_role["title"],
        "compatibility_percentage": compatibility,
        "required_skill_coverage": round(req_score * 100, 1),
        "semantic_similarity_score": round(semantic_sim * 100, 1),
        "matching_engine": engine_name,
        "acquired_skills": acquired,
        "partially_matched_skills": partial,
        "missing_skills": missing,
        "optional_matched_skills": optional_matched,
        "recommended_to_learn": recommended_to_learn,
        "suggestions": suggestions,
    }


def match_resume_to_job(resume_text: str, parsed_data: Dict, job: Dict) -> Dict:
    candidate_skills = set(parsed_data.get("technical_skills", []))
    candidate_lower = {s.lower() for s in candidate_skills}
    req = job.get("required_skills", [])

    matched = [s for s in req if s.lower() in candidate_lower]
    partial = [
        s for s in req
        if s.lower() not in candidate_lower and any(_are_skills_related(s, cs) for cs in candidate_skills)
    ]
    missing = [s for s in req if s not in matched and s not in partial]

    skill_ratio = (len(matched) + 0.4 * len(partial)) / len(req) if req else 0.0
    job_corpus = f"{job.get('title', '')} {job.get('description', '')} {' '.join(req)}"
    sim, engine = compute_semantic_similarity(resume_text, job_corpus)

    # Experience alignment bonus
    exp_years = float(parsed_data.get("estimated_experience_years", 0.0))
    level = job.get("experience_level", "").lower()
    exp_bonus = 1.0
    if "2-4" in level or "senior" in level:
        exp_bonus = 1.0 if exp_years >= 2 else 0.55
    elif "1-3" in level:
        exp_bonus = 1.0 if exp_years >= 1 else 0.7

    score = round(
        min(99.0, max(5.0, skill_ratio * 65.0 + sim * 25.0 + exp_bonus * 10.0)),
        1,
    )

    return {
        "match_percentage": score,
        "matched_skills": matched,
        "partially_matched_skills": partial,
        "missing_skills": missing,
        "semantic_similarity": round(sim * 100, 1),
        "matching_engine": engine,
    }


def calculate_transparent_scores(resume_text: str, parsed_data: Dict, role_match: Dict) -> Dict:
    """Transparent indicative resume score out of 100 (NOT an official ATS score)."""
    tech_count = len(parsed_data.get("technical_skills", []))
    soft_count = len(parsed_data.get("soft_skills", []))
    edu_count = len(parsed_data.get("education", []))
    exp_count = len(parsed_data.get("experience", []))
    proj_count = len(parsed_data.get("projects", []))
    cert_count = len(parsed_data.get("certifications", []))
    word_count = parsed_data.get("word_count", 0)
    page_count = parsed_data.get("page_count", 1)
    bullet_count = parsed_data.get("bullet_count", 0)

    # 1. Skills Score (max 30 points)
    skills_score = min(30.0, tech_count * 2.2 + soft_count * 1.0 + (role_match["compatibility_percentage"] / 100.0) * 10.0)

    # 2. Education Score (max 15 points)
    education_score = 0.0
    if edu_count > 0:
        education_score = min(15.0, 9.0 + edu_count * 1.5)
        if re.search(r"(cgpa|gpa|%|percentage|honors|first class)", resume_text, re.I):
            education_score = min(15.0, education_score + 2.0)

    # 3. Experience Score (max 20 points)
    exp_years = parsed_data.get("estimated_experience_years", 0.0)
    if exp_count > 0:
        experience_score = min(20.0, 10.0 + min(exp_years * 2.0, 6.0) + min(exp_count, 4))
    else:
        # Fresher-friendly partial credit if internships/projects exist
        experience_score = 6.0 if proj_count >= 2 else (3.0 if proj_count == 1 else 0.0)

    # 4. Projects Score (max 20 points)
    if proj_count > 0:
        has_metrics = bool(re.search(r"\b\d+%|\b\d+\+|\b\d+x\b|\busers?\b|\blatency\b", "\n".join(parsed_data.get("projects", [])), re.I))
        project_score = min(20.0, 8.0 + min(proj_count, 4) * 2.2 + (3.2 if has_metrics else 0.0))
    else:
        project_score = 0.0

    # 5. Formatting & Completeness (max 15 points)
    fmt = 0.0
    if parsed_data.get("email"):
        fmt += 2.5
    if parsed_data.get("phone"):
        fmt += 2.0
    if parsed_data.get("links", {}).get("linkedin") or parsed_data.get("links", {}).get("github"):
        fmt += 1.5
    if parsed_data.get("summary"):
        fmt += 2.0
    if cert_count > 0:
        fmt += 1.5
    if 220 <= word_count <= 950:
        fmt += 3.0
    elif 120 <= word_count <= 1300:
        fmt += 1.5
    if 1 <= page_count <= 2:
        fmt += 1.5
    if bullet_count >= 3:
        fmt += 1.0
    formatting_score = min(15.0, fmt)

    overall = round(skills_score + education_score + experience_score + project_score + formatting_score, 1)

    feedback: List[Dict] = []
    if not parsed_data.get("email") or not parsed_data.get("phone"):
        feedback.append({"type": "warning", "item": "Contact details incomplete — ensure both email and phone number are clearly listed."})
    if not parsed_data.get("links", {}).get("github") and not parsed_data.get("links", {}).get("linkedin"):
        feedback.append({"type": "tip", "item": "Add LinkedIn and GitHub profile URLs so recruiters can verify your portfolio."})
    if not parsed_data.get("summary"):
        feedback.append({"type": "warning", "item": "No professional summary section detected. Add a concise 2-3 sentence target-role summary."})
    if word_count < 220:
        feedback.append({"type": "warning", "item": f"Resume text is quite short ({word_count} words). Expand project impact and technical details."})
    elif word_count > 1000:
        feedback.append({"type": "tip", "item": f"Resume is lengthy ({word_count} words). Keep it concise — ideally 1 page for students/freshers, 1-2 pages max."})
    else:
        feedback.append({"type": "good", "item": f"Good resume length ({word_count} words across {page_count} page(s))."})
    if proj_count >= 2:
        feedback.append({"type": "good", "item": f"Strong project visibility ({proj_count} project lines/entries detected)."})
    if bullet_count >= 4:
        feedback.append({"type": "good", "item": "Bullet-point formatting detected — easier for recruiters and parsers to scan."})
    else:
        feedback.append({"type": "tip", "item": "Use crisp bullet points starting with strong action verbs instead of dense paragraphs."})

    return {
        "overall": overall,
        "skills": round(skills_score, 1),
        "skills_max": 30,
        "education": round(education_score, 1),
        "education_max": 15,
        "experience": round(experience_score, 1),
        "experience_max": 20,
        "projects": round(project_score, 1),
        "projects_max": 20,
        "formatting": round(formatting_score, 1),
        "formatting_max": 15,
        "disclaimer": (
            "This score is an indicative, rule-based and NLP-assisted assessment designed for "
            "self-improvement and academic demonstration. It is NOT an official proprietary ATS score."
        ),
        "scoring_weights": [
            {"criterion": "Skills & Role Keyword Alignment", "max_points": 30},
            {"criterion": "Education & Academic Details", "max_points": 15},
            {"criterion": "Work Experience / Internships", "max_points": 20},
            {"criterion": "Projects & Measurable Impact", "max_points": 20},
            {"criterion": "Formatting & Completeness", "max_points": 15},
        ],
        "formatting_feedback": feedback,
    }


def generate_improvements(resume_text: str, parsed_data: Dict, role_match: Dict) -> Dict:
    lower_text = resume_text.lower()
    suggestions: List[Dict] = []

    missing = role_match.get("missing_skills", [])
    if missing:
        suggestions.append({
            "category": "Missing Technical Skills",
            "priority": "High",
            "title": f"Bridge core gaps for {role_match['role_title']}",
            "description": f"Your resume does not mention {', '.join(missing[:5])}. Build a small hands-on project or lab using at least two of these and document it on GitHub.",
        })

    # Action verbs & weak phrases check
    used_strong = sorted({v for v in STRONG_ACTION_VERBS if re.search(rf"\b{v}\b", lower_text)})
    used_weak = sorted({p for p in WEAK_PHRASES if p in lower_text})
    if used_weak:
        suggestions.append({
            "category": "Action Verbs",
            "priority": "Medium",
            "title": "Replace passive or weak phrases",
            "description": f"Detected weak phrasing: {', '.join(used_weak)}. Replace with ownership verbs like Engineered, Implemented, Automated, or Optimized.",
        })
    elif len(used_strong) < 5:
        suggestions.append({
            "category": "Action Verbs",
            "priority": "Medium",
            "title": "Use stronger impact verbs",
            "description": "Start each bullet with a decisive verb (e.g., Built, Designed, Optimized, Deployed, Automated, Reduced) to highlight ownership.",
        })

    # Quantifiable metrics check
    metric_matches = re.findall(r"\b\d+(?:\.\d+)?%|\b\d+\+\s*(?:users|requests|apis|records|tests|students)|\b\d+x\b", lower_text)
    if len(metric_matches) < 2:
        suggestions.append({
            "category": "Measurable Achievements",
            "priority": "High",
            "title": "Quantify your results with numbers",
            "description": "Few measurable metrics were found. Add scale, speed, accuracy, or efficiency figures (e.g., 'reduced response time by 35%', 'achieved 91% F1-score', 'served 200+ test records').",
        })

    # Project descriptions check
    if len(parsed_data.get("projects", [])) < 2:
        suggestions.append({
            "category": "Projects",
            "priority": "High",
            "title": "Add detailed academic or personal projects",
            "description": "Include 2–3 substantive projects using the Problem → Tech Stack → Action → Measurable Result format.",
        })

    # Summary check
    if not parsed_data.get("summary"):
        role_title = role_match["role_title"]
        top_skills = ", ".join(parsed_data.get("technical_skills", [])[:4]) or "modern software tools"
        suggestions.append({
            "category": "Professional Summary",
            "priority": "Medium",
            "title": "Add a targeted 2-sentence summary",
            "description": f"Example: 'Detail-oriented Computer Science undergraduate skilled in {top_skills}. Seeking a {role_title} role to build reliable, measurable software solutions.'",
        })

    # Formatting check
    if not parsed_data.get("links", {}).get("github"):
        suggestions.append({
            "category": "Portfolio & Links",
            "priority": "Low",
            "title": "Include a GitHub or portfolio link",
            "description": "Linking live repositories lets interviewers immediately review code quality and documentation.",
        })

    if not parsed_data.get("certifications"):
        suggestions.append({
            "category": "Certifications",
            "priority": "Low",
            "title": "List relevant certifications or coursework",
            "description": "Adding verified cloud, database, or AI/ML coursework strengthens credibility for fresher and internship roles.",
        })

    # Tailored Before/After bullet examples
    role_title = role_match["role_title"]
    before_after = [
        {
            "area": "Project Impact",
            "before": "Worked on a web application using React and Python for college project.",
            "after": "Engineered a full-stack React and FastAPI resume analyzer with MongoDB persistence, cutting manual screening time by 60% across 50+ test documents.",
        },
        {
            "area": "Weak Verbs & Clarity",
            "before": "Responsible for database queries and helping with backend APIs.",
            "after": "Designed indexed MongoDB collections and 12+ validated REST API endpoints with JWT authentication, achieving sub-120ms average local response times.",
        },
        {
            "area": f"Role Alignment ({role_title})",
            "before": "Familiar with machine learning and Python libraries.",
            "after": "Implemented a TF-IDF and cosine similarity matching pipeline in Scikit-learn to rank candidate-job compatibility with transparent skill-gap breakdowns.",
        },
        {
            "area": "Teamwork & Delivery",
            "before": "Did coding in a group of 4 students for final semester.",
            "after": "Collaborated in a 4-member Agile team using Git feature branches and code reviews, delivering the deployed MVP 1 week ahead of evaluation.",
        },
    ]

    summary_rewrite = (
        f"Aspiring {role_title} with hands-on experience in "
        f"{', '.join(parsed_data.get('technical_skills', [])[:4]) or 'software development'}. "
        f"Proven ability to build end-to-end academic projects, write clean modular code, and "
        f"continuously upskill in {', '.join(missing[:2]) if missing else 'scalable system design'}."
    )

    return {
        "suggestions": suggestions,
        "before_after_examples": before_after,
        "strong_verbs_found": used_strong,
        "weak_phrases_found": used_weak,
        "recommended_action_verbs": [v.capitalize() for v in STRONG_ACTION_VERBS[:16]],
        "metrics_count": len(metric_matches),
        "suggested_summary": summary_rewrite,
    }


def generate_learning_roadmap(target_role_title: str, skills_to_learn: List[str]) -> Dict:
    """Build a structured Beginner -> Intermediate -> Advanced roadmap for missing skills."""
    stages = {"Beginner": [], "Intermediate": [], "Advanced": []}
    seen = set()

    for skill in skills_to_learn:
        if skill in seen:
            continue
        seen.add(skill)
        entry = ROADMAP_LIBRARY.get(skill)
        if entry:
            level = entry["level"]
            stages[level].append({
                "skill": skill,
                "duration": entry["duration"],
                "topics": entry["topics"],
                "mini_project": entry["project"],
                "recommended_resource": entry["resource"],
            })
        else:
            stages["Intermediate"].append({
                "skill": skill,
                "duration": "1-2 weeks",
                "topics": [
                    f"Core fundamentals and syntax/concepts of {skill}",
                    f"Common real-world patterns and best practices in {skill}",
                    f"Integrating {skill} into a portfolio project with tests",
                ],
                "mini_project": f"Build a small documented demo showcasing {skill} for {target_role_title}.",
                "recommended_resource": f"Official {skill} Documentation & hands-on tutorials",
            })

    return {
        "target_role": target_role_title,
        "total_skills": len(seen),
        "stages": [
            {"level": "Beginner", "subtitle": "Foundations & core tools", "items": stages["Beginner"]},
            {"level": "Intermediate", "subtitle": "Applied development & integration", "items": stages["Intermediate"]},
            {"level": "Advanced", "subtitle": "Production depth & architecture", "items": stages["Advanced"]},
        ],
        "note": "Roadmap is personalized from detected skill gaps and lists reputable documentation categories without fabricated course links.",
    }

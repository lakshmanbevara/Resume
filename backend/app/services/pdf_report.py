"""Downloadable PDF report generator using ReportLab."""

from io import BytesIO
from datetime import datetime
from typing import Dict
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


def _safe(text: str) -> str:
    return (
        str(text or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def build_resume_pdf_report(resume_doc: Dict, analysis_doc: Dict) -> BytesIO:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=0.6 * inch,
        rightMargin=0.6 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
        title="SmartCV Analysis Report",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TitleStyle",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=colors.HexColor("#1e1b4b"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "SubtitleStyle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#4f46e5"),
        spaceAfter=10,
    )
    section_style = ParagraphStyle(
        "SectionStyle",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=colors.HexColor("#312e81"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BodyStyle",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1e293b"),
    )
    muted_style = ParagraphStyle(
        "MutedStyle",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#64748b"),
    )

    parsed = resume_doc.get("parsed_data", {})
    scores = analysis_doc.get("scores", {})
    role_match = analysis_doc.get("role_match", {})
    improvements = analysis_doc.get("improvements", {})

    story = []

    # Header
    story.append(Paragraph("SmartCV — AI Resume Analysis Report", title_style))
    generated_at = datetime.now().strftime("%Y-%m-%d %H:%M")
    story.append(
        Paragraph(
            f"Generated on {generated_at}  |  Target Role: {_safe(role_match.get('role_title', 'N/A'))}  |  Engine: {_safe(role_match.get('matching_engine', 'TF-IDF'))}",
            subtitle_style,
        )
    )
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#6366f1")))
    story.append(Spacer(1, 10))

    # Candidate Information
    story.append(Paragraph("1. Candidate Information", section_style))
    cand_rows = [
        ["Candidate Name", _safe(parsed.get("candidate_name", "Unknown"))],
        ["Email", _safe(parsed.get("email", "Not detected") or "Not detected")],
        ["Phone", _safe(parsed.get("phone", "Not detected") or "Not detected")],
        ["Source File", _safe(resume_doc.get("original_filename", ""))],
        ["Estimated Experience", f"{parsed.get('estimated_experience_years', 0)} years"],
        ["Word / Page Count", f"{parsed.get('word_count', 0)} words / {parsed.get('page_count', 1)} page(s)"],
    ]
    cand_table = Table(cand_rows, colWidths=[1.8 * inch, 4.9 * inch])
    cand_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#eef2ff")),
                ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#312e81")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(cand_table)

    # Overall Score Breakdown
    story.append(Paragraph("2. Indicative Resume Score Breakdown", section_style))
    score_rows = [
        ["Evaluation Criterion", "Score", "Maximum"],
        ["Overall Resume Score", f"{scores.get('overall', 0)}", "100"],
        ["Skills & Role Alignment", f"{scores.get('skills', 0)}", f"{scores.get('skills_max', 30)}"],
        ["Education & Academics", f"{scores.get('education', 0)}", f"{scores.get('education_max', 15)}"],
        ["Experience / Internships", f"{scores.get('experience', 0)}", f"{scores.get('experience_max', 20)}"],
        ["Projects & Impact", f"{scores.get('projects', 0)}", f"{scores.get('projects_max', 20)}"],
        ["Formatting & Completeness", f"{scores.get('formatting', 0)}", f"{scores.get('formatting_max', 15)}"],
    ]
    score_table = Table(score_rows, colWidths=[3.7 * inch, 1.5 * inch, 1.5 * inch])
    score_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#eef2ff")),
                ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ALIGN", (1, 0), (-1, -1), "CENTER"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(score_table)
    story.append(Spacer(1, 5))
    story.append(
        Paragraph(
            f"Note: {_safe(scores.get('disclaimer', 'Indicative estimate only, not an official ATS score.'))}",
            muted_style,
        )
    )

    # Skills
    story.append(Paragraph("3. Extracted Skills", section_style))
    tech_skills = ", ".join(parsed.get("technical_skills", [])) or "None detected"
    soft_skills = ", ".join(parsed.get("soft_skills", [])) or "None detected"
    story.append(Paragraph(f"<b>Technical Skills:</b> {_safe(tech_skills)}", body_style))
    story.append(Spacer(1, 4))
    story.append(Paragraph(f"<b>Soft Skills:</b> {_safe(soft_skills)}", body_style))

    # Role Matching & Skill Gaps
    story.append(Paragraph("4. Job Role Compatibility & Skill Gap Analysis", section_style))
    gap_rows = [
        ["Metric / Category", "Details"],
        ["Target Role", _safe(role_match.get("role_title", ""))],
        ["Compatibility Score", f"{role_match.get('compatibility_percentage', 0)}%"],
        ["Semantic Similarity", f"{role_match.get('semantic_similarity_score', 0)}%"],
        ["Acquired Skills", _safe(", ".join(role_match.get("acquired_skills", [])) or "None")],
        ["Partially Matched", _safe(", ".join(role_match.get("partially_matched_skills", [])) or "None")],
        ["Missing Skills", _safe(", ".join(role_match.get("missing_skills", [])) or "None")],
    ]
    gap_table = Table(gap_rows, colWidths=[1.8 * inch, 4.9 * inch])
    gap_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#312e81")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("BACKGROUND", (0, 1), (0, -1), colors.HexColor("#f8fafc")),
                ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(gap_table)

    # AI Recommendations & Improvement Suggestions
    story.append(Paragraph("5. Personalized Improvement Suggestions", section_style))
    for idx, sug in enumerate(improvements.get("suggestions", [])[:8], start=1):
        story.append(
            Paragraph(
                f"<b>{idx}. [{_safe(sug.get('priority', 'Medium'))}] {_safe(sug.get('title', ''))}</b> — {_safe(sug.get('description', ''))}",
                body_style,
            )
        )
        story.append(Spacer(1, 3))

    if improvements.get("suggested_summary"):
        story.append(Spacer(1, 6))
        story.append(
            Paragraph(
                f"<b>Suggested Professional Summary:</b> {_safe(improvements['suggested_summary'])}",
                body_style,
            )
        )

    story.append(Spacer(1, 8))
    story.append(Paragraph("6. Before & After Bullet Examples", section_style))
    for ex in improvements.get("before_after_examples", [])[:3]:
        story.append(Paragraph(f"<b>{_safe(ex.get('area', 'Example'))}</b>", body_style))
        story.append(Paragraph(f"<i>Before:</i> {_safe(ex.get('before', ''))}", muted_style))
        story.append(Paragraph(f"<i>After:</i> {_safe(ex.get('after', ''))}", body_style))
        story.append(Spacer(1, 4))

    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cbd5e1")))
    story.append(
        Paragraph(
            "SmartCV Academic Project Report  |  Indicative NLP assessment only — not an official ATS result.",
            muted_style,
        )
    )

    doc.build(story)
    buffer.seek(0)
    return buffer

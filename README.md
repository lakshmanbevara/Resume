# SmartCV — AI-Powered Resume Analyzer & Job Recommendation System

SmartCV is a full-stack, SaaS-style AI/NLP web application designed as a **B.Tech 3rd-Year Computer Science and Technology academic project** and placement portfolio showcase.

It combines a responsive **React + Vite + Tailwind CSS** interface (dark & light themes) with a modular **FastAPI** REST backend, **MongoDB** persistence, **PDF/DOCX text extraction**, **hybrid NLP matching (TF-IDF + Cosine Similarity with optional Sentence Transformers)**, **transparent indicative scoring**, **skill-gap analysis**, **personalized learning roadmaps**, **downloadable PDF reports**, **sample job recommendations**, and an **Admin Dashboard**.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Project Objectives](#project-objectives)
3. [Key Features](#key-features)
4. [Technology Stack](#technology-stack)
5. [System Architecture](#system-architecture)
6. [Database Design (MongoDB)](#database-design-mongodb)
7. [Project Structure](#project-structure)
8. [Windows Installation & Setup Guide](#windows-installation--setup-guide)
9. [Environment Variables](#environment-variables)
10. [Running the Application](#running-the-application)
11. [REST API Documentation](#rest-api-documentation)
12. [Testing Instructions](#testing-instructions)
13. [Transparency & Security Notes](#transparency--security-notes)
14. [Future Enhancements](#future-enhancements)

---

## Problem Statement

Students and job seekers frequently submit resumes without knowing whether their skills, formatting, and project descriptions align with target technology roles. Proprietary Applicant Tracking Systems (ATS) give little feedback, leaving candidates unsure which skills are missing or how to improve weak bullet points.

## Project Objectives

- Automate text extraction and structured parsing from PDF and DOCX resumes.
- Detect technical skills, programming languages, frameworks, soft skills, education, experience, projects, and certifications.
- Compute a **transparent, explainable resume score (0–100)** and clearly explain that it is an indicative estimate rather than an official ATS score.
- Measure resume-to-role and resume-to-job compatibility using **TF-IDF vectorization + cosine similarity** (with optional Sentence Transformers semantic embeddings).
- Identify **Acquired**, **Partially Matched**, and **Missing** skills, then generate personalized improvement tips, before/after bullet rewrites, and a Beginner → Intermediate → Advanced learning roadmap.
- Provide downloadable **PDF analysis reports**, full **analysis history**, and an **Admin Dashboard** for managing sample job listings.

---

## Key Features

1. **Modern Landing Page**: Hero section, Features, How It Works, Benefits, responsive navbar, theme switcher, and footer.
2. **JWT Authentication & Profile Management**: Secure registration, login, logout, bcrypt password hashing, protected dashboard routes, and editable user profile.
3. **Resume Upload & Parsing**: Drag-and-drop PDF/DOCX upload, extension + magic-byte + 5 MB size validation, progress bar, PyMuPDF & python-docx extraction, and instant parsed preview.
4. **AI Resume Analysis**: Structured extraction + transparent score breakdown (Skills `/30`, Education `/15`, Experience `/20`, Projects `/20`, Formatting `/15`) with Recharts visualization.
5. **Job Role Matching & Skill Gap Analysis**: Compare against 8 seeded tech roles (`Python Developer`, `Java Developer`, `Full Stack Developer`, `Frontend Developer`, `Backend Developer`, `Data Analyst`, `Machine Learning Engineer`, `Cybersecurity Analyst`).
6. **Job Recommendations**: Filterable by role, location, experience level, and keyword. Uses a **clearly labelled fictional sample dataset** stored in MongoDB (no invented live postings or external links).
7. **AI Resume Improvement**: Action verb & metric audit, suggested professional summary, prioritized improvement tips, and tailored before/after bullet examples.
8. **Personalized Learning Roadmap**: Beginner, Intermediate, and Advanced tracks with topics, mini-projects, and official documentation references.
9. **Analysis History**: Compare previous resume scores via Recharts line chart, reopen reports, download PDFs, and delete old records.
10. **Downloadable PDF Reports**: Clean multi-section PDF generated server-side via ReportLab.
11. **Admin Dashboard**: View platform metrics, registered users, and perform CRUD operations on sample job listings.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Recharts, Lucide React, Axios |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic v2, PyJWT, bcrypt, ReportLab |
| **Database** | MongoDB (PyMongo driver with indexes and idempotent seeding) |
| **NLP / ML** | Scikit-learn (`TfidfVectorizer`, `cosine_similarity`), NumPy, Skill Taxonomy & Alias Matching, optional `sentence-transformers` (`all-MiniLM-L6-v2`) |
| **Parsing** | PyMuPDF (`fitz`) for PDF, `python-docx` for DOCX |

---

## System Architecture

```text
┌───────────────────────────┐        REST / JSON + JWT        ┌──────────────────────────────┐
│   React + Vite Frontend   │ ──────────────────────────────► │     FastAPI REST Backend     │
│  Tailwind · Recharts      │ ◄────────────────────────────── │  Auth · Resume · Jobs · PDF  │
└───────────────────────────┘                                 └──────────────┬───────────────┘
                                                                             │
                                       ┌─────────────────────────────────────┼────────────────────────────┐
                                       ▼                                     ▼                            ▼
                        ┌─────────────────────────┐          ┌─────────────────────────┐   ┌─────────────────────────┐
                        │   PDF/DOCX Parser       │          │   Hybrid NLP Engine     │   │   MongoDB Database      │
                        │ PyMuPDF · python-docx   │          │ TF-IDF · Cosine Sim.    │   │ users · resumes         │
                        │ ReportLab PDF Export    │          │ (opt. SentenceTransf.)  │   │ analysis_results        │
                        └─────────────────────────┘          └─────────────────────────┘   │ job_roles · job_listings│
                                                                                           │ recommendations         │
                                                                                           └─────────────────────────┘
```

---

## Database Design (MongoDB)

Collections created with indexes automatically on backend startup:

- **`users`**: `_id`, `name`, `email` (unique index), `password_hash`, `role` (`user`/`admin`), `target_role`, `headline`, `location`, `created_at`, `updated_at`
- **`resumes`**: `_id`, `user_id` (ref), `original_filename`, `stored_filename` (UUID), `file_type`, `file_size`, `extracted_text`, `parsed_data`, `latest_analysis_id`, `latest_score`, `latest_role_slug`, `latest_compatibility`, `created_at`
- **`analysis_results`**: `_id`, `resume_id` (ref), `user_id` (ref), `target_role`, `target_role_title`, `scores`, `role_match`, `improvements`, `skills_summary`, `matching_engine`, `created_at`
- **`job_roles`**: `_id`, `slug` (unique index), `title`, `description`, `required_skills`, `optional_skills`, `keywords`, `created_at`, `updated_at`
- **`job_listings`**: `_id`, `title`, `company`, `location`, `work_mode`, `experience_level`, `role_slug`, `description`, `required_skills`, `salary_range`, `is_sample: true`, `apply_note`, `created_at`, `updated_at`
- **`recommendations`**: `_id`, `user_id` (ref), `resume_id` (ref), `role_slug`, `top_match_percentage`, `recommended_count`, `job_ids`, `created_at`

---

## Project Structure

```text
smartcv/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── uploads/
│   ├── app/
│   │   ├── main.py
│   │   ├── config/
│   │   │   ├── settings.py
│   │   │   └── database.py
│   │   ├── models/
│   │   │   └── schemas.py
│   │   ├── routes/
│   │   │   ├── auth.py
│   │   │   ├── resume.py
│   │   │   ├── jobs.py
│   │   │   ├── dashboard.py
│   │   │   └── admin.py
│   │   ├── services/
│   │   │   ├── skills_data.py
│   │   │   ├── seed_service.py
│   │   │   ├── resume_parser.py
│   │   │   ├── nlp_analyzer.py
│   │   │   └── pdf_report.py
│   │   └── utils/
│   │       └── security.py
│   └── tests/
│       └── test_api.py
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── components/
        │   ├── ProtectedRoute.jsx
        │   └── UI.jsx
        ├── context/
        │   ├── AuthContext.jsx
        │   ├── ThemeContext.jsx
        │   └── ToastContext.jsx
        ├── layouts/
        │   └── DashboardLayout.jsx
        ├── pages/
        │   ├── LandingPage.jsx
        │   ├── LoginPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── UploadPage.jsx
        │   ├── AnalysisPage.jsx
        │   ├── SkillGapPage.jsx
        │   ├── JobsPage.jsx
        │   ├── ImprovementsPage.jsx
        │   ├── RoadmapPage.jsx
        │   ├── HistoryPage.jsx
        │   ├── ProfilePage.jsx
        │   └── AdminPage.jsx
        └── services/
            └── api.js
```

---

## Windows Installation & Setup Guide

### Prerequisites
- **Node.js** 18+ (verified with Node v24)
- **Python** 3.10+ (verified with Python 3.13)
- **MongoDB Community Server** (e.g., MongoDB 8.x installed at `C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe`)

### 1. Start MongoDB on Windows

**Option A — Windows Service (PowerShell as Administrator):**
```powershell
Start-Service MongoDB
```

**Option B — Manual foreground launch (if service is not configured):**
```powershell
mkdir C:\data\db -Force
& "C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe" --dbpath C:\data\db
```

### 2. Backend Setup
```powershell
cd d:\resume\smartcv\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

*(Optional)* To enable **Sentence Transformers** semantic embeddings instead of TF-IDF:
```powershell
pip install sentence-transformers
```
Then set `USE_SENTENCE_TRANSFORMERS=true` in `backend/.env`. (Downloads PyTorch and `all-MiniLM-L6-v2` weights on first run; if unavailable, SmartCV automatically falls back to TF-IDF + Cosine Similarity.)

### 3. Frontend Setup
```powershell
cd d:\resume\smartcv\frontend
npm install
Copy-Item .env.example .env
```

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Default | Description |
|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017` | MongoDB connection string |
| `MONGODB_DB_NAME` | `smartcv` | Database name |
| `JWT_SECRET_KEY` | *(dev placeholder)* | Change to a long random secret in production |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` | Token validity (24 hours) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `MAX_UPLOAD_SIZE_MB` | `5` | Upload file size limit |
| `USE_SENTENCE_TRANSFORMERS` | `false` | Optional transformer embedding toggle |
| `SEED_DEMO_ADMIN` | `true` | Seeds demo admin on first startup |

### Frontend (`frontend/.env`)
| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend FastAPI base URL |

---

## Running the Application

**Terminal 1 — Backend (FastAPI):**
```powershell
cd d:\resume\smartcv\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```
- API root: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

**Terminal 2 — Frontend (React + Vite):**
```powershell
cd d:\resume\smartcv\frontend
npm run dev
```
- Open `http://localhost:5173` in your browser.

### Demo Admin Account (for evaluation)
When `SEED_DEMO_ADMIN=true` in `backend/.env`, an admin account is created automatically:
- **Email:** `admin@smartcv.local`
- **Password:** `Admin@12345`

---

## REST API Documentation

Full OpenAPI/Swagger documentation is available live at `http://localhost:8000/docs`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | API, MongoDB & NLP engine status |
| `POST` | `/auth/register` | Public | Register user & return JWT |
| `POST` | `/auth/login` | Public | Authenticate user & return JWT |
| `GET` | `/auth/me` | JWT | Fetch current user profile |
| `PUT` | `/auth/profile` | JWT | Update user profile fields |
| `POST` | `/resume/upload` | JWT | Upload & parse PDF/DOCX resume |
| `POST` | `/resume/analyze` | JWT | Analyze resume against target role |
| `GET` | `/resume/history` | JWT | List current user's uploaded resumes |
| `GET` | `/resume/{id}` | JWT | Get resume details & latest analysis |
| `DELETE` | `/resume/{id}` | JWT | Delete resume, analyses & stored file |
| `GET` | `/jobs/roles` | Public | List 8 seeded target job roles |
| `GET` | `/jobs` | Public | List sample job dataset with filters |
| `POST` | `/jobs/match` | JWT | Role compatibility & skill gap analysis |
| `POST` | `/jobs/recommend` | JWT | Ranked sample job recommendations |
| `GET` | `/dashboard/stats` | JWT | Real MongoDB-aggregated dashboard stats |
| `GET` | `/analysis/{id}/improvements` | JWT | Personalized improvement suggestions |
| `POST` | `/roadmap/generate` | JWT | Generate Beginner/Intermediate/Advanced roadmap |
| `GET` | `/reports/{id}` | JWT | Download ReportLab PDF analysis report |
| `GET` | `/admin/stats` | Admin | Platform counts |
| `GET` | `/admin/users` | Admin | List registered users |
| `POST` | `/admin/jobs` | Admin | Create sample job listing |
| `PUT` | `/admin/jobs/{id}` | Admin | Update sample job listing |
| `DELETE` | `/admin/jobs/{id}` | Admin | Delete sample job listing |

---

## Testing Instructions

Run automated backend unit tests (parser, magic-byte validation, PDF/DOCX extraction, NLP scoring, role matching, learning roadmap, password hashing, JWT, and PDF report generation):

```powershell
cd d:\resume\smartcv\backend
.\.venv\Scripts\Activate.ps1
pytest -v
```

Verify frontend production build:
```powershell
cd d:\resume\smartcv\frontend
npm run build
```

---

## Transparency & Security Notes

- **Indicative Scoring Disclaimer:** SmartCV's resume score is a transparent, rule-based + NLP-assisted self-evaluation tool. It is **not** an official proprietary ATS score.
- **Sample Job Dataset:** All seeded job listings are fictional demonstration records explicitly marked as `(Sample)`. No real openings or external application links are invented.
- **Security Controls:** Passwords hashed with `bcrypt`; JWT Bearer authentication; strict per-user ownership checks; admin role guard; UUID file storage names; extension + magic-byte + size validation; uploaded documents are **never executed**.

---

## Future Enhancements

- Integration with authorized external job board APIs (e.g., Adzuna / Greenhouse / Lever feeds).
- OCR fallback (Tesseract) for scanned image-only PDFs.
- Interactive resume builder & side-by-side rewritten resume exporter.
- Multi-resume diff viewer highlighting exact skill and score gains between revisions.
- Docker Compose configuration for one-command deployment.

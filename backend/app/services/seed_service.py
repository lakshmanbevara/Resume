"""Idempotent database seed data for job roles, clearly labelled sample jobs, and optional demo admin."""

import logging
from pymongo.database import Database

from app.config.database import utcnow
from app.config.settings import get_settings
from app.utils.security import hash_password

logger = logging.getLogger(__name__)

JOB_ROLES = [
    {
        "slug": "python-developer",
        "title": "Python Developer",
        "description": "Design, build, and maintain scalable Python backend services, REST APIs, automation pipelines, and data-driven applications.",
        "required_skills": ["Python", "REST API", "SQL", "Git", "FastAPI", "PostgreSQL", "Pytest", "Docker"],
        "optional_skills": ["Flask", "Django", "MongoDB", "Redis", "Linux", "AWS", "CI/CD", "Data Structures"],
        "keywords": ["python", "api", "backend", "fastapi", "django", "flask", "sqlalchemy", "pytest", "automation", "scripting"],
    },
    {
        "slug": "java-developer",
        "title": "Java Developer",
        "description": "Develop robust enterprise backend applications using Java, Spring Boot, relational databases, and microservice patterns.",
        "required_skills": ["Java", "Spring Boot", "SQL", "REST API", "Git", "OOP", "Hibernate", "Maven"],
        "optional_skills": ["Microservices", "Docker", "Kubernetes", "PostgreSQL", "MySQL", "AWS", "CI/CD", "Data Structures"],
        "keywords": ["java", "spring", "spring boot", "hibernate", "jpa", "microservices", "enterprise", "junit", "maven", "api"],
    },
    {
        "slug": "full-stack-developer",
        "title": "Full Stack Developer",
        "description": "Build end-to-end web applications spanning modern React frontends, RESTful backend APIs, databases, and cloud deployment.",
        "required_skills": ["JavaScript", "React", "Node.js", "REST API", "SQL", "MongoDB", "HTML", "CSS", "Git"],
        "optional_skills": ["TypeScript", "Tailwind CSS", "FastAPI", "Python", "Express.js", "Docker", "JWT", "CI/CD", "Next.js"],
        "keywords": ["full stack", "frontend", "backend", "react", "node", "mongodb", "express", "api", "web development", "tailwind"],
    },
    {
        "slug": "frontend-developer",
        "title": "Frontend Developer",
        "description": "Craft accessible, responsive, high-performance user interfaces using modern JavaScript/TypeScript frameworks and design systems.",
        "required_skills": ["HTML", "CSS", "JavaScript", "React", "Tailwind CSS", "Responsive Design", "Git", "REST API"],
        "optional_skills": ["TypeScript", "Next.js", "Redux", "Vite", "Accessibility", "Pytest", "Vue.js", "Recharts"],
        "keywords": ["frontend", "ui", "ux", "react", "javascript", "typescript", "css", "tailwind", "responsive", "accessibility"],
    },
    {
        "slug": "backend-developer",
        "title": "Backend Developer",
        "description": "Architect reliable server-side logic, secure authentication, database schemas, caching layers, and high-throughput APIs.",
        "required_skills": ["Python", "REST API", "SQL", "PostgreSQL", "JWT", "Git", "Docker", "Linux"],
        "optional_skills": ["Node.js", "Java", "FastAPI", "Spring Boot", "MongoDB", "Redis", "Microservices", "System Design", "CI/CD"],
        "keywords": ["backend", "api", "database", "authentication", "security", "scaling", "docker", "microservices", "sql", "server"],
    },
    {
        "slug": "data-analyst",
        "title": "Data Analyst",
        "description": "Collect, clean, analyze, and visualize structured data to deliver actionable business insights and automated KPI dashboards.",
        "required_skills": ["SQL", "Python", "Pandas", "Excel", "Data Analysis", "Data Visualization", "Statistics", "Power BI"],
        "optional_skills": ["Tableau", "NumPy", "Matplotlib", "PostgreSQL", "ETL", "R", "Git"],
        "keywords": ["analytics", "dashboard", "kpi", "reporting", "sql", "excel", "power bi", "tableau", "statistics", "insights"],
    },
    {
        "slug": "machine-learning-engineer",
        "title": "Machine Learning Engineer",
        "description": "Develop, evaluate, and deploy machine learning and NLP models into reliable production pipelines and intelligent products.",
        "required_skills": ["Python", "Machine Learning", "Scikit-learn", "Pandas", "NumPy", "SQL", "Git", "Statistics"],
        "optional_skills": ["Deep Learning", "NLP", "PyTorch", "TensorFlow", "Sentence Transformers", "FastAPI", "Docker", "MLOps", "Feature Engineering"],
        "keywords": ["machine learning", "ai", "nlp", "model", "training", "evaluation", "pytorch", "tensorflow", "scikit-learn", "embeddings"],
    },
    {
        "slug": "cybersecurity-analyst",
        "title": "Cybersecurity Analyst",
        "description": "Monitor security events, assess vulnerabilities, defend web and network infrastructure, and support incident response operations.",
        "required_skills": ["Network Security", "Linux", "OWASP", "SIEM", "Incident Response", "Cryptography", "Bash", "Risk Assessment"],
        "optional_skills": ["Penetration Testing", "Wireshark", "Python", "Identity & Access Management", "Docker", "AWS", "SQL"],
        "keywords": ["security", "soc", "siem", "vulnerability", "owasp", "threat", "incident", "firewall", "cryptography", "linux"],
    },
]

# Clearly fictional sample dataset for B.Tech college project demonstration.
SAMPLE_JOB_LISTINGS = [
    {
        "title": "Junior Python Backend Developer (Sample)",
        "company": "Northstar Cloud Labs (Sample Company)",
        "location": "Bengaluru",
        "work_mode": "Hybrid",
        "experience_level": "Entry Level",
        "role_slug": "python-developer",
        "description": "Build and maintain FastAPI microservices, integrate PostgreSQL and MongoDB stores, write automated Pytest suites, and collaborate in Agile sprints.",
        "required_skills": ["Python", "FastAPI", "REST API", "PostgreSQL", "Git", "Pytest", "Docker"],
        "salary_range": "INR 5 - 8 LPA (Sample)",
    },
    {
        "title": "Python Automation & API Engineer (Sample)",
        "company": "OrbitFlow Systems (Sample Company)",
        "location": "Hyderabad",
        "work_mode": "Remote",
        "experience_level": "1-3 Years",
        "role_slug": "python-developer",
        "description": "Design REST APIs, automate ETL scripts, containerize background workers with Docker, and monitor production jobs on Linux servers.",
        "required_skills": ["Python", "Flask", "REST API", "SQL", "MongoDB", "Docker", "Linux"],
        "salary_range": "INR 7 - 11 LPA (Sample)",
    },
    {
        "title": "Associate Java Spring Boot Developer (Sample)",
        "company": "Vertex FinTech Demo (Sample Company)",
        "location": "Pune",
        "work_mode": "On-site",
        "experience_level": "Entry Level",
        "role_slug": "java-developer",
        "description": "Work on RESTful banking simulation APIs built with Java 17, Spring Boot, Hibernate, and MySQL with strong OOP fundamentals and unit testing.",
        "required_skills": ["Java", "Spring Boot", "Hibernate", "REST API", "SQL", "MySQL", "Git", "OOP"],
        "salary_range": "INR 5 - 7.5 LPA (Sample)",
    },
    {
        "title": "Java Microservices Engineer (Sample)",
        "company": "BluePeak Enterprise Software (Sample Company)",
        "location": "Bengaluru",
        "work_mode": "Hybrid",
        "experience_level": "1-3 Years",
        "role_slug": "java-developer",
        "description": "Architect resilient Spring Boot microservices, deploy via Docker and Kubernetes, and integrate CI/CD pipelines for enterprise platforms.",
        "required_skills": ["Java", "Spring Boot", "Microservices", "PostgreSQL", "Docker", "Kubernetes", "CI/CD", "Maven"],
        "salary_range": "INR 9 - 14 LPA (Sample)",
    },
    {
        "title": "Full Stack Developer Intern / Graduate (Sample)",
        "company": "BrightPath EduTech (Sample Company)",
        "location": "Remote",
        "work_mode": "Remote",
        "experience_level": "Fresher / Intern",
        "role_slug": "full-stack-developer",
        "description": "Contribute to a modern learning portal using React, Tailwind CSS, Node.js, Express.js, and MongoDB with JWT-based authentication.",
        "required_skills": ["JavaScript", "React", "Tailwind CSS", "Node.js", "Express.js", "MongoDB", "REST API", "Git"],
        "salary_range": "INR 4 - 6 LPA (Sample)",
    },
    {
        "title": "Full Stack Software Engineer (React + Python) (Sample)",
        "company": "NovaGrid Analytics (Sample Company)",
        "location": "Noida",
        "work_mode": "Hybrid",
        "experience_level": "1-3 Years",
        "role_slug": "full-stack-developer",
        "description": "Deliver end-to-end SaaS features combining React/TypeScript dashboards, FastAPI services, MongoDB, Redis caching, and Dockerized deployments.",
        "required_skills": ["React", "TypeScript", "Python", "FastAPI", "MongoDB", "REST API", "Docker", "Git"],
        "salary_range": "INR 8 - 13 LPA (Sample)",
    },
    {
        "title": "Frontend React Developer (Sample)",
        "company": "PixelCraft Studios (Sample Company)",
        "location": "Mumbai",
        "work_mode": "Hybrid",
        "experience_level": "Entry Level",
        "role_slug": "frontend-developer",
        "description": "Build responsive, accessible dashboards and SaaS interfaces using React, Tailwind CSS, Vite, Recharts, and REST API integration.",
        "required_skills": ["HTML", "CSS", "JavaScript", "React", "Tailwind CSS", "Responsive Design", "Git", "REST API"],
        "salary_range": "INR 4.5 - 7.5 LPA (Sample)",
    },
    {
        "title": "Senior UI / TypeScript Engineer (Sample)",
        "company": "CanvasWave Digital (Sample Company)",
        "location": "Remote",
        "work_mode": "Remote",
        "experience_level": "2-4 Years",
        "role_slug": "frontend-developer",
        "description": "Lead design-system components in React, TypeScript, and Next.js with WCAG accessibility, automated testing, and performance optimization.",
        "required_skills": ["TypeScript", "React", "Next.js", "Tailwind CSS", "Accessibility", "Redux", "Git"],
        "salary_range": "INR 10 - 16 LPA (Sample)",
    },
    {
        "title": "Backend API Engineer (Sample)",
        "company": "CoreStack Commerce (Sample Company)",
        "location": "Bengaluru",
        "work_mode": "Hybrid",
        "experience_level": "1-3 Years",
        "role_slug": "backend-developer",
        "description": "Design secure REST APIs with JWT authentication, PostgreSQL indexing, Redis caching, Docker containers, and CI/CD automation.",
        "required_skills": ["Python", "FastAPI", "PostgreSQL", "REST API", "JWT", "Redis", "Docker", "Linux"],
        "salary_range": "INR 8 - 12 LPA (Sample)",
    },
    {
        "title": "Node.js Backend Associate (Sample)",
        "company": "PulsePay Sandbox (Sample Company)",
        "location": "Chennai",
        "work_mode": "On-site",
        "experience_level": "Entry Level",
        "role_slug": "backend-developer",
        "description": "Implement REST endpoints, schema validation, authentication flows, and unit tests using Node.js, Express.js, SQL, and Git.",
        "required_skills": ["Node.js", "Express.js", "JavaScript", "SQL", "JWT", "REST API", "Git"],
        "salary_range": "INR 5 - 8 LPA (Sample)",
    },
    {
        "title": "Junior Data Analyst (Sample)",
        "company": "MetricPulse Insights (Sample Company)",
        "location": "Pune",
        "work_mode": "Hybrid",
        "experience_level": "Entry Level",
        "role_slug": "data-analyst",
        "description": "Analyze customer and sales datasets using SQL, Python Pandas, Excel, and Power BI to publish weekly KPI dashboards and insight briefs.",
        "required_skills": ["SQL", "Python", "Pandas", "Excel", "Data Analysis", "Power BI", "Statistics"],
        "salary_range": "INR 4.5 - 7 LPA (Sample)",
    },
    {
        "title": "Business Intelligence & Data Analyst (Sample)",
        "company": "ClarityRetail Data (Sample Company)",
        "location": "Gurugram",
        "work_mode": "Hybrid",
        "experience_level": "1-3 Years",
        "role_slug": "data-analyst",
        "description": "Build automated ETL pipelines, statistical A/B reports, and interactive Tableau/Power BI executive dashboards backed by PostgreSQL.",
        "required_skills": ["SQL", "PostgreSQL", "Python", "Data Visualization", "Tableau", "Power BI", "Statistics", "ETL"],
        "salary_range": "INR 7 - 11 LPA (Sample)",
    },
    {
        "title": "Junior Machine Learning Engineer (Sample)",
        "company": "SynthMind AI Labs (Sample Company)",
        "location": "Bengaluru",
        "work_mode": "Hybrid",
        "experience_level": "Entry Level",
        "role_slug": "machine-learning-engineer",
        "description": "Train and evaluate supervised ML and NLP pipelines using Python, Scikit-learn, Pandas, NumPy, and serve predictions behind FastAPI.",
        "required_skills": ["Python", "Machine Learning", "Scikit-learn", "NLP", "Pandas", "NumPy", "FastAPI", "Git"],
        "salary_range": "INR 7 - 12 LPA (Sample)",
    },
    {
        "title": "Applied NLP / Deep Learning Intern (Sample)",
        "company": "VectorVerse Research (Sample Company)",
        "location": "Remote",
        "work_mode": "Remote",
        "experience_level": "Fresher / Intern",
        "role_slug": "machine-learning-engineer",
        "description": "Experiment with semantic embeddings, Sentence Transformers, PyTorch, and text classification metrics to enhance document intelligence tools.",
        "required_skills": ["Python", "NLP", "Deep Learning", "PyTorch", "Sentence Transformers", "Machine Learning", "Statistics"],
        "salary_range": "INR 30k - 45k / month (Sample)",
    },
    {
        "title": "SOC / Cybersecurity Analyst L1 (Sample)",
        "company": "ShieldNet Defense Demo (Sample Company)",
        "location": "Hyderabad",
        "work_mode": "On-site",
        "experience_level": "Entry Level",
        "role_slug": "cybersecurity-analyst",
        "description": "Monitor SIEM alerts, investigate suspicious network traffic on Linux hosts, document incident response tickets, and assess OWASP risks.",
        "required_skills": ["Network Security", "SIEM", "Linux", "Incident Response", "OWASP", "Bash", "Risk Assessment"],
        "salary_range": "INR 4.5 - 7.5 LPA (Sample)",
    },
    {
        "title": "Application Security Associate (Sample)",
        "company": "AegisTrust Cyber (Sample Company)",
        "location": "Remote",
        "work_mode": "Remote",
        "experience_level": "1-3 Years",
        "role_slug": "cybersecurity-analyst",
        "description": "Conduct authorized web app vulnerability reviews, OWASP Top 10 checks, cryptography audits, and Python-based security automation.",
        "required_skills": ["OWASP", "Penetration Testing", "Cryptography", "Network Security", "Python", "Linux", "Wireshark"],
        "salary_range": "INR 8 - 13 LPA (Sample)",
    },
]


def seed_database(db: Database) -> None:
    now = utcnow()
    # Seed job roles idempotently
    for role in JOB_ROLES:
        db.job_roles.update_one(
            {"slug": role["slug"]},
            {
                "$set": {
                    "title": role["title"],
                    "description": role["description"],
                    "required_skills": role["required_skills"],
                    "optional_skills": role["optional_skills"],
                    "keywords": role["keywords"],
                    "updated_at": now,
                },
                "$setOnInsert": {"created_at": now},
            },
            upsert=True,
        )

    # Seed sample job listings only if collection is empty
    if db.job_listings.count_documents({}) == 0:
        docs = []
        for job in SAMPLE_JOB_LISTINGS:
            docs.append(
                {
                    **job,
                    "is_sample": True,
                    "apply_note": "Sample dataset listing for academic demonstration. No live external application link.",
                    "created_at": now,
                    "updated_at": now,
                }
            )
        db.job_listings.insert_many(docs)
        logger.info("Seeded %d sample job listings", len(docs))

    # Optional demo admin account
    settings = get_settings()
    if settings.SEED_DEMO_ADMIN:
        admin_email = settings.DEMO_ADMIN_EMAIL.lower().strip()
        if not db.users.find_one({"email": admin_email}):
            db.users.insert_one(
                {
                    "name": settings.DEMO_ADMIN_NAME,
                    "email": admin_email,
                    "password_hash": hash_password(settings.DEMO_ADMIN_PASSWORD),
                    "role": "admin",
                    "target_role": "full-stack-developer",
                    "headline": "Platform Administrator (Demo Account)",
                    "location": "SmartCV Local",
                    "created_at": now,
                    "updated_at": now,
                }
            )
            logger.info("Seeded demo admin account: %s", admin_email)

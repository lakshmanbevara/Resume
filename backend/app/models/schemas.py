from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    target_role: Optional[str] = "full-stack-developer"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    target_role: Optional[str] = None
    headline: Optional[str] = Field(None, max_length=200)
    location: Optional[str] = Field(None, max_length=120)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10, max_length=200)
    new_password: str = Field(..., min_length=6, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class AnalyzeRequest(BaseModel):
    resume_id: str
    target_role: str = "full-stack-developer"


class JobMatchRequest(BaseModel):
    resume_id: str
    target_role: str = "full-stack-developer"


class JobRecommendRequest(BaseModel):
    resume_id: str
    target_role: Optional[str] = None
    location: Optional[str] = None
    experience_level: Optional[str] = None
    search: Optional[str] = None
    limit: int = Field(default=20, ge=1, le=50)


class RoadmapRequest(BaseModel):
    resume_id: Optional[str] = None
    target_role: str = "full-stack-developer"
    missing_skills: Optional[List[str]] = None


class JobListingCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=120)
    company: str = Field(..., min_length=2, max_length=120)
    location: str = Field(..., min_length=2, max_length=120)
    work_mode: str = Field(default="Hybrid", max_length=40)
    experience_level: str = Field(default="Entry Level", max_length=60)
    role_slug: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=10, max_length=2000)
    required_skills: List[str] = Field(..., min_length=1)
    salary_range: Optional[str] = Field(default="Not disclosed", max_length=80)
    apply_note: Optional[str] = Field(
        default="Sample dataset listing for academic demonstration. No live external application link.",
        max_length=300,
    )


class JobListingUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=120)
    company: Optional[str] = Field(None, min_length=2, max_length=120)
    location: Optional[str] = Field(None, min_length=2, max_length=120)
    work_mode: Optional[str] = Field(None, max_length=40)
    experience_level: Optional[str] = Field(None, max_length=60)
    role_slug: Optional[str] = Field(None, min_length=2, max_length=80)
    description: Optional[str] = Field(None, min_length=10, max_length=2000)
    required_skills: Optional[List[str]] = None
    salary_range: Optional[str] = Field(None, max_length=80)
    apply_note: Optional[str] = Field(None, max_length=300)

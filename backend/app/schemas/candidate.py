import uuid
from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field

CandidateStatus = Literal["New", "Shortlisted", "Interview", "Rejected"]


class CandidateFit(BaseModel):
    score: float
    recommendation: str
    job_title: str
    matched: List[str]
    missing: List[str]
    scored_at: datetime


class CandidateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: uuid.UUID
    name: str
    email: Optional[str] = None
    location: Optional[str] = None
    total_experience_years: int = 0
    resume_text: Optional[str] = None
    # Stored as skills_json; the Candidate.skills relationship holds Skill rows, not names.
    skills: List[str] = Field(default_factory=list, validation_alias="skills_json")
    role: Optional[str] = None
    summary: Optional[str] = None
    source: Optional[str] = None
    status: str = "New"
    interview_stage: str = "Screening"
    recruiter_notes: Optional[str] = None
    is_saved: bool = True
    fit: Optional[CandidateFit] = Field(default=None, validation_alias="fit_json")
    created_at: datetime
    updated_at: datetime


class CandidateUpdate(BaseModel):
    """Recruiter edits. Only fields that are sent are changed."""

    status: Optional[CandidateStatus] = None
    interview_stage: Optional[str] = Field(default=None, max_length=80)
    recruiter_notes: Optional[str] = Field(default=None, max_length=10_000)
    is_saved: Optional[bool] = None


class CandidateScoreRequest(BaseModel):
    job_title: str = Field(default="Untitled role", max_length=200)
    job_description: str = Field(min_length=1, max_length=20_000)
    required_skills: List[str] = Field(default_factory=list, max_length=50)
    preferred_skills: List[str] = Field(default_factory=list, max_length=50)
    minimum_years: int = Field(default=0, ge=0, le=50)
    education: Optional[str] = Field(default=None, max_length=200)

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

class ScreeningCreate(BaseModel):
    candidate_id: str
    job_id: str

class ScreeningRead(BaseModel):
    id: str
    candidate_id: str
    job_id: str
    skill_score: float
    semantic_score: float
    experience_score: float
    education_score: float
    project_score: float
    certification_score: float
    overall_score: float
    recommendation: Optional[str]
    missing_skills: List[str]
    matched_skills: List[str]
    details: Optional[dict]
    created_at: datetime

    class Config:
        orm_mode = True

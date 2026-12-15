import uuid
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict

class ScreeningCreate(BaseModel):
    candidate_id: uuid.UUID
    job_id: uuid.UUID

class ScreeningRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    candidate_id: uuid.UUID
    job_id: uuid.UUID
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

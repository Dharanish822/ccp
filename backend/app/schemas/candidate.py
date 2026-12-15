import uuid
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

class CandidateBase(BaseModel):
    name: str
    email: Optional[str] = None
    location: Optional[str] = None
    total_experience_years: int = 0
    resume_text: Optional[str] = None
    skills: List[str] = []

class CandidateCreate(CandidateBase):
    pass

class CandidateRead(CandidateBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

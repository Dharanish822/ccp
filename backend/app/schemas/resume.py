import uuid
from datetime import datetime
from enum import Enum
from typing import Any, List, Optional
from pydantic import BaseModel

class ResumeStatus(str, Enum):
    uploaded = "uploaded"
    processing = "processing"
    parsed = "parsed"
    analyzed = "analyzed"
    completed = "completed"
    failed = "failed"

class ResumeRead(BaseModel):
    id: uuid.UUID
    filename: str
    status: ResumeStatus
    parsed_data: Optional[Any]
    uploaded_at: datetime
    processed_at: Optional[datetime]

    class Config:
        orm_mode = True

class ResumeUploadResponse(BaseModel):
    resume_id: str
    message: str

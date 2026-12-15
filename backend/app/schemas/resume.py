import uuid
from datetime import datetime
from enum import Enum
from typing import Any, List, Optional
from pydantic import BaseModel, ConfigDict

class ResumeStatus(str, Enum):
    uploaded = "uploaded"
    processing = "processing"
    parsed = "parsed"
    analyzed = "analyzed"
    completed = "completed"
    failed = "failed"

class ResumeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    filename: str
    status: ResumeStatus
    parsed_data: Optional[Any]
    uploaded_at: datetime
    processed_at: Optional[datetime]

class ResumeUploadResponse(BaseModel):
    resume_id: str
    message: str

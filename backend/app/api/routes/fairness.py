from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.services.insights import job_description_bias

router = APIRouter()


class JobDescriptionIn(BaseModel):
    text: str = Field(..., min_length=1, max_length=20_000)


@router.post("/job-description")
def check_job_description(body: JobDescriptionIn):
    """Flag gendered, age-coded and exclusionary wording in a job description. Stateless."""
    return job_description_bias(body.text)

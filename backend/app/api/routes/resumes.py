import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.database import get_db
from app.repositories.resume_repository import create_resume, get_resume
from app.schemas.resume import ResumeRead, ResumeUploadResponse
from app.services.insights import blind_resume, job_description_bias, skill_evidence
from app.services.parser import extract_text_from_path, find_skills, parse_resume_text
from app.services.scoring import score_profile, skill_uplift
from app.services.worker import schedule_resume_processing

router = APIRouter()

SUPPORTED_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "application/msword",
}
SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt", ".doc"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_JOB_DESCRIPTION_CHARS = 20_000


def _check_supported(file: UploadFile) -> str:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS and file.content_type not in SUPPORTED_TYPES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type")
    return suffix if suffix in SUPPORTED_EXTENSIONS else ".txt"


async def _parse_upload(file: UploadFile) -> dict:
    """Write the upload to a temp file (parsers need a path), parse it, and always clean up."""
    suffix = _check_supported(file)
    contents = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="Resume must be 5 MB or smaller")
    temp_dir = Path(__file__).resolve().parents[1] / "uploads" / "tmp"
    temp_dir.mkdir(parents=True, exist_ok=True)
    temp_path = temp_dir / f"{uuid.uuid4().hex}{suffix}"
    temp_path.write_bytes(contents)
    try:
        # PDF/DOCX parsing is CPU-bound: keep it off the event loop so other requests still get served.
        return await run_in_threadpool(lambda: parse_resume_text(extract_text_from_path(str(temp_path))))
    except Exception:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Could not read this resume file")
    finally:
        temp_path.unlink(missing_ok=True)


def _split_skills(value: str | None) -> list[str]:
    return [item.strip() for item in (value or "").split(",") if item.strip()]


@router.post("/upload", response_model=ResumeUploadResponse)
async def upload_resume(file: UploadFile = File(...), db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    if file.content_type not in SUPPORTED_TYPES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type")
    resume = await create_resume(db, current_user.organization_id, file.filename)
    await schedule_resume_processing(resume.id, file, current_user.organization_id)
    return {"resume_id": str(resume.id), "message": "Resume uploaded and queued for analysis"}

@router.post("/parse")
async def parse_resume(file: UploadFile = File(...)):
    parsed = await _parse_upload(file)
    return {
        "name": parsed["name"],
        "email": parsed["email"],
        "location": parsed["location"],
        "experience_years": parsed["experience_years"],
        "skills": parsed["skills"],
        "text": parsed["text"],
    }

@router.post("/match")
async def match_resume(
    file: UploadFile = File(...),
    job_description: str = Form(...),
    required_skills: str | None = Form(None),
    preferred_skills: str | None = Form(None),
    minimum_years: int = Form(0, ge=0, le=50),
    education: str | None = Form(None),
):
    """Job Match Studio: explainable fit score, evidence, skill uplift, blind review and JD bias check.

    Stateless: nothing is stored. If required_skills is blank, skills are pulled from the job description.
    """
    if len(job_description) > MAX_JOB_DESCRIPTION_CHARS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Job description is too long")
    parsed = await _parse_upload(file)
    return await run_in_threadpool(
        _build_match, parsed, job_description, required_skills, preferred_skills, minimum_years, education
    )


def _build_match(
    parsed: dict,
    job_description: str,
    required_skills: str | None,
    preferred_skills: str | None,
    minimum_years: int,
    education: str | None,
) -> dict:
    required = _split_skills(required_skills) or find_skills(job_description)
    preferred = _split_skills(preferred_skills)
    inputs = dict(
        resume_text=parsed["text"],
        candidate_years=parsed["experience_years"],
        job_text=job_description,
        minimum_years=minimum_years,
        education_requirements=education,
    )
    result = score_profile(
        candidate_skills=parsed["skills"], required_skills=required, preferred_skills=preferred, **inputs
    )
    blind = blind_resume(parsed["text"], name=parsed["name"], location=parsed["location"])
    return {
        "candidate": {
            "name": parsed["name"],
            "experience_years": parsed["experience_years"],
            "skills": parsed["skills"],
            "text": parsed["text"],
        },
        "job": {"required_skills": required, "preferred_skills": preferred, "skills_inferred": not _split_skills(required_skills)},
        **result,
        "evidence": skill_evidence(parsed["text"], result["matched_skills"]),
        "uplift": skill_uplift(
            candidate_skills=parsed["skills"],
            required_skills=required,
            preferred_skills=preferred,
            missing_skills=result["missing_skills"],
            **inputs,
        ),
        "blind_review": blind,
        "job_description_bias": job_description_bias(job_description),
    }

@router.get("/{resume_id}", response_model=ResumeRead)
async def read_resume(resume_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    resume = await get_resume(db, resume_id, current_user.organization_id)
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    return resume

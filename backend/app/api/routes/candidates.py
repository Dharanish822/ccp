import uuid
from datetime import datetime
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.candidate import Candidate
from app.repositories.candidate_repository import create_candidate, get_candidate, list_candidates, update_candidate
from app.schemas.candidate import CandidateRead, CandidateScoreRequest, CandidateUpdate
from app.services.candidate_profile import describe_candidate, guess_role
from app.services.parser import find_skills
from app.services.scoring import score_profile
from app.services.upload import parse_upload

router = APIRouter()


async def _get_owned(db: AsyncSession, candidate_id: uuid.UUID, user) -> Candidate:
    candidate = await get_candidate(db, candidate_id, user.organization_id)
    if not candidate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Candidate not found")
    return candidate


@router.get("", response_model=List[CandidateRead])
async def read_candidates(db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    return await list_candidates(db, current_user.organization_id)


@router.post("/upload", response_model=CandidateRead, status_code=status.HTTP_201_CREATED)
async def upload_candidate(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Parse a resume and save it as a candidate in the user's organization."""
    parsed = await parse_upload(file)
    name = parsed["name"]
    if not name or name == "Candidate":
        name = Path(file.filename or "").stem[:255] or "Unnamed candidate"
    return await create_candidate(
        db,
        organization_id=current_user.organization_id,
        name=name,
        email=parsed["email"],
        location=parsed["location"],
        resume_text=parsed["text"],
        total_experience_years=parsed["experience_years"],
        skills=parsed["skills"],
        role=guess_role(parsed["text"]),
        summary=describe_candidate(parsed["skills"], parsed["experience_years"]),
        source=(file.filename or "upload")[:255],
    )


@router.get("/{candidate_id}", response_model=CandidateRead)
async def read_candidate(candidate_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    return await _get_owned(db, candidate_id, current_user)


@router.patch("/{candidate_id}", response_model=CandidateRead)
async def edit_candidate(
    candidate_id: uuid.UUID,
    changes: CandidateUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    candidate = await _get_owned(db, candidate_id, current_user)
    return await update_candidate(db, candidate, changes.model_dump(exclude_unset=True, exclude_none=True))


@router.post("/{candidate_id}/score", response_model=CandidateRead)
async def score_candidate(
    candidate_id: uuid.UUID,
    job: CandidateScoreRequest,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Score the candidate's resume against a job with the matching engine and save the result."""
    candidate = await _get_owned(db, candidate_id, current_user)
    if not (candidate.resume_text or "").strip():
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="This candidate has no resume text to score")
    required = [s.strip() for s in job.required_skills if s.strip()] or find_skills(job.job_description)
    result = await run_in_threadpool(
        lambda: score_profile(
            resume_text=candidate.resume_text,
            candidate_skills=candidate.skills_json or [],
            candidate_years=candidate.total_experience_years or 0,
            job_text=job.job_description,
            required_skills=required,
            preferred_skills=[s.strip() for s in job.preferred_skills if s.strip()],
            minimum_years=job.minimum_years,
            education_requirements=job.education,
        )
    )
    fit = {
        "score": result["overall_score"],
        "recommendation": result["recommendation"],
        "job_title": job.job_title.strip() or "Untitled role",
        "matched": result["matched_skills"],
        "missing": result["missing_skills"],
        "scored_at": datetime.utcnow().isoformat(),
    }
    return await update_candidate(db, candidate, {"fit_json": fit})

import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.candidate import Candidate


async def list_candidates(db: AsyncSession, organization_id) -> list[Candidate]:
    result = await db.execute(
        select(Candidate).where(Candidate.organization_id == organization_id).order_by(Candidate.created_at.desc())
    )
    return result.scalars().all()


async def get_candidate(db: AsyncSession, candidate_id: uuid.UUID, organization_id) -> Candidate | None:
    result = await db.execute(
        select(Candidate)
        .where(Candidate.id == candidate_id)
        .where(Candidate.organization_id == organization_id)
    )
    return result.scalars().first()


async def create_candidate(
    db: AsyncSession,
    organization_id,
    name: str,
    email: str | None,
    location: str | None,
    resume_text: str | None,
    total_experience_years: int,
    skills: list[str] | None = None,
    role: str | None = None,
    summary: str | None = None,
    source: str | None = None,
) -> Candidate:
    candidate = Candidate(
        name=name,
        email=email,
        location=location,
        resume_text=resume_text,
        total_experience_years=total_experience_years,
        skills_json=skills or [],
        role=role,
        summary=summary,
        source=source,
        organization_id=organization_id,
    )
    db.add(candidate)
    await db.commit()
    await db.refresh(candidate)
    return candidate


async def update_candidate(db: AsyncSession, candidate: Candidate, changes: dict) -> Candidate:
    for field, value in changes.items():
        setattr(candidate, field, value)
    candidate.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(candidate)
    return candidate

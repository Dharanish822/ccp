from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.candidate import Candidate

async def list_candidates(db: AsyncSession, organization_id: str) -> list[Candidate]:
    result = await db.execute(select(Candidate).where(Candidate.organization_id == organization_id))
    return result.scalars().all()

async def get_candidate(db: AsyncSession, candidate_id: str, organization_id: str) -> Candidate | None:
    result = await db.execute(
        select(Candidate)
        .where(Candidate.id == candidate_id)
        .where(Candidate.organization_id == organization_id)
    )
    return result.scalars().first()

async def create_candidate(db: AsyncSession, organization_id: str, name: str, email: str | None, location: str | None, resume_text: str | None, total_experience_years: int, skills: list[str] | None = None) -> Candidate:
    candidate = Candidate(
        name=name,
        email=email,
        location=location,
        resume_text=resume_text,
        total_experience_years=total_experience_years,
        skills_json=skills or [],
        organization_id=organization_id,
    )
    db.add(candidate)
    await db.commit()
    await db.refresh(candidate)
    return candidate

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.screening import Screening
from app.schemas.screening import ScreeningCreate
from app.services.scoring import score_candidate_job

async def create_screening(db: AsyncSession, organization_id: str, screening_create: ScreeningCreate) -> Screening | None:
    screening = await score_candidate_job(db, screening_create.candidate_id, screening_create.job_id)
    if not screening:
        return None
    db.add(screening)
    await db.commit()
    await db.refresh(screening)
    return screening

async def get_screening(db: AsyncSession, screening_id: str, organization_id: str) -> Screening | None:
    result = await db.execute(select(Screening).where(Screening.id == screening_id))
    return result.scalars().first()

async def ranking_for_job(db: AsyncSession, job_id: str, organization_id: str) -> list[Screening]:
    result = await db.execute(
        select(Screening).where(Screening.job_id == job_id).order_by(Screening.overall_score.desc())
    )
    return result.scalars().all()

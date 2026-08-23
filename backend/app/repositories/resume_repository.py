from datetime import datetime
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.resume import Resume

async def create_resume(db: AsyncSession, organization_id: str, filename: str) -> Resume:
    resume = Resume(organization_id=organization_id, filename=filename, status="uploaded")
    db.add(resume)
    await db.commit()
    await db.refresh(resume)
    return resume

async def get_resume(db: AsyncSession, resume_id: str, organization_id: str) -> Resume | None:
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id).where(Resume.organization_id == organization_id)
    )
    return result.scalars().first()

async def update_resume_status(db: AsyncSession, resume_id: str, status: str, parsed_data: dict | None = None) -> Resume | None:
    resume = await db.get(Resume, resume_id)
    if not resume:
        return None
    resume.status = status
    resume.processed_at = datetime.utcnow()
    if parsed_data is not None:
        resume.parsed_data = parsed_data
    await db.commit()
    await db.refresh(resume)
    return resume

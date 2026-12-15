from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.job import Job
from app.models.screening import Screening
from app.schemas.job import JobCreate

async def create_job(db: AsyncSession, organization_id: str, job_data: JobCreate) -> Job:
    job = Job(
        organization_id=organization_id,
        title=job_data.title,
        department=job_data.department,
        location=job_data.location,
        employment_type=job_data.employment_type,
        description=job_data.description,
        required_skills=job_data.required_skills,
        preferred_skills=job_data.preferred_skills,
        minimum_experience_years=job_data.minimum_experience_years,
        education_requirements=job_data.education_requirements,
        responsibilities=job_data.responsibilities,
        salary_range=job_data.salary_range,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return job

async def list_jobs(db: AsyncSession, organization_id: str) -> list[Job]:
    result = await db.execute(select(Job).where(Job.organization_id == organization_id))
    return result.scalars().all()

async def get_job(db: AsyncSession, job_id: str, organization_id: str) -> Job | None:
    result = await db.execute(select(Job).where(Job.id == job_id).where(Job.organization_id == organization_id))
    return result.scalars().first()

async def update_job(db: AsyncSession, job_id: str, organization_id: str, job_data: JobCreate) -> Job | None:
    job = await get_job(db, job_id, organization_id)
    if not job:
        return None
    for field, value in job_data.model_dump().items():
        setattr(job, field, value)
    await db.commit()
    await db.refresh(job)
    return job

async def delete_job(db: AsyncSession, job_id: str, organization_id: str) -> bool:
    job = await get_job(db, job_id, organization_id)
    if not job:
        return False
    await db.delete(job)
    await db.commit()
    return True

async def get_job_analytics(db: AsyncSession, job_id: str, organization_id: str) -> dict:
    job = await get_job(db, job_id, organization_id)
    if not job:
        return {}
    result = await db.execute(
        select(
            func.count(Screening.id),
            func.avg(Screening.overall_score),
            func.avg(Screening.skill_score),
            func.avg(Screening.semantic_score),
            func.avg(Screening.experience_score),
            func.avg(Screening.education_score),
        ).where(Screening.job_id == job.id)
    )
    screened_count, avg_overall, avg_skill, avg_semantic, avg_experience, avg_education = result.one()
    return {
        "job_id": str(job.id),
        "screened_count": int(screened_count or 0),
        "average_overall_score": float(avg_overall or 0.0),
        "average_skill_score": float(avg_skill or 0.0),
        "average_semantic_score": float(avg_semantic or 0.0),
        "average_experience_score": float(avg_experience or 0.0),
        "average_education_score": float(avg_education or 0.0),
    }

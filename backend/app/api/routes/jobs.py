import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.database import get_db
from app.repositories.job_repository import create_job, get_job, list_jobs, update_job, delete_job, get_job_analytics
from app.schemas.job import JobCreate, JobRead, JobAnalyticsRead

router = APIRouter()

@router.get("", response_model=List[JobRead])
async def read_jobs(db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    return await list_jobs(db, current_user.organization_id)

@router.post("", response_model=JobRead, status_code=status.HTTP_201_CREATED)
async def create_new_job(job_create: JobCreate, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    return await create_job(db, current_user.organization_id, job_create)

@router.get("/{job_id}", response_model=JobRead)
async def read_job(job_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    job = await get_job(db, job_id, current_user.organization_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return job

@router.put("/{job_id}", response_model=JobRead)
async def update_existing_job(job_id: uuid.UUID, job_update: JobCreate, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    job = await update_job(db, job_id, current_user.organization_id, job_update)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return job

@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_job(job_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    deleted = await delete_job(db, job_id, current_user.organization_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

@router.get("/{job_id}/analytics", response_model=JobAnalyticsRead)
async def job_analytics(job_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    analytics = await get_job_analytics(db, job_id, current_user.organization_id)
    if not analytics:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return analytics

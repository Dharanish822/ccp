import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.database import get_db
from app.repositories.screening_repository import create_screening, get_screening, ranking_for_job
from app.schemas.screening import ScreeningCreate, ScreeningRead

router = APIRouter()

@router.post("", response_model=ScreeningRead, status_code=status.HTTP_201_CREATED)
async def create_screening_entry(screening_create: ScreeningCreate, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    screening = await create_screening(db, current_user.organization_id, screening_create)
    if not screening:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unable to create screening")
    return screening

@router.get("/{screening_id}", response_model=ScreeningRead)
async def read_screening(screening_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    screening = await get_screening(db, screening_id, current_user.organization_id)
    if not screening:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Screening not found")
    return screening

@router.get("/jobs/{job_id}/ranking", response_model=List[ScreeningRead])
async def job_ranking(job_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    return await ranking_for_job(db, job_id, current_user.organization_id)

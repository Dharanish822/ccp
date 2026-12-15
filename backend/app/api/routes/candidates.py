import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.database import get_db
from app.repositories.candidate_repository import list_candidates, get_candidate
from app.schemas.candidate import CandidateRead

router = APIRouter()

@router.get("", response_model=List[CandidateRead])
async def read_candidates(db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    return await list_candidates(db, current_user.organization_id)

@router.get("/{candidate_id}", response_model=CandidateRead)
async def read_candidate(candidate_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    candidate = await get_candidate(db, candidate_id, current_user.organization_id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate

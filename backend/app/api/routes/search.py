from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.database import get_db
from app.repositories.search_repository import search_candidates
from app.schemas.candidate import CandidateRead

router = APIRouter()

@router.get("/candidates", response_model=List[CandidateRead])
async def search_candidates_route(
    query: str | None = Query(None, description="Search query for candidate profiles"),
    skills: list[str] | None = Query(None, description="Filter by skills"),
    location: str | None = Query(None, description="Filter by location"),
    min_experience: int | None = Query(None, description="Minimum years of experience"),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return await search_candidates(db, current_user.organization_id, query, skills, location, min_experience)

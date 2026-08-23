from typing import List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.candidate import Candidate
from app.services.search import compute_semantic_scores, filter_candidates

async def search_candidates(
    db: AsyncSession,
    organization_id: str,
    query: str | None = None,
    skills: list[str] | None = None,
    location: str | None = None,
    min_experience: int | None = None,
) -> list[Candidate]:
    result = await db.execute(select(Candidate).where(Candidate.organization_id == organization_id))
    candidates = result.scalars().all()
    filtered = filter_candidates(candidates, skills or [], location, min_experience)
    if query:
        scores = compute_semantic_scores(filtered, query)
        filtered.sort(key=lambda c: scores.get(str(c.id), 0), reverse=True)
    return filtered

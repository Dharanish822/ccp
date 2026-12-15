from fastapi import APIRouter
from app.api.routes import auth, jobs, candidates, resumes, screening, search, fairness

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(jobs.router, prefix="/jobs", tags=["jobs"])
api_router.include_router(candidates.router, prefix="/candidates", tags=["candidates"])
api_router.include_router(resumes.router, prefix="/resumes", tags=["resumes"])
api_router.include_router(screening.router, prefix="/screening", tags=["screening"])
api_router.include_router(search.router, prefix="/search", tags=["search"])
api_router.include_router(fairness.router, prefix="/fairness", tags=["fairness"])

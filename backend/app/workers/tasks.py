import asyncio
from celery import Celery
from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.services.parser import analyze_resume
from app.repositories.resume_repository import update_resume_status

celery_app = Celery(
    "worker",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)
celery_app.conf.task_routes = {"app.workers.tasks.process_resume_task": {"queue": "resume_processing"}}

@celery_app.task(name="app.workers.tasks.process_resume_task")
def process_resume_task(resume_id: str, file_path: str, organization_id: str) -> dict:
    async def _run():
        async with AsyncSessionLocal() as db:
            try:
                return await analyze_resume(db, resume_id, file_path, organization_id)
            except Exception as exc:
                await update_resume_status(db, resume_id, "failed", {"error": str(exc)})
                return {"error": str(exc)}
    return asyncio.run(_run())

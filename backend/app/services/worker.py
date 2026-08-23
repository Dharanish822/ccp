import uuid
from app.services.storage import save_upload
from app.workers.tasks import process_resume_task

async def schedule_resume_processing(resume_id: str, upload_file, organization_id: str) -> None:
    prefix = f"resume_{uuid.uuid4().hex}"
    file_path = await save_upload(upload_file, prefix)
    process_resume_task.delay(resume_id, file_path, organization_id)

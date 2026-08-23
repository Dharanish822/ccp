from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.database import get_db
from app.repositories.resume_repository import create_resume, get_resume
from app.schemas.resume import ResumeRead, ResumeUploadResponse
from app.services.parser import extract_text_from_path
from app.services.worker import schedule_resume_processing

router = APIRouter()

@router.post("/upload", response_model=ResumeUploadResponse)
async def upload_resume(file: UploadFile = File(...), db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    if file.content_type not in ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type")
    resume = await create_resume(db, current_user.organization_id, file.filename)
    await schedule_resume_processing(resume.id, file, current_user.organization_id)
    return {"resume_id": str(resume.id), "message": "Resume uploaded and queued for analysis"}

@router.get("/{resume_id}", response_model=ResumeRead)
async def read_resume(resume_id: str, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    resume = await get_resume(db, resume_id, current_user.organization_id)
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    return resume

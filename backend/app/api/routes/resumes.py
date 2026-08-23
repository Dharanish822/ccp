import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.database import get_db
from app.repositories.resume_repository import create_resume, get_resume
from app.schemas.resume import ResumeRead, ResumeUploadResponse
from app.services.parser import extract_text_from_path, parse_resume_text
from app.services.worker import schedule_resume_processing

router = APIRouter()

SUPPORTED_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "application/msword",
}

@router.post("/upload", response_model=ResumeUploadResponse)
async def upload_resume(file: UploadFile = File(...), db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    if file.content_type not in SUPPORTED_TYPES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type")
    resume = await create_resume(db, current_user.organization_id, file.filename)
    await schedule_resume_processing(resume.id, file, current_user.organization_id)
    return {"resume_id": str(resume.id), "message": "Resume uploaded and queued for analysis"}

@router.post("/parse")
async def parse_resume(file: UploadFile = File(...)):
    if file.content_type not in SUPPORTED_TYPES and not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type")

    suffix = Path(file.filename or "resume.txt").suffix or ".txt"
    temp_dir = Path(__file__).resolve().parents[1] / "uploads" / "tmp"
    temp_dir.mkdir(parents=True, exist_ok=True)
    temp_path = temp_dir / f"{uuid.uuid4().hex}{suffix}"
    contents = await file.read()
    temp_path.write_bytes(contents)

    try:
        text = extract_text_from_path(str(temp_path))
        parsed = parse_resume_text(text)
        return {
            "name": parsed["name"],
            "email": parsed["email"],
            "location": parsed["location"],
            "experience_years": parsed["experience_years"],
            "skills": parsed["skills"],
            "text": parsed["text"],
        }
    finally:
        if temp_path.exists():
            temp_path.unlink()

@router.get("/{resume_id}", response_model=ResumeRead)
async def read_resume(resume_id: str, db: AsyncSession = Depends(get_db), current_user=Depends(get_current_user)):
    resume = await get_resume(db, resume_id, current_user.organization_id)
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    return resume

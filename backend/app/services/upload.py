"""Shared handling for uploaded resume files: type and size checks, then parsing."""
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool

from app.services.parser import extract_text_from_path, parse_resume_text

SUPPORTED_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "application/msword",
}
SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt", ".doc"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
TEMP_DIR = Path(__file__).resolve().parents[1] / "uploads" / "tmp"


def check_supported(file: UploadFile) -> str:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS and file.content_type not in SUPPORTED_TYPES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type")
    return suffix if suffix in SUPPORTED_EXTENSIONS else ".txt"


async def parse_upload(file: UploadFile) -> dict:
    """Write the upload to a temp file (parsers need a path), parse it, and always clean up."""
    suffix = check_supported(file)
    contents = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="Resume must be 5 MB or smaller")
    TEMP_DIR.mkdir(parents=True, exist_ok=True)
    temp_path = TEMP_DIR / f"{uuid.uuid4().hex}{suffix}"
    temp_path.write_bytes(contents)
    try:
        # PDF/DOCX parsing is CPU-bound: keep it off the event loop so other requests still get served.
        return await run_in_threadpool(lambda: parse_resume_text(extract_text_from_path(str(temp_path))))
    except Exception:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Could not read this resume file")
    finally:
        temp_path.unlink(missing_ok=True)

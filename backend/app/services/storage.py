import os
from pathlib import Path
from fastapi import UploadFile

UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

async def save_upload(file: UploadFile, prefix: str) -> str:
    filename = f"{prefix}_{file.filename}"
    path = UPLOAD_DIR / filename
    contents = await file.read()
    with open(path, "wb") as f:
        f.write(contents)
    return str(path)

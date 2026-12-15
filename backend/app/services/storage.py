import os
from pathlib import Path
from fastapi import UploadFile

UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

async def save_upload(file: UploadFile, prefix: str) -> str:
    # Never trust the client filename for the path: keep only a sanitized extension.
    suffix = Path(file.filename or "").suffix.lower()
    if not suffix.isascii() or not suffix[1:].isalnum():
        suffix = ""
    path = UPLOAD_DIR / f"{prefix}{suffix}"
    contents = await file.read()
    with open(path, "wb") as f:
        f.write(contents)
    return str(path)

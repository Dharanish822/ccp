from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.api_v1 import api_router
from app.core.config import settings
from app.core.database import ensure_db_migrated
import app.models  # noqa: F401  load every model so relationships between them resolve


@asynccontextmanager
async def lifespan(_: FastAPI):
    # The schema is managed by Alembic migrations; fail fast if they have not been applied.
    await ensure_db_migrated()
    yield


app = FastAPI(
    title="Intelligent Resume Screening",
    description="Enterprise AI resume screening and candidate matching platform.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.API_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")

@app.get("/healthz")
def health_check():
    return {"status": "ok"}

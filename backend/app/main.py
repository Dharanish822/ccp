from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.api_v1 import api_router
from app.core.config import settings
from app.core.database import init_db
import app.models  # noqa: F401  registers every table on Base.metadata


@asynccontextmanager
async def lifespan(_: FastAPI):
    # No migrations exist yet, so create any missing tables on startup.
    await init_db()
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

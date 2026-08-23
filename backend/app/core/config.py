from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = Field(..., validation_alias="DATABASE_URL")
    REDIS_URL: str = Field(..., validation_alias="REDIS_URL")
    JWT_SECRET: str = Field(..., validation_alias="JWT_SECRET")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(60, validation_alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(7, validation_alias="REFRESH_TOKEN_EXPIRE_DAYS")
    MODEL_PROVIDER: str = Field("tfidf", validation_alias="MODEL_PROVIDER")
    EMBEDDING_MODEL: str = Field("default", validation_alias="EMBEDDING_MODEL")
    API_URL: str = Field("http://localhost:8000", validation_alias="API_URL")

    model_config = SettingsConfigDict(
        env_file=str(Path(__file__).resolve().parents[3] / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()

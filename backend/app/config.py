"""Application settings loaded from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    mongo_url: str = "mongodb://127.0.0.1:27017"
    mongo_db: str = "autopulse"
    secret_key: str = "autopulse-dev-secret-change-me"
    access_token_expire_minutes: int = 1440
    ai_provider: str = "fallback"
    gemini_api_key: str = ""
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"
    cors_origins: str = "http://localhost:5173"
    algorithm: str = "HS256"


@lru_cache
def get_settings() -> Settings:
    return Settings()

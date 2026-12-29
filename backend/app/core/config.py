"""Application settings loaded from environment variables (root .env).

Never hardcode API keys, passwords, or secrets in this module.
"""

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    """Typed runtime configuration for ChronoGraph backend."""

    app_name: str = "ChronoGraph"
    app_env: str = "development"
    demo_mode: bool = True
    secret_key: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 720

    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    sqlite_db_path: str = "./backend/data/chronograph.db"

    neo4j_uri: str = "bolt://localhost:7687"
    neo4j_username: str = "neo4j"
    neo4j_password: str = ""
    neo4j_database: str = "neo4j"

    chroma_persist_dir: str = "./backend/data/chroma_db"
    chroma_collection_name: str = "chronograph_documents"

    llm_provider: str = "demo"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"
    embedding_model: str = "all-MiniLM-L6-v2"

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def resolved_sqlite_path(self) -> Path:
        path = Path(self.sqlite_db_path)
        if not path.is_absolute():
            path = (PROJECT_ROOT / path).resolve()
        return path

    @property
    def resolved_chroma_path(self) -> Path:
        path = Path(self.chroma_persist_dir)
        if not path.is_absolute():
            path = (PROJECT_ROOT / path).resolve()
        return path

    @property
    def is_demo_mode(self) -> bool:
        """Stay in Demo Mode whenever explicitly enabled or no API key is set."""
        if self.demo_mode or self.llm_provider.lower() == "demo":
            return True
        if self.llm_provider.lower() == "gemini" and not self.gemini_api_key.strip():
            return True
        return False


@lru_cache
def get_settings() -> Settings:
    return Settings()

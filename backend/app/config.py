"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "CampusBite AI"
    app_env: str = "development"
    database_url: str = "sqlite:///./campusbite.db"
    secret_key: str = "campusbite-dev-secret-key"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    simulation_mode: bool = True

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()

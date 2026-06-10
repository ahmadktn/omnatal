from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    # Server
    PORT: int = 8000
    ENV: str = "development"
    DEBUG: bool = False

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/omnatal"

    # Auth
    JWT_ACCESS_SECRET: str = "dev_secret_access"
    JWT_REFRESH_SECRET: str = "dev_secret_refresh"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Encryption
    # Must be a 32-byte hex string (64 characters)
    ENCRYPTION_KEY: str = os.environ.get("ENCRYPTION_KEY")

    # Cencori AI
    CENCORI_API_KEY: str = os.environ.get("CENCORI_API_KEY")
    CENCORI_MODEL: str = os.environ.get("CENCORI_MODEL")

    # Aethex Voice AI
    AETHEX_API_KEY: str = os.environ.get("AETHEX_API_KEY")
    AETHEX_AGENT_ID: str = os.environ.get("AETHEX_AGENT_ID")

    # Expo
    EXPO_ACCESS_TOKEN: str = ""

    # CORS
    ALLOWED_ORIGINS: List[str] = ["*"]

    class Config:
        env_file = ".env"

settings = Settings()

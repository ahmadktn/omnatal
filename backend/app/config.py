from pydantic_settings import BaseSettings
from typing import List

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
    ENCRYPTION_KEY: str = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff"

    # Cencori AI
    CENCORI_API_KEY: str = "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"
    CENCORI_MODEL: str = "llama-3.3-70b-versatile"

    # Expo
    EXPO_ACCESS_TOKEN: str = ""

    # CORS
    ALLOWED_ORIGINS: List[str] = ["*"]

    class Config:
        env_file = ".env"

settings = Settings()

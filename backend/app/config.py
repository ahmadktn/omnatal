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
    CENCORI_API_KEY: str = ""
    CENCORI_MODEL: str = "gpt-4o"

    # Expo
    EXPO_ACCESS_TOKEN: str = ""

    # CORS
    ALLOWED_ORIGINS: List[str] = ["*"]

    class Config:
        env_file = ".env"

settings = Settings()

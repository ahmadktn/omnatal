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
    CENCORI_API_KEY: str = "csk_e76e9de3e399a8be87d0a2f7a8f834a9b5f7c0c2d5eccb7c"
    CENCORI_MODEL: str = "llama-3.3-70b-versatile"

    # Aethex Voice AI
    AETHEX_API_KEY: str = "ae_live_018c888cc1b21d07c79e72a01ffa1058"
    AETHEX_AGENT_ID: str = "2dd5a357-e499-4abb-80e6-0ed3ee76d9c9"

    # Expo
    EXPO_ACCESS_TOKEN: str = ""

    # CORS
    ALLOWED_ORIGINS: List[str] = ["*"]

    class Config:
        env_file = ".env"

settings = Settings()

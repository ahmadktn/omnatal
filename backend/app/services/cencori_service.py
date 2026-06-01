import httpx
from app.config import settings
from loguru import logger
from typing import List, Dict, Any, Optional

CENCORI_CHAT_URL = "https://cencori.com/api/ai/chat"

class CencoriService:
    def __init__(self):
        self.api_key = settings.CENCORI_API_KEY
        self.model = settings.CENCORI_MODEL

    async def chat(self, messages: List[Dict[str, str]], temperature: float = 0.7) -> Optional[str]:
        """
        Sends a chat request to Cencori API.
        """
        if not self.api_key:
            logger.warning("CENCORI_API_KEY not set. Cencori service disabled.")
            return None

        headers = {
            "CENCORI_API_KEY": self.api_key,
            "Content-Type": "application/json"
        }

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "stream": False
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(CENCORI_CHAT_URL, headers=headers, json=payload, timeout=30.0)
                response.raise_for_status()
                data = response.json()
                return data.get("content")
        except httpx.HTTPStatusError as e:
            logger.error(f"Cencori API error: {e.response.status_code} - {e.response.text}")
        except Exception as e:
            logger.error(f"Unexpected error calling Cencori: {str(e)}")
        
        return None

cencori_service = CencoriService()

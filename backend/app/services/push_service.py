import httpx
from app.config import settings
from loguru import logger
from typing import List, Dict, Any

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"

class PushService:
    async def send_notification(self, to: str, title: str, body: str, data: Dict[str, Any] = None):
        """
        Sends a push notification via Expo Push API.
        """
        if not to or not to.startswith("ExponentPushToken"):
            logger.warning(f"Invalid Expo Push Token: {to}")
            return None

        payload = {
            "to": to,
            "title": title,
            "body": body,
            "data": data or {},
            "sound": "default",
            "priority": "high"
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(EXPO_PUSH_URL, json=payload, timeout=10.0)
                response.raise_for_status()
                return response.json()
        except Exception as e:
            logger.error(f"Failed to send push notification: {str(e)}")
            return None

    async def send_red_alert(self, chw_push_tokens: List[str], patient_name: str, patient_id: str):
        for token in chw_push_tokens:
            await self.send_notification(
                to=token,
                title="🔴 RED ALERT: Immediate Attention Needed",
                body=f"Patient {patient_name} has triggered a high-risk alert. Please review their profile immediately.",
                data={"patientId": str(patient_id), "type": "red_alert"}
            )

push_service = PushService()

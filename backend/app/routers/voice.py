import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Dict, Any

import asyncio
import uuid
import datetime
import json
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.dependencies import get_current_user
from app.database import get_db
from app.models.user_patient import User
from app.models.events import Checkin
from app.services.cencori_service import cencori_service

router = APIRouter()

AETHEX_BASE_URL = "https://api.aethexai.com/api/v1"

class OfferRequest(BaseModel):
    session_id: str
    sdp: str
    type: str

class FinalizeRequest(BaseModel):
    patient_id: str
    local_id: str

@router.post("/connect")
async def connect_voice(current_user: User = Depends(get_current_user)):
    """
    Proxies the WebRTC connection request to Aethex, returning a session_id and ice_config.
    """
    if not settings.AETHEX_API_KEY or not settings.AETHEX_AGENT_ID:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Aethex API credentials not configured on the server."
        )

    headers = {
        "X-API-Key": settings.AETHEX_API_KEY,
        "Content-Type": "application/json"
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{AETHEX_BASE_URL}/conversation/connect",
            headers=headers,
            json={"agent_id": settings.AETHEX_AGENT_ID}
        )
        
        if response.status_code not in (200, 201):
            raise HTTPException(
                status_code=response.status_code,
                detail=f"Failed to connect to Aethex: {response.text}"
            )
            
        return response.json()

@router.post("/offer")
async def send_offer(offer: OfferRequest, current_user: User = Depends(get_current_user)):
    """
    Proxies the SDP offer from the mobile client to Aethex.
    """
    headers = {
        "X-API-Key": settings.AETHEX_API_KEY,
        "Content-Type": "application/json"
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{AETHEX_BASE_URL}/conversation/{offer.session_id}/offer",
            headers=headers,
            json={
                "sdp": offer.sdp,
                "type": offer.type
            }
        )
        
        if response.status_code not in (200, 201):
            raise HTTPException(
                status_code=response.status_code,
                detail=f"Failed to send offer to Aethex: {response.text}"
            )
            
        return response.json()

@router.post("/{session_id}/finalize")
async def finalize_voice_checkin(
    session_id: str,
    req: FinalizeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Polls the transcript, parses it via Cencori LLM, and creates a Checkin event.
    """
    headers = {
        "X-API-Key": settings.AETHEX_API_KEY,
    }
    transcript = None
    
    async with httpx.AsyncClient() as client:
        # Poll up to 10 times, wait 2s each
        for _ in range(10):
            res = await client.get(f"{AETHEX_BASE_URL}/conversations/{session_id}/transcript", headers=headers)
            if res.status_code == 200:
                data = res.json()
                if data.get("status") in ["completed", "ready"] or data.get("transcript"):
                    transcript = data.get("transcript")
                    break
            await asyncio.sleep(2.0)
            
    if not transcript:
        raise HTTPException(status_code=400, detail="Transcript not ready or failed to retrieve.")

    # Call LLM to parse transcript
    prompt = f"""
You are an AI tasked with parsing a patient check-in transcript into a structured JSON format.
Determine if the patient reported the following symptoms (true/false):
- headache
- vision_blur
- swelling
- bleeding
- abdominal_pain
- reduced_fetal_movement
- fever
- difficulty_breathing
- fatigue

Transcript:
"{transcript}"

Output only a valid JSON block enclosed in triple backticks exactly like this:
```json
{
  "symptoms": {
    "headache": false,
    "vision_blur": false,
    "swelling": false,
    "bleeding": false,
    "abdominal_pain": false,
    "reduced_fetal_movement": false,
    "fever": false,
    "difficulty_breathing": false,
    "fatigue": false
  }
}
```

"""
    llm_response = await cencori_service.chat([{"role": "user", "content": prompt}])
    
    symptoms = {}
    if llm_response:
        try:
            # Extract json from markdown block if any
            if "```json" in llm_response:
                json_str = llm_response.split("```json")[1].split("```")[0].strip()
            else:
                json_str = llm_response.strip()
            parsed = json.loads(json_str)
            symptoms = parsed.get("symptoms", {})
        except Exception:
            pass

    # Save Checkin
    new_checkin = Checkin(
        local_id=uuid.UUID(req.local_id),
        patient_id=uuid.UUID(req.patient_id),
        source="voice",
        symptoms=symptoms,
        raw_transcript=transcript,
        created_at=datetime.datetime.now(datetime.timezone.utc),
        synced_at=datetime.datetime.now(datetime.timezone.utc)
    )
    db.add(new_checkin)
    await db.commit()
    await db.refresh(new_checkin)
    
    return {"status": "success", "checkin_id": str(new_checkin.id), "symptoms": symptoms}


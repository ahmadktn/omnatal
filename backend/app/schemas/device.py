from pydantic import BaseModel
from typing import Optional
from uuid import UUID

class DeviceTokenCreate(BaseModel):
    token: str
    platform: Optional[str] = None # 'ios' | 'android' | 'expo'

class DeviceTokenResponse(BaseModel):
    id: UUID
    token: str
    platform: Optional[str]
    user_id: UUID

    class Config:
        from_attributes = True

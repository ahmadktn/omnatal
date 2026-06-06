from pydantic import BaseModel, Field, EmailStr
from typing import Optional, Literal
from uuid import UUID

class RegisterRequest(BaseModel):
    phone: str = Field(..., description="User's phone number")
    password: str = Field(..., min_length=8, max_length=72, description="Password (8-72 characters)")
    role: Literal["patient", "chw"]
    full_name: str
    # Optional fields for profiles
    age: Optional[int] = None
    gestational_week: Optional[int] = 1
    gravida: Optional[int] = 0
    parity: Optional[int] = 0
    employee_id: Optional[str] = None
    facility_name: Optional[str] = None

class LoginRequest(BaseModel):
    phone: str
    password: str = Field(..., max_length=72, description="Password (max 72 characters)")

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: str
    user_id: UUID

class RefreshRequest(BaseModel):
    refresh_token: str

class LogoutRequest(BaseModel):
    refresh_token: str

class UserResponse(BaseModel):
    id: UUID
    phone: str
    role: str
    is_verified: bool
    # Patient profile fields
    full_name: Optional[str] = None
    age: Optional[int] = None
    gestational_week: Optional[int] = None
    gravida: Optional[int] = None
    parity: Optional[int] = None
    # CHW profile fields
    employee_id: Optional[str] = None
    facility_name: Optional[str] = None
    coverage_area: Optional[str] = None

    class Config:
        from_attributes = True

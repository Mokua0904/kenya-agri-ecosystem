from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from uuid import UUID
from datetime import datetime
from ..db.models import UserRole

class UserBase(BaseModel):
    full_name: str
    phone_number: str
    email: Optional[EmailStr] = None
    role: UserRole = UserRole.BUYER
    country: Optional[str] = "Kenya"
    tax_id: Optional[str] = None

class UserCreate(UserBase):
    password: str
    business_name: Optional[str] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    is_verified: Optional[bool] = None
    
    # MkulimaTrade Profile Updates
    country: Optional[str] = None
    tax_id: Optional[str] = None
    farm_size: Optional[str] = None
    crop_type: Optional[str] = None
    business_name: Optional[str] = None
    business_type: Optional[str] = None
    preferred_language: Optional[str] = None

class User(UserBase):
    user_id: int
    user_uuid: UUID
    is_verified: bool
    created_at: datetime
    
    # Add the rest of the profile fields to the response model
    farm_size: Optional[str] = None
    crop_type: Optional[str] = None
    business_name: Optional[str] = None
    business_type: Optional[str] = None
    preferred_language: Optional[str] = None

    class Config:
        from_attributes = True

# Auth Schemas
class SendOTPRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)

class VerifyOTPRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)
    otp: str = Field(..., min_length=6, max_length=6)
    full_name: Optional[str] = None 
    password: Optional[str] = None
    role: Optional[UserRole] = UserRole.BUYER # Allow selecting role on signup
    country: Optional[str] = "Kenya"
    business_name: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    is_new_user: bool
    user_id: Optional[int] = None
    role: Optional[str] = None
    full_name: Optional[str] = None
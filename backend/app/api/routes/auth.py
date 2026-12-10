from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from ...db.database import get_db
from ...db import models
from ...schemas import user as user_schemas
from ...core import security

router = APIRouter()

@router.post("/send-otp")
async def send_otp(request: user_schemas.SendOTPRequest):
    print(f"DEBUG: Sending OTP 123456 to {request.phone}")
    return {"message": "OTP sent successfully"}

@router.post("/verify-otp", response_model=user_schemas.Token)
async def verify_otp(request: user_schemas.VerifyOTPRequest, db: AsyncSession = Depends(get_db)):
    # Mock OTP validation
    if request.otp != "123456":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OTP")
    
    # ASYNC UPGRADE: Modern SQLAlchemy 2.0 syntax
    result = await db.execute(select(models.User).filter(models.User.phone_number == request.phone))
    user = result.scalars().first()
    
    is_new_user = False
    
    if not user:
        # Fallback to "New Farmer" if no name is provided
        safe_name = request.full_name if request.full_name else "New Farmer"
        
        # Use the role sent by the frontend, default to BUYER if none
        assigned_role = request.role if request.role else models.UserRole.BUYER
        
        user = models.User(
            phone_number=request.phone, 
            full_name=safe_name,
            password_hash="otp_user_no_password", 
            role=assigned_role
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        is_new_user = True

    access_token = security.create_access_token(subject=user.phone_number)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "is_new_user": is_new_user,
        "user_id": user.user_id,
        "role": user.role,
        "full_name": user.full_name
    }
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi.security import OAuth2PasswordRequestForm
from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_access_token, get_password_hash, verify_password
from app.api.deps import get_current_user
from app.repositories.user_repository import OrganizationExistsError, create_user, get_user_by_email
from app.schemas.auth import Me, Token, UserCreate, UserRead

router = APIRouter()

@router.post("/register", response_model=UserRead)
async def register(user_create: UserCreate, db: AsyncSession = Depends(get_db)):
    existing = await get_user_by_email(db, user_create.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    try:
        user = await create_user(db, user_create, get_password_hash(user_create.password))
    except OrganizationExistsError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="That organization name is taken. Choose another name, or ask its admin to add you.",
        )
    return user

@router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    user = await get_user_by_email(db, form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account is disabled")
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(subject=user.email, expires_delta=access_token_expires)
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=Me)
async def me(current_user=Depends(get_current_user)):
    """The signed-in user. The frontend calls this to check a stored token is still valid."""
    return Me(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        is_active=current_user.is_active,
        created_at=current_user.created_at,
        organization_name=current_user.organization.name,
        role=current_user.role.name,
    )

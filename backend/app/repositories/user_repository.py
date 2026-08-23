from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.models.organization import Organization
from app.models.role import Role
from app.schemas.auth import UserCreate

async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == email))
    return result.scalars().first()

async def create_user(db: AsyncSession, user_create: UserCreate, hashed_password: str) -> User:
    org_name = user_create.organization_name or "Default Organization"
    result = await db.execute(select(Organization).where(Organization.name == org_name))
    organization = result.scalars().first()
    if not organization:
        organization = Organization(name=org_name)
        db.add(organization)
        await db.flush()

    role_result = await db.execute(select(Role).where(Role.name == "Recruiter"))
    role = role_result.scalars().first()
    if not role:
        role = Role(name="Recruiter", description="Default recruiter role")
        db.add(role)
        await db.flush()

    user = User(
        email=user_create.email,
        full_name=user_create.full_name,
        hashed_password=hashed_password,
        organization_id=organization.id,
        role_id=role.id,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user

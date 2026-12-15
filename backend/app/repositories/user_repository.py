from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.models.user import User
from app.models.organization import Organization
from app.models.role import Role
from app.schemas.auth import UserCreate

class OrganizationExistsError(Exception):
    pass

async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(
        select(User)
        .where(User.email == email.lower())
        .options(selectinload(User.organization), selectinload(User.role))
    )
    return result.scalars().first()

async def create_user(db: AsyncSession, user_create: UserCreate, hashed_password: str) -> User:
    # Every sign-up gets its own organization. Joining an existing one by typing its name
    # would hand a stranger that organization's candidates and jobs; that needs an invite flow.
    org_name = (user_create.organization_name or "").strip() or f"{user_create.email.lower()}'s workspace"
    result = await db.execute(select(Organization).where(Organization.name == org_name))
    if result.scalars().first():
        raise OrganizationExistsError(org_name)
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
        email=user_create.email.lower(),
        full_name=user_create.full_name,
        hashed_password=hashed_password,
        organization_id=organization.id,
        role_id=role.id,
    )
    db.add(user)
    await db.commit()
    return await get_user_by_email(db, user.email)

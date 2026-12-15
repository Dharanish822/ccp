from pathlib import Path

from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

engine = create_async_engine(settings.DATABASE_URL, future=True, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

ALEMBIC_INI = Path(__file__).resolve().parents[2] / "alembic.ini"


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session


class DatabaseNotMigratedError(RuntimeError):
    pass


async def ensure_db_migrated() -> None:
    """Refuse to start against a database that is missing migrations.

    The schema is owned by Alembic (backend/migrations). Starting on an old schema would fail later
    with confusing errors on whichever request first touches a missing table or column.
    """
    script = ScriptDirectory.from_config(Config(str(ALEMBIC_INI)))
    expected = set(script.get_heads())
    async with engine.connect() as conn:
        current = set(await conn.run_sync(lambda sync_conn: MigrationContext.configure(sync_conn).get_current_heads()))
    if current != expected:
        found = ", ".join(sorted(current)) or "none"
        raise DatabaseNotMigratedError(
            f"Database schema is not up to date (at revision: {found}; expected: {', '.join(sorted(expected))}). "
            "Run `alembic upgrade head` in the backend directory, then start the API again."
        )

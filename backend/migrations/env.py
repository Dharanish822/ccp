"""Alembic environment: uses the app's DATABASE_URL and model metadata, so there is one source of truth."""
import asyncio
from logging.config import fileConfig

import sqlalchemy as sa
from alembic import context
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import settings
from app.models import Base  # importing app.models registers every table on Base.metadata

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def compare_type(context, inspected_column, metadata_column, inspected_type, metadata_type):
    # SQLite has no UUID type: it stores UUIDs as CHAR(32) and reflects them back as NUMERIC,
    # so a type comparison would always report a false change. Other databases compare normally.
    if context.dialect.name == "sqlite" and isinstance(metadata_type, sa.Uuid):
        return False
    return None  # use Alembic's default comparison


def _configure(**kwargs) -> None:
    url = settings.DATABASE_URL
    context.configure(
        target_metadata=target_metadata,
        compare_type=compare_type,
        # SQLite cannot ALTER most column properties; batch mode rebuilds the table instead.
        render_as_batch=url.startswith("sqlite"),
        **kwargs,
    )


def run_migrations_offline() -> None:
    """Emit SQL to stdout instead of running it (alembic upgrade head --sql)."""
    _configure(url=settings.DATABASE_URL, literal_binds=True, dialect_opts={"paramstyle": "named"})
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    _configure(connection=connection)
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    engine = create_async_engine(settings.DATABASE_URL)
    async with engine.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_async_migrations())

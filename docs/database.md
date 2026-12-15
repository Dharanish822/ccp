# Database Schema

The backend uses PostgreSQL and a normalized schema for organizations, users, candidates, jobs, resumes, screenings, and audit logs.

Key entities:
- `organizations`
- `users`
- `roles`
- `candidates`
- `jobs`
- `resumes`
- `screenings`
- `skills`
- `audit_logs`

All public identifiers use UUIDs. Indexes are applied to frequently queried fields such as user email, candidate email, and job IDs.

## Migrations

The schema is managed with [Alembic](https://alembic.sqlalchemy.org/) in `backend/migrations`.
Alembic reads the database URL from the app settings (`DATABASE_URL`) and the table definitions
from the SQLAlchemy models in `backend/app/models`. Run every command from the `backend` directory.

| Task | Command |
|---|---|
| Apply all migrations | `alembic upgrade head` |
| Show the current revision | `alembic current` |
| Check the models and migrations match | `alembic check` |
| Undo the last migration | `alembic downgrade -1` |
| Print the SQL instead of running it | `alembic upgrade head --sql` |

The API checks the revision on startup and refuses to start on an out-of-date database.
Docker Compose runs `alembic upgrade head` before starting the API.

### Changing the schema

1. Edit the models in `backend/app/models`.
2. Generate a migration: `alembic revision --autogenerate -m "describe the change"`.
3. Read the generated file in `backend/migrations/versions` and fix anything autogenerate missed,
   such as renames (it sees a drop plus an add) or data that existing rows need.
4. New `NOT NULL` columns on tables that already have rows need a `server_default`, or a step that
   fills existing rows before the constraint is added.
5. Apply it with `alembic upgrade head`, run `alembic check`, and commit the migration with the model change.

Migrations work on both PostgreSQL and SQLite. On SQLite, Alembic rebuilds tables for changes that
SQLite's `ALTER TABLE` does not support ("batch mode", enabled in `migrations/env.py`).

### Databases created before migrations existed

Earlier versions created tables on startup without Alembic. If such a database already matches the
current models, mark it as migrated instead of re-creating the tables:

```bash
alembic stamp head
alembic check   # should report: No new upgrade operations detected
```

If `alembic check` reports differences, the database is older than the initial migration: back up any
data you need, then recreate it (`alembic upgrade head` on an empty database).


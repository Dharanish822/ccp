# Architecture

The platform uses a monorepo architecture with separate frontend and backend services.

- `frontend/` contains the Next.js application, enterprise UI, and AI recruiter workflows.
- `backend/` contains the FastAPI service, SQLAlchemy models, Celery workers, and ML utilities.
- `datasets/` contains schema definitions and synthetic sample data documentation.
- `ml/` contains preprocessing, training, and evaluation pipeline scaffolding.

The backend exposes REST APIs and uses PostgreSQL for relational storage plus Redis for task queueing. Resume upload and parsing are executed asynchronously through Celery workers.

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

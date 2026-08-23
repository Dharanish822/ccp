# API Documentation

The backend offers REST endpoints for authentication, job management, resume upload, candidate search, and screening.

## Authentication
- `POST /api/auth/register`
- `POST /api/auth/login`

## Jobs
- `GET /api/jobs`
- `POST /api/jobs`
- `GET /api/jobs/{id}`
- `PUT /api/jobs/{id}`
- `DELETE /api/jobs/{id}`
- `GET /api/jobs/{id}/analytics`

## Resumes
- `POST /api/resumes/upload`
- `GET /api/resumes/{id}`

## Candidates
- `GET /api/candidates`
- `GET /api/candidates/{id}`

## Screening
- `POST /api/screening`
- `GET /api/screening/{id}`
- `GET /api/jobs/{id}/ranking`

## Search
- `GET /api/search/candidates`

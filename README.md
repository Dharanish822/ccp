# Intelligent Resume Screening

An enterprise-grade AI resume screening platform that automates resume parsing, candidate scoring, semantic search, and explainable hiring recommendations.

## Features

- Recruiter dashboard with jobs, candidates, screening history, analytics, and reports
- Resume upload, parsing, and asynchronous analysis
- AI-powered skill extraction, semantic matching, and candidate ranking
- Explainable scoring with strengths, gaps, and recommendations
- Support for bulk resume screening and candidate search
- Role-based access, audit logging, and secure file handling
- Docker Compose for local development

## Architecture

- Frontend: Next.js, React, TypeScript, Tailwind CSS, Recharts
- Backend: FastAPI, SQLAlchemy, PostgreSQL, Redis, Celery
- ML pipeline: resume extraction, skill normalization, semantic similarity, weighted scoring
- Dataset schemas and demo data in `datasets/`

## Quick Start

1. Copy `.env.example` to `.env`
2. Run `docker compose up --build`
3. Visit `http://localhost:3000`
4. API docs: `http://localhost:8000/docs`

## Project Structure

- `backend/` - FastAPI backend, database models, ML services, worker tasks
- `frontend/` - Next.js enterprise UI and recruiter workflow
- `datasets/` - Schema definitions and synthetic demo data
- `docs/` - Architecture, API, ML pipeline, security, responsible AI
- `ml/` - ML training, preprocessing, evaluation, experiments

## Responsible AI

This system is designed to assist recruiters and not to make final employment decisions. Human review is required for all recommendations.

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.candidate import Candidate
from app.models.job import Job
from app.models.screening import Screening

WEIGHTS = {
    "skill": 0.35,
    "semantic": 0.25,
    "experience": 0.15,
    "education": 0.10,
    "project": 0.10,
    "certification": 0.05,
}

async def score_candidate_job(db: AsyncSession, candidate_id: str, job_id: str) -> Screening | None:
    candidate = await db.get(Candidate, candidate_id)
    job = await db.get(Job, job_id)
    if not candidate or not job:
        return None
    candidate_text = candidate.resume_text or ""
    job_text = job.description or ""
    semantic_score = semantic_similarity(candidate_text, job_text)
    matched_skills, missing_skills, skill_score = compute_skill_score(candidate, job)
    experience_score = compute_experience_score(candidate.total_experience_years, job.minimum_experience_years)
    education_score = 1.0 if job.education_requirements and job.education_requirements.lower() in (candidate.resume_text or "").lower() else 0.8
    project_score = 0.7
    certification_score = 0.6
    overall = (
        skill_score * WEIGHTS["skill"]
        + semantic_score * WEIGHTS["semantic"]
        + experience_score * WEIGHTS["experience"]
        + education_score * WEIGHTS["education"]
        + project_score * WEIGHTS["project"]
        + certification_score * WEIGHTS["certification"]
    )
    recommendation = recommend(overall)
    screening = Screening(
        candidate_id=candidate.id,
        job_id=job.id,
        skill_score=skill_score * 100,
        semantic_score=semantic_score * 100,
        experience_score=experience_score * 100,
        education_score=education_score * 100,
        project_score=project_score * 100,
        certification_score=certification_score * 100,
        overall_score=overall * 100,
        recommendation=recommendation,
        missing_skills=missing_skills,
        matched_skills=matched_skills,
        details={
            "candidate_name": candidate.name,
            "job_title": job.title,
        },
    )
    return screening


def semantic_similarity(a: str, b: str) -> float:
    vectorizer = TfidfVectorizer(stop_words="english", max_features=200)
    documents = [a, b]
    try:
        matrix = vectorizer.fit_transform(documents)
        similarity = cosine_similarity(matrix[0], matrix[1])[0][0]
        return float(similarity)
    except Exception:
        return 0.0


def normalize_list(items: list[str]) -> set[str]:
    return {item.lower().strip() for item in items if item}


def compute_skill_score(candidate: Candidate, job: Job) -> tuple[list[str], list[str], float]:
    candidate_skills = normalize_list(candidate.skills_json or [])
    required_skills = normalize_list(job.required_skills or [])
    preferred_skills = normalize_list(job.preferred_skills or [])
    matched_required = candidate_skills.intersection(required_skills)
    matched_preferred = candidate_skills.intersection(preferred_skills)
    matched_skills = list(matched_required.union(matched_preferred))
    missing_skills = list(required_skills.difference(candidate_skills))
    total_required = len(required_skills) or 1
    score = (len(matched_required) / total_required) * 0.8 + (len(matched_preferred) / (len(preferred_skills) or 1)) * 0.2
    return matched_skills, missing_skills, min(max(score, 0.0), 1.0)


def compute_experience_score(candidate_years: int, minimum_years: int) -> float:
    if minimum_years <= 0:
        return 1.0
    ratio = candidate_years / minimum_years
    return min(max(ratio, 0.0), 1.0)


def recommend(overall_score: float) -> str:
    if overall_score >= 90:
        return "Strongly Recommended"
    if overall_score >= 75:
        return "Recommended"
    if overall_score >= 60:
        return "Potential Match"
    if overall_score >= 45:
        return "Needs Review"
    return "Not Recommended"

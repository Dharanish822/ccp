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
    result = score_profile(
        resume_text=candidate.resume_text or "",
        candidate_skills=candidate.skills_json or [],
        candidate_years=candidate.total_experience_years or 0,
        job_text=job.description or "",
        required_skills=job.required_skills or [],
        preferred_skills=job.preferred_skills or [],
        minimum_years=job.minimum_experience_years or 0,
        education_requirements=job.education_requirements,
    )
    breakdown = result["breakdown"]
    screening = Screening(
        candidate_id=candidate.id,
        job_id=job.id,
        skill_score=breakdown["skill"],
        semantic_score=breakdown["semantic"],
        experience_score=breakdown["experience"],
        education_score=breakdown["education"],
        project_score=breakdown["project"],
        certification_score=breakdown["certification"],
        overall_score=result["overall_score"],
        recommendation=result["recommendation"],
        missing_skills=result["missing_skills"],
        matched_skills=result["matched_skills"],
        details={
            "candidate_name": candidate.name,
            "job_title": job.title,
        },
    )
    return screening


def score_profile(
    *,
    resume_text: str,
    candidate_skills: list[str],
    candidate_years: int,
    job_text: str,
    required_skills: list[str],
    preferred_skills: list[str],
    minimum_years: int,
    education_requirements: str | None = None,
) -> dict:
    """Pure scoring: no database access. All scores returned on a 0-100 scale."""
    semantic_score = semantic_similarity(resume_text, job_text)
    matched_skills, missing_skills, skill_score = skill_overlap(candidate_skills, required_skills, preferred_skills)
    experience_score = compute_experience_score(candidate_years, minimum_years)
    education_score = 1.0 if education_requirements and education_requirements.lower() in resume_text.lower() else 0.8
    components = {
        "skill": skill_score,
        "semantic": semantic_score,
        "experience": experience_score,
        "education": education_score,
        "project": 0.7,
        "certification": 0.6,
    }
    overall = sum(components[key] * WEIGHTS[key] for key in WEIGHTS) * 100
    return {
        "overall_score": round(overall, 1),
        "recommendation": recommend(overall),
        "breakdown": {key: round(value * 100, 1) for key, value in components.items()},
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
    }


def skill_uplift(
    *,
    candidate_skills: list[str],
    required_skills: list[str],
    preferred_skills: list[str],
    missing_skills: list[str],
    **score_kwargs,
) -> list[dict]:
    """Counterfactual explanation: how many points each missing skill would add if the candidate had it."""
    baseline = score_profile(
        candidate_skills=candidate_skills,
        required_skills=required_skills,
        preferred_skills=preferred_skills,
        **score_kwargs,
    )["overall_score"]
    uplifts = []
    for skill in missing_skills:
        boosted = score_profile(
            candidate_skills=[*candidate_skills, skill],
            required_skills=required_skills,
            preferred_skills=preferred_skills,
            **score_kwargs,
        )
        uplifts.append({
            "skill": skill,
            "points": round(boosted["overall_score"] - baseline, 1),
            "new_score": boosted["overall_score"],
            "new_recommendation": boosted["recommendation"],
        })
    return sorted(uplifts, key=lambda item: item["points"], reverse=True)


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
    return skill_overlap(candidate.skills_json or [], job.required_skills or [], job.preferred_skills or [])


def skill_overlap(candidate: list[str], required: list[str], preferred: list[str]) -> tuple[list[str], list[str], float]:
    # Match case-insensitively but report skills as the job spelled them.
    display = {item.lower().strip(): item.strip() for item in [*candidate, *preferred, *required] if item}
    candidate_skills = normalize_list(candidate)
    required_skills = normalize_list(required)
    preferred_skills = normalize_list(preferred)
    matched_required = candidate_skills.intersection(required_skills)
    matched_preferred = candidate_skills.intersection(preferred_skills)
    matched_skills = sorted(display[s] for s in matched_required.union(matched_preferred))
    missing_skills = sorted(display[s] for s in required_skills.difference(candidate_skills))
    # An empty requirement list is fully satisfied, not failed.
    required_ratio = len(matched_required) / len(required_skills) if required_skills else 1.0
    preferred_ratio = len(matched_preferred) / len(preferred_skills) if preferred_skills else 1.0
    score = required_ratio * 0.8 + preferred_ratio * 0.2
    return matched_skills, missing_skills, min(max(score, 0.0), 1.0)


def compute_experience_score(candidate_years: int, minimum_years: int) -> float:
    if minimum_years <= 0:
        return 1.0
    ratio = candidate_years / minimum_years
    return min(max(ratio, 0.0), 1.0)


def recommend(overall_score: float) -> str:
    """overall_score is on a 0-100 scale."""
    if overall_score >= 90:
        return "Strongly Recommended"
    if overall_score >= 75:
        return "Recommended"
    if overall_score >= 60:
        return "Potential Match"
    if overall_score >= 45:
        return "Needs Review"
    return "Not Recommended"

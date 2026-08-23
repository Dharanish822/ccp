from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from typing import List
from app.models.candidate import Candidate

def compute_semantic_scores(candidates: List[Candidate], query: str) -> dict[str, float]:
    documents = [query] + [candidate.resume_text or "" for candidate in candidates]
    vectorizer = TfidfVectorizer(stop_words="english", max_features=200)
    matrix = vectorizer.fit_transform(documents)
    similarities = cosine_similarity(matrix[0:1], matrix[1:]).flatten().tolist()
    return {str(candidate.id): float(similarity) for candidate, similarity in zip(candidates, similarities)}

def filter_candidates(candidates: List[Candidate], skills: List[str], location: str | None, min_experience: int | None) -> List[Candidate]:
    selected = []
    skills_lower = {skill.lower() for skill in skills}
    for candidate in candidates:
        if location and candidate.location and location.lower() not in candidate.location.lower():
            continue
        if min_experience and candidate.total_experience_years < min_experience:
            continue
        if skills and skills_lower:
            candidate_skills = {str(skill).lower() for skill in (candidate.skills_json or [])}
            if not skills_lower.issubset(candidate_skills):
                continue
        selected.append(candidate)
    return selected

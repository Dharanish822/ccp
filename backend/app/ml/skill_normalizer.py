from typing import Iterable

NORMALIZATION_MAP = {
    "react.js": "React",
    "reactjs": "React",
    "react js": "React",
    "python 3": "Python",
    "python programming": "Python",
    "tensorflow": "TensorFlow",
    "pytorch": "PyTorch",
    "postgres": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "aws": "AWS",
    "google cloud": "GCP",
    "gcp": "GCP",
    "javascript": "JavaScript",
    "typescript": "TypeScript",
    "fastapi": "FastAPI",
    "mongodb": "MongoDB",
    "numpy": "NumPy",
    "graphql": "GraphQL",
    "nlp": "NLP",
    "sql": "SQL",
    "scikit-learn": "Scikit-learn",
    "sparknlp": "SparkNLP",
}

def normalize_skill(skill: str) -> str:
    text = skill.strip().lower()
    return NORMALIZATION_MAP.get(text, skill.title())

def normalize_skill_list(skills: Iterable[str]) -> list[str]:
    normalized = []
    for skill in skills:
        if not skill:
            continue
        normalized_skill = normalize_skill(skill)
        if normalized_skill not in normalized:
            normalized.append(normalized_skill)
    return normalized

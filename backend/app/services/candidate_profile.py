"""Plain, factual profile fields derived from a parsed resume. No judgement: fit is scored per job."""
import re

# Ordered: the first family with a match wins. Python alone says nothing about ML, so it is not a signal.
_ROLES = [
    ("ML Engineer", re.compile(r"\b(machine learning|pytorch|tensorflow|scikit-learn|deep learning)\b", re.IGNORECASE)),
    ("Full Stack Engineer", re.compile(r"\b(react|next\.?js|vue|angular)\b", re.IGNORECASE)),
    ("Backend Engineer", re.compile(r"\b(fastapi|django|flask|spring|golang|postgresql|node(?:\.js)?)\b", re.IGNORECASE)),
]


def guess_role(text: str) -> str | None:
    """A keyword guess, shown as such. None when there is no clear signal."""
    for role, pattern in _ROLES:
        if pattern.search(text):
            return role
    return None


def describe_candidate(skills: list[str], experience_years: int) -> str:
    parts = [
        f"Skills found: {', '.join(skills[:5])}." if skills else "No listed skills detected.",
        f"{experience_years} years of experience mentioned." if experience_years else "Years of experience not stated.",
    ]
    return " ".join(parts)

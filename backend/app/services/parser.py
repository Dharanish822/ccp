import re
from pathlib import Path
from typing import Any
import pdfplumber
import docx
from app.ml.skill_normalizer import normalize_skill_list
from app.repositories.candidate_repository import create_candidate
from app.repositories.resume_repository import update_resume_status
from app.core.database import AsyncSession

SKILL_KEYWORDS = [
    "python", "fastapi", "django", "flask", "sql", "postgresql", "mongodb", "aws", "azure", "gcp",
    "react", "nextjs", "typescript", "javascript", "node", "docker", "kubernetes", "pandas", "numpy",
    "tensorflow", "pytorch", "scikit-learn", "sparknlp", "tableau", "linux", "git", "java", "golang",
    "machine learning", "graphql", "terraform", "redis", "kafka", "spark", "airflow", "nlp",
]

# Whole-word match so "sql" does not fire inside "postgresql" or "git" inside "github".
_SKILL_PATTERNS = {
    skill: re.compile(rf"(?<![\w+#]){re.escape(skill)}(?![\w+#])", re.IGNORECASE) for skill in SKILL_KEYWORDS
}

# Bounded repeats (RFC 5321 caps the local part at 64 chars): an unbounded "+" here makes
# search() quadratic on long tokens, so one crafted upload could stall the server for hours.
EMAIL_PATTERN = re.compile(r"[a-zA-Z0-9_.+-]{1,64}@[a-zA-Z0-9-]{1,63}(?:\.[a-zA-Z0-9-]{1,63}){1,8}")
PHONE_PATTERN = re.compile(r"\+?\d[\d\s().-]{7,}\d")

def extract_text_from_path(path: str) -> str:
    path_obj = Path(path)
    if path_obj.suffix.lower() == ".pdf":
        with pdfplumber.open(path) as pdf:
            return "\n".join(page.extract_text() or "" for page in pdf.pages)
    if path_obj.suffix.lower() == ".docx":
        doc = docx.Document(path)
        return "\n".join(paragraph.text for paragraph in doc.paragraphs)
    return path_obj.read_text(encoding="utf-8", errors="ignore")

def clean_text(text: str) -> str:
    return " ".join(text.split())

# A long resume is ~20k characters. Analysing more only costs CPU (an upload can be 5 MB).
MAX_RESUME_CHARS = 100_000
MAX_NAME_CHARS = 80

def parse_resume_text(text: str) -> dict[str, Any]:
    text = text[:MAX_RESUME_CHARS]
    cleaned = clean_text(text)
    email = EMAIL_PATTERN.search(cleaned)
    phone = PHONE_PATTERN.search(cleaned)
    skills = find_skills(cleaned)
    name = None
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if lines:
        name = lines[0] if "resume" not in lines[0].lower() else lines[1] if len(lines) > 1 else None
    if name and len(name) > MAX_NAME_CHARS:
        name = None  # a long first line is a sentence or header, not a name
    experience_years = extract_experience(cleaned)
    location = extract_location(cleaned)
    return {
        "name": name or "Candidate",
        "email": email.group(0) if email else None,
        "phone": phone.group(0) if phone else None,
        "location": location,
        "skills": skills,
        "text": cleaned,
        "experience_years": experience_years,
        "raw_lines": lines,
    }

def find_skills(text: str) -> list[str]:
    return normalize_skill_list(skill for skill, pattern in _SKILL_PATTERNS.items() if pattern.search(text))

def skill_pattern(skill: str) -> re.Pattern:
    key = skill.lower()
    return _SKILL_PATTERNS.get(key) or re.compile(rf"(?<![\w+#]){re.escape(key)}(?![\w+#])", re.IGNORECASE)

def extract_experience(text: str) -> int:
    # (?<!\d) and the 2-digit cap keep this linear: an unbounded \d+ re-scans every digit run
    # from each position, which a long run of digits turns into hours of CPU.
    matches = re.findall(r"(?<!\d)(\d{1,2})\+?\s+years", text, flags=re.IGNORECASE)
    if matches:
        return max(int(value) for value in matches)
    year_ranges = re.findall(r"(20\d{2})\s*[-–to]{1,3}\s*(20\d{2})", text)
    if year_ranges:
        durations = [int(end) - int(start) for start, end in year_ranges if int(end) >= int(start)]
        if durations:
            return max(durations)
    return 0

def extract_location(text: str) -> str | None:
    for token in ["New York", "San Francisco", "London", "Remote", "Berlin", "Seattle", "Austin", "Chicago"]:
        if token.lower() in text.lower():
            return token
    return None

async def analyze_resume(db: AsyncSession, resume_id: str, file_path: str, organization_id: str) -> dict[str, Any]:
    text = extract_text_from_path(file_path)
    parsed = parse_resume_text(text)
    candidate = await create_candidate(
        db,
        organization_id=organization_id,
        name=parsed["name"],
        email=parsed["email"],
        location=parsed["location"],
        resume_text=parsed["text"],
        total_experience_years=parsed["experience_years"],
        skills=parsed["skills"],
    )
    parsed["candidate_id"] = str(candidate.id)
    await update_resume_status(db, resume_id, "completed", parsed)
    return parsed

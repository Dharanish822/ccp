"""Explainability and fairness helpers for the Job Match Studio.

Everything here is deterministic and rule based, so recruiters can see exactly
why a flag was raised. None of it makes a hiring decision.
"""
import re
from typing import Any

from app.services.parser import EMAIL_PATTERN, PHONE_PATTERN, skill_pattern

_SENTENCE_SPLIT = re.compile(r"(?<=[.!?;])\s+|\n+|\s+[•·▪-]\s+")


def skill_evidence(text: str, skills: list[str], max_per_skill: int = 2) -> dict[str, list[str]]:
    """For each skill, the resume sentences that mention it (proof behind a match)."""
    sentences = [s.strip() for s in _SENTENCE_SPLIT.split(text) if s and len(s.strip()) > 3]
    evidence: dict[str, list[str]] = {}
    for skill in skills:
        pattern = skill_pattern(skill)
        hits = [_trim(s) for s in sentences if pattern.search(s)]
        evidence[skill] = hits[:max_per_skill]
    return evidence


def _trim(sentence: str, limit: int = 220) -> str:
    return sentence if len(sentence) <= limit else sentence[: limit - 1].rstrip() + "…"


# --- Blind review ------------------------------------------------------------

_PRONOUNS = re.compile(r"\b(he|she|him|her|his|hers|himself|herself|mr|mrs|ms|miss)\b\.?", re.IGNORECASE)
_AGE = re.compile(r"\b(?:age[d]?\s*:?\s*\d{2}|\d{2}\s*(?:years|yrs)\s*old|(?:born|d\.?o\.?b\.?|date of birth)\s*:?\s*[\w ,/.-]{4,20}?\d{4})\b", re.IGNORECASE)
_GRAD_YEAR = re.compile(r"\b(?:class of|graduated(?: in)?|graduation:?)\s*(?:19|20)\d{2}\b", re.IGNORECASE)
_URL = re.compile(r"\b(?:https?://|www\.)\S+|\b(?:linkedin|github)\.com/\S+", re.IGNORECASE)
_MARITAL = re.compile(r"\b(married|single|divorced|widowed|marital status\s*:?\s*\w+)\b", re.IGNORECASE)

def _phone(match: re.Match) -> str:
    # PHONE_PATTERN also matches date ranges like "2015 - 2020"; real numbers have 10+ digits.
    return "[PHONE]" if sum(ch.isdigit() for ch in match.group(0)) >= 10 else match.group(0)


# Contact details go first so name redaction cannot split an email into pieces it no longer matches.
_CONTACT = [
    (EMAIL_PATTERN, "[EMAIL]"),
    (_URL, "[LINK]"),
    (PHONE_PATTERN, _phone),
]
_REDACTIONS = [
    ("age", _AGE, "[AGE]"),
    ("age", _GRAD_YEAR, "[GRAD YEAR]"),
    ("gender", _PRONOUNS, "[PRONOUN]"),
    ("personal", _MARITAL, "[PERSONAL]"),
]


def blind_resume(text: str, name: str | None = None, location: str | None = None) -> dict[str, Any]:
    """Strip identity signals that should not influence a skills-first review."""
    counts: dict[str, int] = {"contact": 0}
    redacted = text
    for pattern, replacement in _CONTACT:
        token_count = redacted.count("[EMAIL]") + redacted.count("[LINK]") + redacted.count("[PHONE]")
        redacted = pattern.sub(replacement, redacted)
        # Count tokens actually added: the phone callback can decline a match.
        counts["contact"] += redacted.count("[EMAIL]") + redacted.count("[LINK]") + redacted.count("[PHONE]") - token_count
    if name and name.strip() and name != "Candidate":
        parts = [re.escape(p) for p in name.split() if len(p) > 1]
        if parts:
            redacted, n = re.subn(rf"\b(?:{'|'.join(parts)})\b", "[CANDIDATE]", redacted, flags=re.IGNORECASE)
            counts["name"] = n
    if location:
        redacted, n = re.subn(re.escape(location), "[LOCATION]", redacted, flags=re.IGNORECASE)
        counts["location"] = n
    for category, pattern, token in _REDACTIONS:
        redacted, n = pattern.subn(token, redacted)
        counts[category] = counts.get(category, 0) + n
    return {
        "text": redacted,
        "redaction_counts": {k: v for k, v in counts.items() if v},
        "total_redactions": sum(counts.values()),
    }


# --- Job description bias check ---------------------------------------------
# Word lists draw on Gaucher, Friesen & Kay (2011) on gender-coded job ads and
# common age-discrimination guidance. Each flag carries a neutral alternative.

_BIAS_RULES: list[tuple[str, str, str, str | dict[str, str]]] = [
    # (category, regex, why, suggestion)
    ("gendered", r"\b(he|his|him)\b(?=\s+(?:will|must|should|is|has|can))", "Assumes the hire is a man.", "they / the candidate"),
    ("gendered", r"\b(she|her)\b(?=\s+(?:will|must|should|is|has|can))", "Assumes the hire is a woman.", "they / the candidate"),
    ("gendered", r"\b(salesman|chairman|foreman|manpower|guys)\b", "Gendered noun.", {"salesman": "salesperson", "chairman": "chair", "foreman": "supervisor", "manpower": "workforce", "guys": "team / everyone"}),
    ("masculine-coded", r"\b(rock ?stars?|ninjas?|gurus?|superstars?|crush(?:ing)?|dominat\w*|aggressive\w*|fearless)\b", "Masculine-coded hype words reduce applications from women.", "skilled / expert / high-impact"),
    ("masculine-coded", r"\b(work hard,? play hard|hustle)\b", "Signals an always-on culture that excludes caregivers.", "describe the actual working hours and expectations"),
    ("age", r"\b(young|youthful|recent grad(?:uate)?s?|digital natives?|fresh (?:graduate|blood)|energetic)\b", "Age-coded language can be discriminatory.", "early-career / motivated / comfortable with modern tools"),
    ("age", r"\b(?:max(?:imum)?|no more than|under)\s+\d+\s+years? (?:of )?experience\b", "Experience caps can screen out older candidates.", "state the skills needed instead of a cap"),
    ("ability", r"\b(must be able to (?:stand|walk|lift|see|hear)[^.]*)", "Physical requirement: keep only if essential to the role.", "describe the task, not the body function"),
    ("culture", r"\b(native (?:english )?speaker|culture fit|clean[- ]shaven)\b", "Can screen out people by origin or religion.",
     {"native": "fluent in English", "culture fit": "values alignment (name the values)", "clean": "remove unless required for safety"}),
]
_COMPILED_BIAS = [(c, re.compile(p, re.IGNORECASE), why, s) for c, p, why, s in _BIAS_RULES]
BIAS_CATEGORIES = list(dict.fromkeys(category for category, *_ in _BIAS_RULES))


def job_description_bias(text: str) -> dict[str, Any]:
    flags = []
    seen: set[tuple[str, str]] = set()
    for category, pattern, why, suggestion in _COMPILED_BIAS:
        for match in pattern.finditer(text):
            phrase = match.group(0).strip()
            key = (category, phrase.lower())
            if key in seen:
                continue
            seen.add(key)
            if isinstance(suggestion, dict):
                # Per-phrase suggestion: match on the first key the phrase starts with.
                lowered = phrase.lower()
                hint = next((v for k, v in suggestion.items() if lowered.startswith(k)), "use neutral wording")
            else:
                hint = suggestion
            flags.append({"category": category, "phrase": phrase, "why": why, "suggestion": hint})
    # Score: 100 means no flags; each distinct flag costs 12 points.
    score = max(0, 100 - 12 * len(flags))
    if not text.strip():
        risk = "unknown"
    elif score >= 88:
        risk = "low"
    elif score >= 64:
        risk = "medium"
    else:
        risk = "high"
    categories = {category: sum(1 for f in flags if f["category"] == category) for category in BIAS_CATEGORIES}
    return {"inclusivity_score": score, "risk": risk, "flags": flags, "categories": categories}

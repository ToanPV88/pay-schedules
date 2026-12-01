"""Map a job title printed in a pay plan to an occupation by deterministic rules (D-022, D-166).

No AI model is involved. Only a title that matches the exact-title allowlist (after stripping a
trailing level such as "II") is ``auto_confirm``; any other keyword match is a *proposal* that a
person must confirm before it appears on a page (AGENTS.md §2.4: code never raises its own trust).
The mapping is by title; grade and lane stay with the pay rate unless the lane itself decides the
occupation (see ``job_classifications.lane_raw``).
"""

from __future__ import annotations

import re
from dataclasses import dataclass

POLICE = "police"
FIREFIGHTERS = "firefighters"

# Sworn ranks that are paid on the police pay schedule. Executive titles (chief) and ambiguous ones
# (deputy sheriff may be corrections, cadet may be non-sworn) are proposals only.
_EXACT: dict[str, frozenset[str]] = {
    POLICE: frozenset(
        {
            "police officer",
            "police recruit",
            "police officer trainee",
            "police trainee",
            "police academy recruit",
            "police corporal",
            "police sergeant",
            "police lieutenant",
            "police captain",
            "police detective",
            "police officer detective",
        }
    ),
    FIREFIGHTERS: frozenset(
        {
            "firefighter",
            "firefighter emt",
            "firefighter paramedic",
            "fire recruit",
            "firefighter recruit",
            "fire engineer",
            "fire apparatus operator",
            "driver engineer",
            "fire lieutenant",
            "fire captain",
        }
    ),
}

_KEYWORDS: dict[str, re.Pattern[str]] = {
    POLICE: re.compile(r"\b(police|sheriff|deputy sheriff|law enforcement)\b"),
    FIREFIGHTERS: re.compile(r"\b(fire|firefighter|fire fighter)\b"),
}

# Support and civilian roles that share the word "police" or "fire" in their title.
_EXCLUDED = re.compile(
    r"\b(clerk|records?|dispatchers?|communications?|analyst|technician|aide|assistant|"
    r"civilian|crime scene|evidence|parking|animal|custodian|mechanic|secretary|inspector|"
    r"marshal|prevention|educator|attorney|psychologist|chaplain|volunteer|reserve|"
    r"crossing guard|corrections?|jailer)\b"
)

_LEVEL = re.compile(r"\s+(?:i{1,3}|iv|v|[1-5])$")


@dataclass(frozen=True)
class Proposal:
    occupation: str
    method: str
    rule: str
    confidence: float
    auto_confirm: bool


def title_key(raw: str) -> str:
    """Key stored in ``job_classifications.title_key``: lower case, single spaces."""
    return re.sub(r"\s+", " ", raw.strip().lower())


def _normal(raw: str) -> str:
    text = re.sub(r"[^a-z0-9& ]+", " ", raw.lower())
    text = re.sub(r"\s+", " ", text).strip().replace("fire fighter", "firefighter")
    return _LEVEL.sub("", text)


def classify_title(raw: str) -> list[Proposal]:
    """Occupation proposals for one title; empty when no rule applies."""
    text = _normal(raw)
    if not text:
        return []
    for occupation, exact in _EXACT.items():
        if text in exact:
            return [Proposal(occupation, "rule", "exact-title", 1.0, True)]
    if _EXCLUDED.search(text):
        return []
    for occupation, pattern in _KEYWORDS.items():
        if pattern.search(text):
            return [Proposal(occupation, "rule", "keyword", 0.6, False)]
    return []

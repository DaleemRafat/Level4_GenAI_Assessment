"""
Study scheduler:
1. Spaced repetition queue (SM-2 due concepts)
2. AI-generated weekly study schedule (Gemini Pro)
"""
import json
import logging
import re
import time
from datetime import date, timedelta
from typing import Optional

import google.generativeai as genai
from google.api_core.exceptions import ResourceExhausted

from config import settings
from core.schedule_parser import parse_schedule_payload
from database.tracker import get_due_reviews, get_mastery_for_user

genai.configure(api_key=settings.GOOGLE_API_KEY)
# Flash model has far higher free-tier quota than Pro
_flash_model = genai.GenerativeModel(settings.GEMINI_FLASH_MODEL)

logger = logging.getLogger(__name__)


# Gemini helpers

def _parse_retry_delay(exc: ResourceExhausted) -> float:
    """Extract suggested retry delay seconds from the gRPC error metadata."""
    try:
        for detail in exc.errors:
            if hasattr(detail, "retry_delay"):
                return float(detail.retry_delay.seconds) + 5
    except Exception:
        pass
    m = re.search(r"retry in (\d+(?:\.\d+)?)", str(exc), re.IGNORECASE)
    if m:
        return float(m.group(1)) + 5
    return 65.0


def _generate_with_retry(prompt: str, max_retries: int = 3) -> str:
    """Call Gemini Flash with automatic backoff on rate-limit errors."""
    for attempt in range(max_retries):
        try:
            response = _flash_model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.4,
                    response_mime_type="application/json",
                ),
            )
            return response.text.strip()
        except ResourceExhausted as exc:
            if attempt == max_retries - 1:
                raise
            wait = _parse_retry_delay(exc)
            logger.warning(
                "Gemini rate limit (attempt %d/%d). Retrying in %.0fs...",
                attempt + 1, max_retries, wait,
            )
            time.sleep(wait)
    raise RuntimeError("Exceeded max retries for Gemini API")


def get_review_queue(user_id: int) -> list[dict]:
    """Return today's spaced-repetition review queue, sorted by overdue-ness."""
    due = get_due_reviews(user_id)
    today = date.today()
    for item in due:
        review_date = date.fromisoformat(item["next_review_date"])
        item["overdue_days"] = (today - review_date).days
    return sorted(due, key=lambda x: x["overdue_days"], reverse=True)


def generate_study_schedule(
    user_id: int,
    document_ids: list[int],
    deadline_date: str,
    daily_hours: float = 2.0,
    concept_ids: Optional[list[int]] = None,
) -> dict:
    """
    Ask Gemini Pro to generate a personalized study schedule.
    Returns the schedule as a structured dict.
    """
    # Gather mastery data — filter by documents if specified
    if document_ids:
        mastery_rows: list[dict] = []
        for doc_id in document_ids:
            mastery_rows.extend(get_mastery_for_user(user_id, doc_id))
    else:
        mastery_rows = get_mastery_for_user(user_id)

    # Further filter by specific concept IDs if requested
    if concept_ids:
        cid_set = set(concept_ids)
        mastery_rows = [m for m in mastery_rows if m["concept_id"] in cid_set]

    due_reviews = get_due_reviews(user_id)

    # Summarize concept statuses
    weak_concepts = [m for m in mastery_rows if m["mastery_score"] < settings.MASTERY_THRESHOLD_WEAK]
    improving = [m for m in mastery_rows if settings.MASTERY_THRESHOLD_WEAK <= m["mastery_score"] < settings.MASTERY_THRESHOLD_MEDIUM]
    strong = [m for m in mastery_rows if m["mastery_score"] >= settings.MASTERY_THRESHOLD_MEDIUM]

    today = date.today()
    deadline = date.fromisoformat(deadline_date) if deadline_date else today + timedelta(days=14)
    total_days = max((deadline - today).days, 1)

    summary = f"""
STUDY SUMMARY (as of {today.isoformat()}):
- Days until deadline: {total_days}
- Daily study time available: {daily_hours} hours
- Weak concepts (need most work): {len(weak_concepts)} concepts
- Improving concepts: {len(improving)} concepts
- Strong/Mastered concepts: {len(strong)} concepts
- Concepts due for spaced repetition review today: {len(due_reviews)}

WEAK CONCEPTS (prioritize these):
{json.dumps([{"name": c["concept_name"], "score": round(c["mastery_score"], 2)} for c in weak_concepts[:15]], indent=2)}

IMPROVING CONCEPTS:
{json.dumps([{"name": c["concept_name"], "score": round(c["mastery_score"], 2)} for c in improving[:10]], indent=2)}
"""

    prompt = f"""You are an expert academic coach. Create a personalized daily study schedule.

{summary}

Create a {min(total_days, 14)}-day study schedule. For each day:
- Allocate {daily_hours} hours of study time
- Prioritize weak concepts
- Include spaced repetition reviews
- Balance new learning with practice

Return ONLY a JSON array:
[
  {{
    "day": 1,
    "date": "{today.isoformat()}",
    "focus_area": "brief focus description",
    "tasks": [
      {{
        "type": "learn|review|quiz|practice",
        "concept": "concept name",
        "duration_mins": 30,
        "description": "what to do"
      }}
    ],
    "total_duration_mins": 120,
    "tip": "motivational tip for the day"
  }}
]

Be specific, actionable, and encouraging. Return ONLY the JSON array."""

    raw = _generate_with_retry(prompt)
    schedule_list = parse_schedule_payload(raw)

    # Post-process: add completed flag to every task
    for day in schedule_list:
        for task in day.get("tasks", []):
            task.setdefault("completed", False)

    return {
        "days": schedule_list,
        "generated_at": today.isoformat(),
        "deadline": deadline.isoformat(),
        "total_days": total_days,
        "daily_hours": daily_hours,
    }

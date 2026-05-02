"""Progress & Analytics API."""
from typing import Optional

from fastapi import APIRouter, HTTPException

from core.adaptive_engine import classify_mastery, rank_concepts_for_study
from database import tracker

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("/mastery/{user_id}")
def get_mastery(user_id: int, document_id: Optional[int] = None):
    """Return full mastery data for a user, optionally filtered by document."""
    user = tracker.get_user_by_id(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    mastery = tracker.get_mastery_for_user(user_id, document_id)
    # Annotate with label
    for m in mastery:
        m["mastery_label"] = classify_mastery(m["mastery_score"])
    return mastery


@router.get("/score-trend/{user_id}")
def get_score_trend(user_id: int, limit: int = 20):
    """Quiz score trend over time (chronological)."""
    return tracker.get_score_trend(user_id, limit)


@router.get("/weak-concepts/{user_id}")
def get_weak_concepts(user_id: int, document_id: Optional[int] = None):
    """Concepts below the weak mastery threshold."""
    from config import settings
    mastery = tracker.get_mastery_for_user(user_id, document_id)
    weak = [m for m in mastery if m["mastery_score"] < settings.MASTERY_THRESHOLD_WEAK]
    for m in weak:
        m["mastery_label"] = classify_mastery(m["mastery_score"])
    return weak


@router.get("/ranked-concepts/{user_id}/{doc_id}")
def get_ranked_concepts(user_id: int, doc_id: int):
    """Concepts ranked by study priority (weakest first)."""
    concepts = tracker.get_concepts_for_document(doc_id)
    mastery = tracker.get_mastery_for_user(user_id, doc_id)
    return rank_concepts_for_study(concepts, mastery)


@router.get("/leaderboard/{doc_id}")
def get_leaderboard(doc_id: int):
    return tracker.get_leaderboard(doc_id)


@router.get("/summary/{user_id}")
def get_summary(user_id: int):
    """High-level stats dashboard summary for a user."""
    from config import settings as cfg
    sessions = tracker.get_quiz_sessions_for_user(user_id)
    mastery = tracker.get_mastery_for_user(user_id)
    due = tracker.get_due_reviews(user_id)

    finished = [s for s in sessions if s.get("ended_at")]
    avg_score = sum(s["score"] for s in finished) / len(finished) if finished else 0

    mastered = sum(1 for m in mastery if m["mastery_score"] >= cfg.MASTERY_THRESHOLD_STRONG)
    weak = sum(1 for m in mastery if m["mastery_score"] < cfg.MASTERY_THRESHOLD_WEAK)

    return {
        "total_sessions": len(finished),
        "avg_score": round(avg_score, 4),
        "avg_score_pct": round(avg_score * 100, 1),
        "total_concepts": len(mastery),
        "mastered_count": mastered,
        "weak_count": weak,
        "due_for_review": len(due),
    }

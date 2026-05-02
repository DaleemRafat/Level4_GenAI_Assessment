"""Concepts API — list, get, explain with learning styles, chat."""
import logging
import re
from typing import Optional

from fastapi import APIRouter, HTTPException
from google.api_core.exceptions import ResourceExhausted
from pydantic import BaseModel

from core.explainer import ConceptChat, explain_concept
from database import tracker
from database.schema import get_connection

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/concepts", tags=["concepts"])

# In-memory chat sessions keyed by "{user_id}_{concept_id}"
_chat_sessions: dict[str, ConceptChat] = {}


@router.get("/document/{doc_id}")
def list_concepts(doc_id: int, user_id: Optional[int] = None):
    """List all concepts for a document, optionally annotated with mastery."""
    concepts = tracker.get_concepts_for_document(doc_id)
    if not concepts:
        raise HTTPException(404, "No concepts found for this document")

    if user_id:
        mastery_rows = tracker.get_mastery_for_user(user_id, doc_id)
        mastery_map = {m["concept_id"]: m for m in mastery_rows}
        for c in concepts:
            m = mastery_map.get(c["id"], {})
            c["mastery_score"] = m.get("mastery_score", 0.0)
            c["next_review_date"] = m.get("next_review_date")

    return concepts


@router.get("/{concept_id}")
def get_concept(concept_id: int):
    concept = tracker.get_concept(concept_id)
    if not concept:
        raise HTTPException(404, "Concept not found")
    return concept


class ExplainRequest(BaseModel):
    user_id: int
    document_id: int
    learning_style: str = "simple"


VALID_STYLES = {"simple", "technical", "visual", "auditory", "kinesthetic"}


@router.post("/{concept_id}/explain")
def explain(concept_id: int, body: ExplainRequest):
    concept = tracker.get_concept(concept_id)
    if not concept:
        raise HTTPException(404, "Concept not found")

    style = body.learning_style if body.learning_style in VALID_STYLES else "simple"

    try:
        text = explain_concept(concept, body.document_id, style)
    except ResourceExhausted as exc:
        m = re.search(r"retry in (\d+(?:\.\d+)?)", str(exc), re.IGNORECASE)
        wait = int(float(m.group(1))) + 5 if m else 70
        logger.warning("Gemini quota exhausted on /explain for concept %d", concept_id)
        raise HTTPException(
            503,
            detail=f"AI service is temporarily rate-limited. Please retry in ~{wait}s.",
        )
    except ValueError as exc:
        logger.error("Gemini blocked response for concept %d: %s", concept_id, exc)
        raise HTTPException(502, detail="AI model could not generate an explanation. Try a different style.")
    except Exception as exc:
        logger.exception("Unexpected error in /explain for concept %d", concept_id)
        raise HTTPException(500, detail="Failed to generate explanation. Please try again.")

    return {"explanation": text, "learning_style": style}


class ChatRequest(BaseModel):
    user_id: int
    document_id: int
    learning_style: str = "simple"
    message: str


@router.post("/{concept_id}/chat")
def chat(concept_id: int, body: ChatRequest):
    key = f"{body.user_id}_{concept_id}"
    if key not in _chat_sessions:
        concept = tracker.get_concept(concept_id)
        if not concept:
            raise HTTPException(404, "Concept not found")
        style = body.learning_style if body.learning_style in VALID_STYLES else "simple"
        _chat_sessions[key] = ConceptChat(concept, body.document_id, style)

    session = _chat_sessions[key]
    try:
        reply = session.chat(body.message)
    except ResourceExhausted:
        raise HTTPException(503, detail="AI service is temporarily rate-limited. Please try again shortly.")
    except Exception:
        logger.exception("Unexpected error in /chat for concept %d", concept_id)
        raise HTTPException(500, detail="Failed to get a response. Please try again.")
    return {"reply": reply, "history": session.get_history()}


@router.delete("/{concept_id}/chat/{user_id}")
def reset_chat(concept_id: int, user_id: int):
    key = f"{user_id}_{concept_id}"
    _chat_sessions.pop(key, None)
    return {"status": "chat reset"}


class MarkUnderstoodRequest(BaseModel):
    user_id: int


@router.post("/{concept_id}/mark-understood")
def mark_understood(concept_id: int, body: MarkUnderstoodRequest):
    """Bump mastery score by +0.2 (capped at 1.0) when user confirms they understood."""
    concept = tracker.get_concept(concept_id)
    if not concept:
        raise HTTPException(404, "Concept not found")

    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT mastery_score FROM concept_mastery WHERE user_id=? AND concept_id=?",
            (body.user_id, concept_id),
        ).fetchone()
        if row is None:
            conn.execute(
                "INSERT INTO concept_mastery (user_id, concept_id, mastery_score) VALUES (?,?,?)",
                (body.user_id, concept_id, 0.2),
            )
            new_score = 0.2
        else:
            new_score = min(1.0, round(row["mastery_score"] + 0.2, 4))
            conn.execute(
                "UPDATE concept_mastery SET mastery_score=? WHERE user_id=? AND concept_id=?",
                (new_score, body.user_id, concept_id),
            )
        conn.commit()
    finally:
        conn.close()

    return {"concept_id": concept_id, "mastery_score": new_score}

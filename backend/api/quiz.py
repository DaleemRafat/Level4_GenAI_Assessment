"""Quiz API — start sessions, submit answers, get results."""
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from core.answer_utils import normalize_answer
from core.adaptive_engine import suggest_difficulty
from core.explainer import explain_wrong_answer
from core.quiz_generator import generate_quiz
from database import tracker

router = APIRouter(prefix="/quiz", tags=["quiz"])


class StartQuizRequest(BaseModel):
    user_id: int
    document_id: int
    question_count: int = 10
    question_types: Optional[list[str]] = None  # None = all types
    difficulty_mode: str = "adaptive"  # easy|medium|hard|adaptive|mixed
    concept_ids: Optional[list[int]] = None  # None = all concepts in document


class SubmitAnswerRequest(BaseModel):
    session_id: int
    concept_id: int
    question_text: str
    question_type: str
    options: list[str] = []
    correct_answer: str
    user_answer: str
    difficulty_level: str = "medium"
    time_taken_secs: Optional[float] = None
    explanation: str = ""


class FinishSessionRequest(BaseModel):
    session_id: int


@router.post("/start", status_code=201)
def start_quiz(body: StartQuizRequest):
    """Generate quiz questions and create a session."""
    user = tracker.get_user_by_id(body.user_id)
    if not user:
        raise HTTPException(404, "User not found")

    concepts = tracker.get_concepts_for_document(body.document_id)
    if not concepts:
        raise HTTPException(404, "No concepts found — upload and process the document first")

    # Filter to specific concepts if requested
    if body.concept_ids:
        id_set = set(body.concept_ids)
        concepts = [c for c in concepts if c["id"] in id_set]
        if not concepts:
            raise HTTPException(400, "None of the selected concept IDs exist for this document")

    # Mastery scores for adaptive difficulty
    mastery_rows = tracker.get_mastery_for_user(body.user_id, body.document_id)
    mastery_scores = {m["concept_id"]: m["mastery_score"] for m in mastery_rows}

    questions = generate_quiz(
        concepts=concepts,
        document_id=body.document_id,
        question_count=body.question_count,
        question_types=body.question_types,
        difficulty_mode=body.difficulty_mode,
        mastery_scores=mastery_scores,
    )

    if not questions:
        raise HTTPException(500, "Failed to generate questions — check your Gemini API key")

    session_id = tracker.create_quiz_session(body.user_id, body.document_id, body.difficulty_mode)

    return {
        "session_id": session_id,
        "questions": questions,
        "question_count": len(questions),
    }


@router.post("/answer")
def submit_answer(body: SubmitAnswerRequest):
    """Record a single answer and update mastery."""
    normalized_user = normalize_answer(body.user_answer)
    normalized_correct = normalize_answer(body.correct_answer)
    is_correct = normalized_user == normalized_correct

    # Save response
    tracker.save_quiz_response(
        session_id=body.session_id,
        concept_id=body.concept_id,
        question_text=body.question_text,
        question_type=body.question_type,
        options=body.options,
        correct_answer=body.correct_answer,
        user_answer=body.user_answer,
        is_correct=is_correct,
        difficulty_level=body.difficulty_level,
        time_taken_secs=body.time_taken_secs,
        explanation=body.explanation,
    )

    # Update SM-2 mastery
    # We need user_id — derive from session
    from database.schema import get_connection
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT user_id FROM quiz_sessions WHERE id=?", (body.session_id,)
        ).fetchone()
        user_id = row["user_id"] if row else None
    finally:
        conn.close()

    if user_id:
        tracker.update_mastery_after_answer(user_id, body.concept_id, is_correct, body.difficulty_level)

    # Personalized correction for wrong answers
    correction = None
    if not is_correct:
        concept = tracker.get_concept(body.concept_id)
        if concept:
            correction = explain_wrong_answer(
                body.question_text, body.user_answer,
                body.correct_answer, concept["name"], body.explanation
            )

    return {
        "is_correct": is_correct,
        "correct_answer": body.correct_answer,
        "correction": correction,
    }


@router.post("/finish")
def finish_quiz(body: FinishSessionRequest):
    """Compute final score and close session."""
    responses = tracker.get_responses_for_session(body.session_id)
    if not responses:
        raise HTTPException(404, "No responses found for this session")

    correct = sum(1 for r in responses if r["is_correct"])
    score = correct / len(responses)
    tracker.finish_quiz_session(body.session_id, score, len(responses))

    return {
        "session_id": body.session_id,
        "correct": correct,
        "total": len(responses),
        "score": round(score, 4),
        "percentage": round(score * 100, 1),
        "responses": responses,
    }


@router.get("/sessions/{user_id}")
def get_sessions(user_id: int):
    return tracker.get_quiz_sessions_for_user(user_id)


@router.get("/session/{session_id}/responses")
def get_session_responses(session_id: int):
    return tracker.get_responses_for_session(session_id)

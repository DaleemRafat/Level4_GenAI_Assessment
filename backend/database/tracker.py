"""
All database CRUD operations + SM-2 spaced repetition updates.
Every public function opens/closes its own connection for thread safety.
"""
import json
import sqlite3
from datetime import date, datetime, timedelta
from typing import Optional

from config import settings
from database.schema import get_connection
from database.models import (
    User, Document, Concept, QuizSession,
    QuizResponse, ConceptMastery, StudySchedule,
)

# Helpers

def _row_to_dict(row: sqlite3.Row) -> dict:
    return dict(row) if row else {}

# Users

def create_user(name: str, learning_style: str = "simple", avatar_color: str = "#6366F1") -> User:
    conn = get_connection()
    try:
        cur = conn.execute(
            "INSERT OR IGNORE INTO users (name, learning_style, avatar_color) VALUES (?,?,?)",
            (name, learning_style, avatar_color),
        )
        conn.commit()
        return get_user_by_name(name)
    finally:
        conn.close()


def get_user_by_name(name: str) -> Optional[User]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM users WHERE name=?", (name,)).fetchone()
        if not row:
            return None
        d = _row_to_dict(row)
        return User(**{k: v for k, v in d.items()})
    finally:
        conn.close()


def get_user_by_id(user_id: int) -> Optional[User]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone()
        if not row:
            return None
        return User(**_row_to_dict(row))
    finally:
        conn.close()


def list_users() -> list[User]:
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM users ORDER BY created_at DESC").fetchall()
        return [User(**_row_to_dict(r)) for r in rows]
    finally:
        conn.close()


def update_user_style(user_id: int, learning_style: str) -> None:
    conn = get_connection()
    try:
        conn.execute(
            "UPDATE users SET learning_style=? WHERE id=?", (learning_style, user_id)
        )
        conn.commit()
    finally:
        conn.close()

# Documents

def create_document(
    user_id: int, title: str, source_type: str,
    content_hash: str, page_count: int = 0, word_count: int = 0
) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """INSERT INTO documents (user_id, title, source_type, content_hash, page_count, word_count)
               VALUES (?,?,?,?,?,?)""",
            (user_id, title, source_type, content_hash, page_count, word_count),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def get_document(doc_id: int) -> Optional[Document]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM documents WHERE id=?", (doc_id,)).fetchone()
        return Document(**_row_to_dict(row)) if row else None
    finally:
        conn.close()


def list_documents(user_id: int) -> list[dict]:
    """Returns documents with concept_count included."""
    conn = get_connection()
    try:
        rows = conn.execute(
            """SELECT d.*, COUNT(c.id) as concept_count
               FROM documents d
               LEFT JOIN concepts c ON c.document_id = d.id
               WHERE d.user_id=?
               GROUP BY d.id
               ORDER BY d.created_at DESC""",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def delete_document(doc_id: int) -> None:
    conn = get_connection()
    try:
        conn.execute("DELETE FROM documents WHERE id=?", (doc_id,))
        conn.commit()
    finally:
        conn.close()


def document_hash_exists(user_id: int, content_hash: str) -> bool:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT id FROM documents WHERE user_id=? AND content_hash=?",
            (user_id, content_hash),
        ).fetchone()
        return row is not None
    finally:
        conn.close()

# Concepts

def upsert_concepts(document_id: int, concepts: list[dict]) -> list[int]:
    """Insert concepts, return list of new IDs."""
    conn = get_connection()
    ids = []
    try:
        for c in concepts:
            cur = conn.execute(
                """INSERT INTO concepts (document_id, name, description, difficulty, topic_tags)
                   VALUES (?,?,?,?,?)""",
                (
                    document_id,
                    c["name"],
                    c["description"],
                    c.get("difficulty", 3),
                    json.dumps(c.get("topic_tags", [])),
                ),
            )
            ids.append(cur.lastrowid)
        conn.commit()
        return ids
    finally:
        conn.close()


def get_concepts_for_document(document_id: int) -> list[dict]:
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM concepts WHERE document_id=? ORDER BY difficulty",
            (document_id,),
        ).fetchall()
        result = []
        for r in rows:
            d = dict(r)
            d["topic_tags"] = json.loads(d.get("topic_tags", "[]"))
            result.append(d)
        return result
    finally:
        conn.close()


def get_concept(concept_id: int) -> Optional[dict]:
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM concepts WHERE id=?", (concept_id,)).fetchone()
        if not row:
            return None
        d = dict(row)
        d["topic_tags"] = json.loads(d.get("topic_tags", "[]"))
        return d
    finally:
        conn.close()

# Quiz Sessions

def create_quiz_session(user_id: int, document_id: int, difficulty_mode: str = "adaptive") -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """INSERT INTO quiz_sessions (user_id, document_id, difficulty_mode)
               VALUES (?,?,?)""",
            (user_id, document_id, difficulty_mode),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def finish_quiz_session(session_id: int, score: float, question_count: int) -> None:
    conn = get_connection()
    try:
        conn.execute(
            """UPDATE quiz_sessions
               SET score=?, question_count=?, ended_at=CURRENT_TIMESTAMP
               WHERE id=?""",
            (score, question_count, session_id),
        )
        conn.commit()
    finally:
        conn.close()


def save_quiz_response(
    session_id: int, concept_id: int, question_text: str, question_type: str,
    options: list[str], correct_answer: str, user_answer: str, is_correct: bool,
    difficulty_level: str, time_taken_secs: Optional[float], explanation: str
) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """INSERT INTO quiz_responses
               (session_id, concept_id, question_text, question_type, options,
                correct_answer, user_answer, is_correct, difficulty_level,
                time_taken_secs, explanation)
               VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
            (
                session_id, concept_id, question_text, question_type,
                json.dumps(options), correct_answer, user_answer,
                1 if is_correct else 0, difficulty_level,
                time_taken_secs, explanation,
            ),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def get_quiz_sessions_for_user(user_id: int) -> list[dict]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """SELECT qs.*, d.title as document_title
               FROM quiz_sessions qs
               JOIN documents d ON d.id = qs.document_id
               WHERE qs.user_id=?
               ORDER BY qs.started_at DESC
               LIMIT 50""",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_responses_for_session(session_id: int) -> list[dict]:
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM quiz_responses WHERE session_id=? ORDER BY id",
            (session_id,),
        ).fetchall()
        result = []
        for r in rows:
            d = dict(r)
            d["options"] = json.loads(d.get("options", "[]"))
            d["is_correct"] = bool(d["is_correct"])
            result.append(d)
        return result
    finally:
        conn.close()

# Concept Mastery + SM-2

def _sm2_update(ef: float, interval: int, repetitions: int, quality: int) -> tuple[float, int, int]:
    """
    SM-2 algorithm.
    quality 0-2 → completely wrong/hard; 3 → correct with difficulty; 4-5 → easy
    Returns (new_ef, new_interval, new_repetitions).
    """
    if quality < 3:
        return max(settings.SM2_MIN_EF, ef), 1, 0  # reset
    new_ef = ef + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
    new_ef = max(settings.SM2_MIN_EF, new_ef)
    if repetitions == 0:
        new_interval = 1
    elif repetitions == 1:
        new_interval = 6
    else:
        new_interval = round(interval * new_ef)
    return new_ef, new_interval, repetitions + 1


def upsert_concept_mastery(user_id: int, concept_id: int) -> None:
    """Ensure a mastery row exists for this (user, concept) pair."""
    conn = get_connection()
    try:
        conn.execute(
            """INSERT OR IGNORE INTO concept_mastery (user_id, concept_id)
               VALUES (?,?)""",
            (user_id, concept_id),
        )
        conn.commit()
    finally:
        conn.close()


def update_mastery_after_answer(
    user_id: int, concept_id: int, is_correct: bool, difficulty_level: str
) -> None:
    """Update SM-2 fields and mastery_score after one quiz answer."""
    # Map to SM-2 quality (0-5)
    quality_map = {
        ("hard", False): 1, ("medium", False): 1, ("easy", False): 2,
        ("easy", True): 4, ("medium", True): 4, ("hard", True): 5,
    }
    quality = quality_map.get((difficulty_level, is_correct), 2)

    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM concept_mastery WHERE user_id=? AND concept_id=?",
            (user_id, concept_id),
        ).fetchone()

        if not row:
            conn.execute(
                "INSERT INTO concept_mastery (user_id, concept_id) VALUES (?,?)",
                (user_id, concept_id),
            )
            conn.commit()
            row = conn.execute(
                "SELECT * FROM concept_mastery WHERE user_id=? AND concept_id=?",
                (user_id, concept_id),
            ).fetchone()

        ef, interval, reps = _sm2_update(
            row["ef_factor"], row["interval_days"], row["repetitions"], quality
        )
        next_review = date.today() + timedelta(days=interval)

        # Mastery score: rolling average based on correct/incorrect weighted by difficulty
        weight = {"easy": 0.5, "medium": 1.0, "hard": 1.5}.get(difficulty_level, 1.0)
        delta = (weight if is_correct else -weight * 0.5) / 10
        new_mastery = max(0.0, min(1.0, row["mastery_score"] + delta))

        conn.execute(
            """UPDATE concept_mastery
               SET mastery_score=?, ef_factor=?, interval_days=?, repetitions=?,
                   next_review_date=?, last_reviewed=CURRENT_TIMESTAMP
               WHERE user_id=? AND concept_id=?""",
            (new_mastery, ef, interval, reps, next_review.isoformat(), user_id, concept_id),
        )
        conn.commit()
    finally:
        conn.close()


def get_mastery_for_user(user_id: int, document_id: Optional[int] = None) -> list[dict]:
    conn = get_connection()
    try:
        if document_id:
            rows = conn.execute(
                """SELECT cm.*, c.name as concept_name, c.difficulty, c.topic_tags
                   FROM concept_mastery cm
                   JOIN concepts c ON c.id = cm.concept_id
                   WHERE cm.user_id=? AND c.document_id=?
                   ORDER BY cm.mastery_score ASC""",
                (user_id, document_id),
            ).fetchall()
        else:
            rows = conn.execute(
                """SELECT cm.*, c.name as concept_name, c.difficulty, c.topic_tags
                   FROM concept_mastery cm
                   JOIN concepts c ON c.id = cm.concept_id
                   WHERE cm.user_id=?
                   ORDER BY cm.mastery_score ASC""",
                (user_id,),
            ).fetchall()
        result = []
        for r in rows:
            d = dict(r)
            d["topic_tags"] = json.loads(d.get("topic_tags", "[]"))
            result.append(d)
        return result
    finally:
        conn.close()


def get_due_reviews(user_id: int) -> list[dict]:
    """Return concepts where next_review_date <= today, ordered by overdue-ness."""
    conn = get_connection()
    try:
        today = date.today().isoformat()
        rows = conn.execute(
            """SELECT cm.*, c.name as concept_name, c.description, c.difficulty,
                      d.title as document_title, d.id as document_id
               FROM concept_mastery cm
               JOIN concepts c ON c.id = cm.concept_id
               JOIN documents d ON d.id = c.document_id
               WHERE cm.user_id=? AND cm.next_review_date <= ?
               ORDER BY cm.next_review_date ASC""",
            (user_id, today),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()

# Study Schedules

def save_schedule(user_id: int, schedule_json: str) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            "INSERT INTO study_schedules (user_id, schedule_json) VALUES (?,?)",
            (user_id, schedule_json),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def get_latest_schedule(user_id: int) -> Optional[dict]:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM study_schedules WHERE user_id=? ORDER BY generated_at DESC LIMIT 1",
            (user_id,),
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def get_schedule_by_id(schedule_id: int) -> Optional[dict]:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM study_schedules WHERE id=?",
            (schedule_id,),
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def update_schedule_json(schedule_id: int, schedule_json: str) -> None:
    conn = get_connection()
    try:
        conn.execute(
            "UPDATE study_schedules SET schedule_json=? WHERE id=?",
            (schedule_json, schedule_id),
        )
        conn.commit()
    finally:
        conn.close()

# Progress / Analytics helpers

def get_score_trend(user_id: int, limit: int = 20) -> list[dict]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """SELECT qs.id, qs.score, qs.question_count,
                      qs.started_at, d.title as document_title
               FROM quiz_sessions qs
               JOIN documents d ON d.id = qs.document_id
               WHERE qs.user_id=? AND qs.ended_at IS NOT NULL
               ORDER BY qs.started_at DESC
               LIMIT ?""",
            (user_id, limit),
        ).fetchall()
        return [dict(r) for r in reversed(rows)]
    finally:
        conn.close()


def get_leaderboard(document_id: int) -> list[dict]:
    """Top scores per user for a given document across all quiz sessions."""
    conn = get_connection()
    try:
        rows = conn.execute(
            """SELECT u.id as user_id, u.name, u.avatar_color,
                      MAX(qs.score) as best_score,
                      COUNT(qs.id) as sessions_count,
                      AVG(qs.score) as avg_score
               FROM quiz_sessions qs
               JOIN users u ON u.id = qs.user_id
               WHERE qs.document_id=? AND qs.ended_at IS NOT NULL
               GROUP BY u.id
               ORDER BY best_score DESC
               LIMIT 10""",
            (document_id,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()

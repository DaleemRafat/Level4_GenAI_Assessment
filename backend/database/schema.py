"""
SQLite schema — creates all tables on first run.
Import and call `init_db()` once at application startup.
"""
import sqlite3
from pathlib import Path
from config import settings


DDL = """
-- ─────────────────────────────────────────────────────────────────────────────
-- Users
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT    NOT NULL UNIQUE,
    learning_style  TEXT    NOT NULL DEFAULT 'simple',  -- simple|technical|visual|auditory|kinesthetic
    avatar_color    TEXT    NOT NULL DEFAULT '#6366F1',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Documents
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           TEXT    NOT NULL,
    source_type     TEXT    NOT NULL,  -- pdf|docx|txt|paste
    content_hash    TEXT    NOT NULL,
    page_count      INTEGER DEFAULT 0,
    word_count      INTEGER DEFAULT 0,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Concepts extracted from documents
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS concepts (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id     INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    name            TEXT    NOT NULL,
    description     TEXT    NOT NULL,
    difficulty      INTEGER NOT NULL DEFAULT 3,  -- 1(easy) → 5(hard)
    topic_tags      TEXT    NOT NULL DEFAULT '[]',  -- JSON array
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Quiz sessions
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_sessions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    document_id     INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    question_count  INTEGER NOT NULL DEFAULT 10,
    score           REAL    NOT NULL DEFAULT 0,       -- 0.0 → 1.0
    difficulty_mode TEXT    NOT NULL DEFAULT 'adaptive',
    started_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at        TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Individual quiz responses
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_responses (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id      INTEGER NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
    concept_id      INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
    question_text   TEXT    NOT NULL,
    question_type   TEXT    NOT NULL,   -- mcq|true_false|short_answer|fill_blank
    options         TEXT    NOT NULL DEFAULT '[]',  -- JSON array (MCQ only)
    correct_answer  TEXT    NOT NULL,
    user_answer     TEXT    NOT NULL DEFAULT '',
    is_correct      INTEGER NOT NULL DEFAULT 0,  -- 0|1
    difficulty_level TEXT   NOT NULL DEFAULT 'medium',
    time_taken_secs REAL    DEFAULT NULL,
    explanation     TEXT    NOT NULL DEFAULT '',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Per-concept mastery (SM-2 spaced repetition)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS concept_mastery (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    concept_id      INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
    mastery_score   REAL    NOT NULL DEFAULT 0,   -- 0.0 → 1.0
    ef_factor       REAL    NOT NULL DEFAULT 2.5, -- SM-2 ease factor
    interval_days   INTEGER NOT NULL DEFAULT 1,
    repetitions     INTEGER NOT NULL DEFAULT 0,
    next_review_date DATE    NOT NULL DEFAULT (DATE('now')),
    last_reviewed   TIMESTAMP DEFAULT NULL,
    UNIQUE(user_id, concept_id)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- AI-generated study schedules
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS study_schedules (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    schedule_json   TEXT    NOT NULL,  -- [{day, date, concepts[], duration_mins}]
    generated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_concepts_document    ON concepts(document_id);
CREATE INDEX IF NOT EXISTS idx_mastery_user         ON concept_mastery(user_id);
CREATE INDEX IF NOT EXISTS idx_mastery_review_date  ON concept_mastery(next_review_date);
CREATE INDEX IF NOT EXISTS idx_responses_session    ON quiz_responses(session_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user        ON quiz_sessions(user_id);
"""


def get_connection() -> sqlite3.Connection:
    """Return a thread-safe SQLite connection with row_factory set."""
    settings.DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(settings.DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db() -> None:
    """Run all CREATE TABLE / INDEX statements idempotently."""
    conn = get_connection()
    try:
        conn.executescript(DDL)
        conn.commit()
    finally:
        conn.close()

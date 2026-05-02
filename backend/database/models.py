"""
Python dataclasses that mirror the SQLite schema rows.
Used as typed return values across the application.
"""
from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Optional


@dataclass
class User:
    id: int
    name: str
    learning_style: str = "simple"
    avatar_color: str = "#6366F1"
    created_at: Optional[datetime] = None


@dataclass
class Document:
    id: int
    user_id: int
    title: str
    source_type: str
    content_hash: str
    page_count: int = 0
    word_count: int = 0
    created_at: Optional[datetime] = None


@dataclass
class Concept:
    id: int
    document_id: int
    name: str
    description: str
    difficulty: int = 3
    topic_tags: list[str] = field(default_factory=list)
    created_at: Optional[datetime] = None


@dataclass
class QuizSession:
    id: int
    user_id: int
    document_id: int
    question_count: int = 10
    score: float = 0.0
    difficulty_mode: str = "adaptive"
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None


@dataclass
class QuizResponse:
    id: int
    session_id: int
    concept_id: int
    question_text: str
    question_type: str
    correct_answer: str
    options: list[str] = field(default_factory=list)
    user_answer: str = ""
    is_correct: bool = False
    difficulty_level: str = "medium"
    time_taken_secs: Optional[float] = None
    explanation: str = ""
    created_at: Optional[datetime] = None


@dataclass
class ConceptMastery:
    id: int
    user_id: int
    concept_id: int
    mastery_score: float = 0.0
    ef_factor: float = 2.5
    interval_days: int = 1
    repetitions: int = 0
    next_review_date: Optional[date] = None
    last_reviewed: Optional[datetime] = None


@dataclass
class StudySchedule:
    id: int
    user_id: int
    schedule_json: str
    generated_at: Optional[datetime] = None

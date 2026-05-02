"""Schedule API — spaced repetition queue + AI study plan generation."""
import json
import re

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from google.api_core.exceptions import ResourceExhausted

from core.scheduler import generate_study_schedule, get_review_queue
from database import tracker

router = APIRouter(prefix="/schedule", tags=["schedule"])


class GenerateScheduleRequest(BaseModel):
    user_id: int
    document_ids: list[int] = []
    concept_ids: Optional[list[int]] = None
    deadline_date: str = ""    # ISO format: YYYY-MM-DD  (empty = 14 days from today)
    daily_hours: float = 2.0


class CompleteTaskRequest(BaseModel):
    day_index: int
    task_index: int
    completed: bool = True


class UpdateScheduleRequest(BaseModel):
    schedule: dict


@router.get("/review-queue/{user_id}")
def review_queue(user_id: int):
    """Today's spaced repetition review queue."""
    user = tracker.get_user_by_id(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    return get_review_queue(user_id)


@router.post("/generate")
def generate_schedule(body: GenerateScheduleRequest):
    """AI-generated personalized study schedule."""
    user = tracker.get_user_by_id(body.user_id)
    if not user:
        raise HTTPException(404, "User not found")

    try:
        schedule = generate_study_schedule(
            body.user_id,
            body.document_ids,
            body.deadline_date,
            body.daily_hours,
            body.concept_ids,
        )
    except ResourceExhausted as exc:
        # Parse the suggested retry delay from the error message if available
        m = re.search(r"retry in (\d+(?:\.\d+)?)", str(exc), re.IGNORECASE)
        retry_secs = int(float(m.group(1))) + 5 if m else 60
        raise HTTPException(
            503,
            detail=f"Gemini API rate limit reached. Please retry in ~{retry_secs} seconds.",
        )
    except json.JSONDecodeError:
        raise HTTPException(502, detail="AI returned invalid JSON. Please try again.")

    # Persist and embed the DB row id so the frontend can reference it
    schedule_id = tracker.save_schedule(body.user_id, json.dumps(schedule))
    schedule["schedule_id"] = schedule_id
    # Update stored JSON to include schedule_id
    tracker.update_schedule_json(schedule_id, json.dumps(schedule))
    return schedule


@router.get("/latest/{user_id}")
def get_latest(user_id: int):
    """Return the most recently generated schedule."""
    row = tracker.get_latest_schedule(user_id)
    if not row:
        return {"schedule": None}
    schedule = json.loads(row["schedule_json"])
    # Back-fill schedule_id for schedules generated before this field existed
    schedule.setdefault("schedule_id", row["id"])
    return schedule


@router.patch("/{schedule_id}/complete-task")
def complete_task(schedule_id: int, body: CompleteTaskRequest):
    """Mark a single task as completed (or undo)."""
    row = tracker.get_schedule_by_id(schedule_id)
    if not row:
        raise HTTPException(404, "Schedule not found")
    schedule = json.loads(row["schedule_json"])
    try:
        schedule["days"][body.day_index]["tasks"][body.task_index]["completed"] = body.completed
    except (IndexError, KeyError, TypeError):
        raise HTTPException(400, "Invalid day_index or task_index")
    tracker.update_schedule_json(schedule_id, json.dumps(schedule))
    return {"ok": True, "completed": body.completed}


@router.put("/{schedule_id}")
def update_schedule(schedule_id: int, body: UpdateScheduleRequest):
    """Save user-edited schedule (changed durations, reordered tasks, etc.)."""
    row = tracker.get_schedule_by_id(schedule_id)
    if not row:
        raise HTTPException(404, "Schedule not found")
    # Preserve the original schedule_id inside the JSON
    body.schedule["schedule_id"] = schedule_id
    tracker.update_schedule_json(schedule_id, json.dumps(body.schedule))
    return body.schedule


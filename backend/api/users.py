"""Users API — create, list, update learning style."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from database import tracker

router = APIRouter(prefix="/users", tags=["users"])


class CreateUserRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    learning_style: str = "simple"
    avatar_color: str = "#6366F1"


class UpdateStyleRequest(BaseModel):
    learning_style: str


@router.post("/", status_code=201)
def create_user(body: CreateUserRequest):
    existing = tracker.get_user_by_name(body.name)
    if existing:
        return existing.__dict__
    user = tracker.create_user(body.name, body.learning_style, body.avatar_color)
    return user.__dict__


@router.get("/")
def list_users():
    users = tracker.list_users()
    return [u.__dict__ for u in users]


@router.get("/{user_id}")
def get_user(user_id: int):
    user = tracker.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user.__dict__


@router.patch("/{user_id}/style")
def update_style(user_id: int, body: UpdateStyleRequest):
    valid = {"simple", "technical", "visual", "auditory", "kinesthetic"}
    if body.learning_style not in valid:
        raise HTTPException(400, f"learning_style must be one of {valid}")
    tracker.update_user_style(user_id, body.learning_style)
    return {"status": "ok"}

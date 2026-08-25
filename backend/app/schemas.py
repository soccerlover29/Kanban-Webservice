from datetime import datetime

from pydantic import BaseModel

from app.models import TaskStatus


class TaskCreate(BaseModel):
    title: str
    status: TaskStatus = TaskStatus.todo
    blocked_reason: str | None = None
    order: int = 0


class TaskUpdate(BaseModel):
    title: str | None = None
    status: TaskStatus | None = None
    blocked_reason: str | None = None
    order: int | None = None


class TaskPublic(BaseModel):
    id: str
    title: str
    status: TaskStatus
    blocked_reason: str | None
    order: int
    created_at: datetime

    class Config:
        from_attributes = True

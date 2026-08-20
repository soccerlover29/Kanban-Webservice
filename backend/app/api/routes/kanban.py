import uuid
from typing import Any

from fastapi import APIRouter, HTTPException

from app.api.deps import SessionDep
from app.crud import create_task, delete_task, get_task, get_tasks, update_task
from app.models import Message, TaskCreate, TaskPublic, TaskStatus, TasksPublic, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("/", response_model=TasksPublic)
def read_tasks(
    session: SessionDep,
    status: TaskStatus | None = None,
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Retrieve tasks, optionally filtered by status.
    """
    tasks = get_tasks(session=session, status=status, skip=skip, limit=limit)
    tasks_public = [TaskPublic.model_validate(t) for t in tasks]
    return TasksPublic(data=tasks_public, count=len(tasks_public))


@router.post("/", response_model=TaskPublic)
def create_new_task(session: SessionDep, task_in: TaskCreate) -> Any:
    """
    Create a new Kanban task.
    """
    task = create_task(session=session, task_in=task_in)
    return task


@router.get("/{id}", response_model=TaskPublic)
def read_task(session: SessionDep, id: uuid.UUID) -> Any:
    """
    Get task by ID.
    """
    task = get_task(session=session, task_id=id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/{id}", response_model=TaskPublic)
def update_existing_task(session: SessionDep, id: uuid.UUID, task_in: TaskUpdate) -> Any:
    """
    Update a task.
    """
    task = get_task(session=session, task_id=id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    updated = update_task(session=session, db_task=task, task_in=task_in)
    return updated


@router.delete("/{id}", response_model=Message)
def delete_existing_task(session: SessionDep, id: uuid.UUID) -> Message:
    """
    Delete a task.
    """
    task = get_task(session=session, task_id=id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    delete_task(session=session, db_task=task)
    return Message(message="Task deleted successfully")

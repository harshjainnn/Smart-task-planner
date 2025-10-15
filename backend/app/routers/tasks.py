from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.database import get_db
from backend.app.schemas import Task, TaskCreate, TaskUpdate, TaskDependency
from backend.app.services import TaskService
from backend.app.auth import get_current_active_user
from backend.app.models import User

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("/{task_id}", response_model=Task)
async def get_task(
    task_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get a specific task"""
    task_service = TaskService(db)
    task = task_service.get_task(task_id, current_user.id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/{task_id}", response_model=Task)
async def update_task(
    task_id: int,
    task_data: TaskUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update a task"""
    task_service = TaskService(db)
    task = task_service.update_task(task_id, current_user.id, task_data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/{task_id}")
async def delete_task(
    task_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Delete a task"""
    task_service = TaskService(db)
    success = task_service.delete_task(task_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully"}


@router.get("/{task_id}/dependencies", response_model=List[TaskDependency])
async def get_task_dependencies(
    task_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get task dependencies"""
    task_service = TaskService(db)
    dependencies = task_service.get_task_dependencies(task_id, current_user.id)
    return dependencies


@router.post("/{task_id}/dependencies", response_model=TaskDependency)
async def add_task_dependency(
    task_id: int,
    depends_on_task_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Add a task dependency"""
    task_service = TaskService(db)
    dependency = task_service.add_task_dependency(task_id, depends_on_task_id, current_user.id)
    if not dependency:
        raise HTTPException(status_code=400, detail="Failed to create dependency")
    return dependency


from backend.app.schemas import Task, TaskCreate, TaskUpdate, TaskDependency, TaskStatusUpdate

from backend.app.services import TaskService, ProjectService
from backend.app.models import User, TaskStatus

@router.put("/{task_id}/status", response_model=Task)
async def update_task_status(
    task_id: int,
    status_update: TaskStatusUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update task status and project progress"""
    task_service = TaskService(db)
    task = task_service.get_task(task_id, current_user.id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Update task status and completion percentage
    task.status = status_update.status
    if status_update.status == TaskStatus.COMPLETED:
        task.completion_percentage = 100
    elif task.completion_percentage == 100 and status_update.status != TaskStatus.COMPLETED:
        task.completion_percentage = 0
        
    db.commit()
    db.refresh(task)

    # Update project progress
    project_service = ProjectService(db)
    project_service.update_project_progress(task.project_id, current_user.id)

    return task


@router.put("/{task_id}/progress")
async def update_task_progress(
    task_id: int,
    completion_percentage: float,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update task completion percentage"""
    task_service = TaskService(db)
    task = task_service.get_task(task_id, current_user.id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if not 0 <= completion_percentage <= 100:
        raise HTTPException(status_code=400, detail="Completion percentage must be between 0 and 100")
    
    task.completion_percentage = completion_percentage
    
    # Auto-update status based on completion percentage
    if completion_percentage == 100:
        task.status = "completed"
    elif completion_percentage > 0:
        task.status = "in_progress"
    else:
        task.status = "pending"
    
    db.commit()
    db.refresh(task)
    
    return {"message": f"Task progress updated to {completion_percentage}%", "task": task}




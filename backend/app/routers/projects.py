from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from backend.app.database import get_db
from backend.app.schemas import (
    Project, ProjectCreate, ProjectUpdate, Task, TaskCreate, TaskUpdate,
    GoalAnalysisRequest, GoalAnalysisResponse
)
from backend.app.services import ProjectService, TaskService, AnalyticsService
from backend.app.auth import get_current_active_user
from backend.app.models import User

router = APIRouter(prefix="/projects", tags=["projects"])

@router.post("/", response_model=Project)
async def create_project(
    project_data: ProjectCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Create a new project"""
    project_service = ProjectService(db)
    project = project_service.create_project(project_data, current_user.id)
    return project


@router.get("/", response_model=List[Project])
async def get_user_projects(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get all projects for the current user"""
    project_service = ProjectService(db)
    projects = project_service.get_user_projects(current_user.id, skip, limit)
    return projects


@router.get("/{project_id}", response_model=Project)
async def get_project(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get a specific project"""
    project_service = ProjectService(db)
    project = project_service.get_project(project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/{project_id}", response_model=Project)
async def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update a project"""
    project_service = ProjectService(db)
    project = project_service.update_project(project_id, current_user.id, project_data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/{project_id}")
async def delete_project(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Delete a project"""
    project_service = ProjectService(db)
    success = project_service.delete_project(project_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"message": "Project deleted successfully"}


@router.post("/analyze-goal", response_model=GoalAnalysisResponse)
async def analyze_goal(
    goal_request: GoalAnalysisRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Analyze a goal and generate a project with tasks"""
    project_service = ProjectService(db)
    
    try:
        result = await project_service.analyze_goal(
            goal=goal_request.goal,
            user_id=current_user.id,
            context=goal_request.context,
            constraints=goal_request.constraints,
            preferences=goal_request.preferences
        )
        
        return GoalAnalysisResponse(
            project=result["project"],
            tasks=result["tasks"],
            analysis=result["analysis"],
            timeline_summary=result["timeline_summary"],
            risk_assessment=result["risk_assessment"],
            recommendations=result["recommendations"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Goal analysis failed: {str(e)}")


@router.get("/{project_id}/tasks", response_model=List[Task])
async def get_project_tasks(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get all tasks for a project"""
    task_service = TaskService(db)
    tasks = task_service.get_project_tasks(project_id, current_user.id)
    return tasks


@router.post("/{project_id}/tasks", response_model=Task)
async def create_task(
    project_id: int,
    task_data: TaskCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Create a new task for a project"""
    task_service = TaskService(db)
    
    # Set project_id from URL parameter
    task_data.project_id = project_id
    
    try:
        task = task_service.create_task(task_data, current_user.id)
        return task
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{project_id}/analytics")
async def get_project_analytics(
    project_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get project analytics and metrics"""
    analytics_service = AnalyticsService(db)
    analytics = analytics_service.get_project_analytics(project_id, current_user.id)
    if not analytics:
        raise HTTPException(status_code=404, detail="Project not found")
    return analytics




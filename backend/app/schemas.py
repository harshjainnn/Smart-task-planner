from pydantic import BaseModel, EmailStr, validator
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
from backend.app.models import TaskStatus, TaskPriority, UserRole


class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: Optional[str] = None


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    full_name: Optional[str] = None
    is_active: Optional[bool] = None


class User(UserBase):
    id: int
    role: UserRole
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TaskDependencyBase(BaseModel):
    depends_on_task_id: int
    dependency_type: str = "finish_to_start"
    lag_days: int = 0


class TaskDependencyCreate(TaskDependencyBase):
    pass


class TaskDependency(TaskDependencyBase):
    id: int
    task_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class TaskAssignmentBase(BaseModel):
    user_id: int
    is_primary: bool = False


class TaskAssignmentCreate(TaskAssignmentBase):
    pass


class TaskAssignment(TaskAssignmentBase):
    id: int
    task_id: int
    assigned_at: datetime

    class Config:
        from_attributes = True


class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.PENDING
    priority: TaskPriority = TaskPriority.MEDIUM
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    estimated_hours: Optional[float] = None
    parent_task_id: Optional[int] = None


class TaskCreate(TaskBase):
    project_id: int
    assignments: Optional[List[TaskAssignmentCreate]] = []
    dependencies: Optional[List[TaskDependencyCreate]] = []


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    completion_percentage: Optional[float] = None
    parent_task_id: Optional[int] = None


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


class Task(TaskBase):
    id: int
    project_id: int
    actual_hours: Optional[float] = None
    completion_percentage: float = 0.0
    created_at: datetime
    updated_at: Optional[datetime] = None
    assignments: List[TaskAssignment] = []
    dependencies: List[TaskDependency] = []
    subtasks: List["Task"] = []

    class Config:
        from_attributes = True


class ProjectBase(BaseModel):
    title: str
    description: Optional[str] = None
    goal: str
    priority: TaskPriority = TaskPriority.MEDIUM
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    estimated_duration_days: Optional[int] = None


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    goal: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    estimated_duration_days: Optional[int] = None
    actual_duration_days: Optional[int] = None
    completion_percentage: Optional[float] = None


class Project(ProjectBase):
    id: int
    status: TaskStatus
    actual_duration_days: Optional[int] = None
    completion_percentage: float = 0.0
    owner_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    tasks: List[Task] = []
    owner: User

    class Config:
        from_attributes = True


class LLMAnalysisBase(BaseModel):
    analysis_type: str
    input_prompt: str
    llm_response: str
    model_used: str
    tokens_used: Optional[int] = None
    processing_time_seconds: Optional[float] = None
    confidence_score: Optional[float] = None


class LLMAnalysisCreate(LLMAnalysisBase):
    project_id: int


class LLMAnalysis(LLMAnalysisBase):
    id: int
    project_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class GoalAnalysisRequest(BaseModel):
    goal: str
    context: Optional[Dict[str, Any]] = None
    constraints: Optional[Dict[str, Any]] = None
    preferences: Optional[Dict[str, Any]] = None


class GoalAnalysisResponse(BaseModel):
    project: Project
    tasks: List[Task]
    analysis: LLMAnalysis
    timeline_summary: Dict[str, Any]
    risk_assessment: Dict[str, Any]
    recommendations: List[str]


class ProjectTemplateBase(BaseModel):
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    template_data: Dict[str, Any]
    is_public: bool = True


class ProjectTemplateCreate(ProjectTemplateBase):
    pass


class ProjectTemplate(ProjectTemplateBase):
    id: int
    created_by: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TimeTrackingBase(BaseModel):
    task_id: int
    start_time: datetime
    end_time: Optional[datetime] = None
    description: Optional[str] = None


class TimeTrackingCreate(TimeTrackingBase):
    pass


class TimeTracking(TimeTrackingBase):
    id: int
    user_id: int
    duration_minutes: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None


class UserLogin(BaseModel):
    username: str
    password: str


class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str


# Update forward references
Task.model_rebuild()




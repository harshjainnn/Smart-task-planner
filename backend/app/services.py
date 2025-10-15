from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
from backend.app.models import (
    User, Project, Task, TaskAssignment, TaskDependency, 
    LLMAnalysis, ProjectTemplate, TimeTracking,
    TaskStatus, TaskPriority
)
from backend.app.schemas import (
    ProjectCreate, ProjectUpdate, TaskCreate, TaskUpdate,
    UserCreate, UserUpdate, LLMAnalysisCreate,
    ProjectTemplateCreate, TimeTrackingCreate
)
from backend.app.auth import get_password_hash, verify_password
from backend.app.llm_service import LLMService
import json


class UserService:
    def __init__(self, db: Session):
        self.db = db
    
    def create_user(self, user_data: UserCreate) -> User:
        """Create a new user"""
        hashed_password = get_password_hash(user_data.password)
        db_user = User(
            email=user_data.email,
            username=user_data.username,
            hashed_password=hashed_password,
            full_name=user_data.full_name
        )
        self.db.add(db_user)
        self.db.commit()
        self.db.refresh(db_user)
        return db_user
    
    def get_user(self, user_id: int) -> Optional[User]:
        """Get user by ID"""
        return self.db.query(User).filter(User.id == user_id).first()
    
    def get_user_by_username(self, username: str) -> Optional[User]:
        """Get user by username"""
        return self.db.query(User).filter(User.username == username).first()
    
    def update_user(self, user_id: int, user_data: UserUpdate) -> Optional[User]:
        """Update user information"""
        user = self.get_user(user_id)
        if not user:
            return None
        
        update_data = user_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(user, field, value)
        
        self.db.commit()
        self.db.refresh(user)
        return user

    def change_password(self, user_id: int, current_password: str, new_password: str) -> bool:
        """Change user's password"""
        user = self.get_user(user_id)
        if not user:
            return False

        if not verify_password(current_password, user.hashed_password):
            return False

        user.hashed_password = get_password_hash(new_password)
        self.db.commit()
        return True


class ProjectService:
    def __init__(self, db: Session):
        self.db = db
        self.llm_service = LLMService()
    
    def create_project(self, project_data: ProjectCreate, owner_id: int) -> Project:
        """Create a new project"""
        db_project = Project(
            **project_data.dict(),
            owner_id=owner_id
        )
        self.db.add(db_project)
        self.db.commit()
        self.db.refresh(db_project)
        return db_project
    
    def get_project(self, project_id: int, user_id: int) -> Optional[Project]:
        """Get project by ID (with ownership check)"""
        return self.db.query(Project).filter(
            and_(Project.id == project_id, Project.owner_id == user_id)
        ).first()
    
    def get_user_projects(self, user_id: int, skip: int = 0, limit: int = 100) -> List[Project]:
        """Get all projects for a user"""
        return self.db.query(Project).filter(
            Project.owner_id == user_id
        ).offset(skip).limit(limit).all()
    
    def update_project(self, project_id: int, user_id: int, project_data: ProjectUpdate) -> Optional[Project]:
        """Update project"""
        project = self.get_project(project_id, user_id)
        if not project:
            return None
        
        update_data = project_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(project, field, value)
        
        self.db.commit()
        self.db.refresh(project)
        return project
    
    def delete_project(self, project_id: int, user_id: int) -> bool:
        """Delete project"""
        project = self.get_project(project_id, user_id)
        if not project:
            return False
        
        self.db.delete(project)
        self.db.commit()
        return True

    def update_project_progress(self, project_id: int, user_id: int) -> Optional[Project]:
        """Recalculate project completion percentage and status"""
        project = self.get_project(project_id, user_id)
        if not project:
            return None

        tasks = self.db.query(Task).filter(Task.project_id == project_id).all()
        if not tasks:
            project.completion_percentage = 0
            project.status = TaskStatus.PENDING
            self.db.commit()
            self.db.refresh(project)
            return project

        total_tasks = len(tasks)
        completed_tasks = len([t for t in tasks if t.status == TaskStatus.COMPLETED])
        
        completion_percentage = (completed_tasks / total_tasks) * 100 if total_tasks > 0 else 0
        project.completion_percentage = completion_percentage

        if completion_percentage == 100:
            project.status = TaskStatus.COMPLETED
        elif completion_percentage > 0:
            project.status = TaskStatus.IN_PROGRESS
        else:
            project.status = TaskStatus.PENDING
            
        self.db.commit()
        self.db.refresh(project)
        return project
    
    async def analyze_goal(self, goal: str, user_id: int, context: Optional[Dict] = None,
                          constraints: Optional[Dict] = None, preferences: Optional[Dict] = None) -> Dict[str, Any]:
        """Analyze goal and create project with tasks"""
        # Get LLM analysis
        analysis_result = await self.llm_service.analyze_goal(goal, context, constraints, preferences)
        
        # Create project
        project_data = analysis_result["project_data"]
        project = Project(
            title=project_data.get("title", "Generated Project"),
            description=project_data.get("description", ""),
            goal=goal,
            priority=TaskPriority(project_data.get("priority", "medium")),
            estimated_duration_days=project_data.get("estimated_duration_days", 30),
            start_date=datetime.fromisoformat(project_data.get("start_date", datetime.now().isoformat())) if project_data.get("start_date") else None,
            end_date=datetime.fromisoformat(project_data.get("end_date", (datetime.now() + timedelta(days=30)).isoformat())) if project_data.get("end_date") else None,
            owner_id=user_id
        )
        self.db.add(project)
        self.db.commit()
        self.db.refresh(project)
        
        # Create tasks
        tasks_data = analysis_result["tasks_data"]
        created_tasks = []
        for task_data in tasks_data:
            task = Task(
                title=task_data.get("title", "Untitled Task"),
                description=task_data.get("description", ""),
                priority=TaskPriority(task_data.get("priority", "medium")),
                estimated_hours=task_data.get("estimated_hours", 8.0),
                start_date=datetime.fromisoformat(task_data.get("start_date", datetime.now().isoformat())) if task_data.get("start_date") else None,
                end_date=datetime.fromisoformat(task_data.get("end_date", (datetime.now() + timedelta(days=1)).isoformat())) if task_data.get("end_date") else None,
                project_id=project.id
            )
            self.db.add(task)
            self.db.commit()
            self.db.refresh(task)
            created_tasks.append(task)
        
        # Create task dependencies
        for i, task_data in enumerate(tasks_data):
            if task_data.get("dependencies"):
                for dep_task_id in task_data["dependencies"]:
                    if 0 <= dep_task_id < len(created_tasks):
                        # Check for direct reciprocal dependency
                        reverse_dependency_exists = self.db.query(TaskDependency).filter(
                            TaskDependency.task_id == created_tasks[dep_task_id].id,
                            TaskDependency.depends_on_task_id == created_tasks[i].id
                        ).first()

                        if not reverse_dependency_exists:
                            dependency = TaskDependency(
                                task_id=created_tasks[i].id,
                                depends_on_task_id=created_tasks[dep_task_id].id
                            )
                            self.db.add(dependency)
        
        # Create LLM analysis record
        analysis_record = LLMAnalysis(
            project_id=project.id,
            **analysis_result["analysis"]
        )
        self.db.add(analysis_record)
        self.db.commit()
        
        return {
            "project": project,
            "tasks": created_tasks,
            "analysis": analysis_record,
            "timeline_summary": analysis_result["timeline_summary"],
            "risk_assessment": analysis_result["risk_assessment"],
            "recommendations": analysis_result["recommendations"]
        }


class TaskService:
    def __init__(self, db: Session):
        self.db = db
    
    def create_task(self, task_data: TaskCreate, user_id: int) -> Task:
        """Create a new task"""
        # Verify project ownership
        project = self.db.query(Project).filter(
            and_(Project.id == task_data.project_id, Project.owner_id == user_id)
        ).first()
        if not project:
            raise ValueError("Project not found or access denied")
        
        db_task = Task(**task_data.dict())
        self.db.add(db_task)
        self.db.commit()
        self.db.refresh(db_task)
        
        # Create task assignments
        if task_data.assignments:
            for assignment_data in task_data.assignments:
                assignment = TaskAssignment(
                    task_id=db_task.id,
                    **assignment_data.dict()
                )
                self.db.add(assignment)
        
        # Create task dependencies
        if task_data.dependencies:
            for dependency_data in task_data.dependencies:
                dependency = TaskDependency(
                    task_id=db_task.id,
                    **dependency_data.dict()
                )
                self.db.add(dependency)
        
        self.db.commit()
        return db_task
    
    def get_task(self, task_id: int, user_id: int) -> Optional[Task]:
        """Get task by ID (with project ownership check)"""
        return self.db.query(Task).join(Project).filter(
            and_(Task.id == task_id, Project.owner_id == user_id)
        ).first()
    
    def get_project_tasks(self, project_id: int, user_id: int) -> List[Task]:
        """Get all tasks for a project"""
        return self.db.query(Task).join(Project).filter(
            and_(Task.project_id == project_id, Project.owner_id == user_id)
        ).all()
    
    def update_task(self, task_id: int, user_id: int, task_data: TaskUpdate) -> Optional[Task]:
        """Update task"""
        task = self.get_task(task_id, user_id)
        if not task:
            return None
        
        update_data = task_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(task, field, value)
        
        self.db.commit()
        self.db.refresh(task)
        return task
    
    def delete_task(self, task_id: int, user_id: int) -> bool:
        """Delete task"""
        task = self.get_task(task_id, user_id)
        if not task:
            return False
        
        self.db.delete(task)
        self.db.commit()
        return True
    
    def get_task_dependencies(self, task_id: int, user_id: int) -> List[TaskDependency]:
        """Get task dependencies"""
        task = self.get_task(task_id, user_id)
        if not task:
            return []
        
        return self.db.query(TaskDependency).filter(
            TaskDependency.task_id == task_id
        ).all()
    
    def add_task_dependency(self, task_id: int, depends_on_task_id: int, user_id: int) -> Optional[TaskDependency]:
        """Add task dependency"""
        # Verify both tasks belong to user
        task = self.get_task(task_id, user_id)
        depends_on_task = self.get_task(depends_on_task_id, user_id)
        
        if not task or not depends_on_task:
            return None
        
        dependency = TaskDependency(
            task_id=task_id,
            depends_on_task_id=depends_on_task_id
        )
        self.db.add(dependency)
        self.db.commit()
        self.db.refresh(dependency)
        return dependency


class AnalyticsService:
    def __init__(self, db: Session):
        self.db = db
    
    def get_project_analytics(self, project_id: int, user_id: int) -> Dict[str, Any]:
        """Get comprehensive project analytics"""
        project = self.db.query(Project).filter(
            and_(Project.id == project_id, Project.owner_id == user_id)
        ).first()
        
        if not project:
            return {}
        
        tasks = self.db.query(Task).filter(Task.project_id == project_id).all()
        
        # Calculate metrics
        total_tasks = len(tasks)
        completed_tasks = len([t for t in tasks if t.status == TaskStatus.COMPLETED])
        in_progress_tasks = len([t for t in tasks if t.status == TaskStatus.IN_PROGRESS])
        blocked_tasks = len([t for t in tasks if t.status == TaskStatus.BLOCKED])
        
        total_estimated_hours = sum(t.estimated_hours or 0 for t in tasks)
        total_actual_hours = sum(t.actual_hours or 0 for t in tasks)
        
        # Timeline analysis
        if tasks:
            earliest_start = min(t.start_date for t in tasks if t.start_date)
            latest_end = max(t.end_date for t in tasks if t.end_date)
        else:
            earliest_start = latest_end = None
        
        return {
            "project_id": project_id,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "in_progress_tasks": in_progress_tasks,
            "blocked_tasks": blocked_tasks,
            "completion_percentage": (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0,
            "total_estimated_hours": total_estimated_hours,
            "total_actual_hours": total_actual_hours,
            "efficiency_ratio": (total_actual_hours / total_estimated_hours) if total_estimated_hours > 0 else 0,
            "timeline": {
                "earliest_start": earliest_start.isoformat() if earliest_start else None,
                "latest_end": latest_end.isoformat() if latest_end else None,
                "duration_days": (latest_end - earliest_start).days if earliest_start and latest_end else None
            }
        }
    
    def get_user_analytics(self, user_id: int) -> Dict[str, Any]:
        """Get user analytics across all projects"""
        projects = self.db.query(Project).filter(Project.owner_id == user_id).all()
        
        total_projects = len(projects)
        active_projects = len([p for p in projects if p.status == TaskStatus.IN_PROGRESS])
        completed_projects = len([p for p in projects if p.status == TaskStatus.COMPLETED])
        
        all_tasks = []
        for project in projects:
            all_tasks.extend(self.db.query(Task).filter(Task.project_id == project.id).all())
        
        total_tasks = len(all_tasks)
        completed_tasks = len([t for t in all_tasks if t.status == TaskStatus.COMPLETED])
        
        return {
            "user_id": user_id,
            "total_projects": total_projects,
            "active_projects": active_projects,
            "completed_projects": completed_projects,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "overall_completion_rate": (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
        }




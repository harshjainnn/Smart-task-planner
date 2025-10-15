from celery import shared_task
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
from backend.app.models import User, Project, Task, LLMAnalysis
from backend.app.database import Base

load_dotenv()

# Create database engine for Celery tasks
engine = create_engine(os.getenv("DATABASE_URL", "sqlite:///./smart_task_planner.db"))
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@shared_task
def cleanup_old_sessions():
    """Clean up old sessions and temporary data"""
    db = SessionLocal()
    try:
        # Clean up old LLM analyses (older than 30 days)
        cutoff_date = datetime.utcnow() - timedelta(days=30)
        old_analyses = db.query(LLMAnalysis).filter(
            LLMAnalysis.created_at < cutoff_date
        ).all()
        
        for analysis in old_analyses:
            db.delete(analysis)
        
        db.commit()
        return f"Cleaned up {len(old_analyses)} old analyses"
    except Exception as e:
        db.rollback()
        return f"Error cleaning up sessions: {str(e)}"
    finally:
        db.close()


@shared_task
def update_project_metrics():
    """Update project completion metrics and statistics"""
    db = SessionLocal()
    try:
        projects = db.query(Project).all()
        updated_count = 0
        
        for project in projects:
            # Calculate completion percentage based on tasks
            tasks = db.query(Task).filter(Task.project_id == project.id).all()
            if tasks:
                total_tasks = len(tasks)
                completed_tasks = len([t for t in tasks if t.status == "completed"])
                completion_percentage = (completed_tasks / total_tasks) * 100
                
                # Update project completion percentage
                project.completion_percentage = completion_percentage
                
                # Update project status based on completion
                if completion_percentage == 100:
                    project.status = "completed"
                elif completion_percentage > 0:
                    project.status = "in_progress"
                else:
                    project.status = "pending"
                
                updated_count += 1
        
        db.commit()
        return f"Updated metrics for {updated_count} projects"
    except Exception as e:
        db.rollback()
        return f"Error updating project metrics: {str(e)}"
    finally:
        db.close()


@shared_task
def send_reminder_notifications():
    """Send reminder notifications for overdue tasks"""
    db = SessionLocal()
    try:
        # Find overdue tasks
        overdue_tasks = db.query(Task).filter(
            Task.end_date < datetime.utcnow(),
            Task.status.in_(["pending", "in_progress"])
        ).all()
        
        # Find tasks due soon (within 24 hours)
        soon_due = datetime.utcnow() + timedelta(hours=24)
        due_soon_tasks = db.query(Task).filter(
            Task.end_date <= soon_due,
            Task.end_date > datetime.utcnow(),
            Task.status.in_(["pending", "in_progress"])
        ).all()
        
        # In a real implementation, you would send emails/notifications here
        # For now, we'll just log the results
        overdue_count = len(overdue_tasks)
        due_soon_count = len(due_soon_tasks)
        
        return f"Found {overdue_count} overdue tasks and {due_soon_count} tasks due soon"
    except Exception as e:
        return f"Error sending reminder notifications: {str(e)}"
    finally:
        db.close()


@shared_task
def analyze_goal_background(goal: str, user_id: int, context: dict = None):
    """Background task for goal analysis"""
    from backend.app.llm_service import LLMService
    from backend.app.services import ProjectService
    
    db = SessionLocal()
    try:
        llm_service = LLMService()
        project_service = ProjectService(db)
        
        # Perform goal analysis
        result = await llm_service.analyze_goal(goal, context)
        
        # Create project and tasks
        project_result = await project_service.analyze_goal(
            goal=goal,
            user_id=user_id,
            context=context
        )
        
        return {
            "status": "completed",
            "project_id": project_result["project"].id,
            "tasks_created": len(project_result["tasks"])
        }
    except Exception as e:
        return {
            "status": "failed",
            "error": str(e)
        }
    finally:
        db.close()


@shared_task
def optimize_project_timeline(project_id: int):
    """Optimize project timeline using AI analysis"""
    from backend.app.llm_service import LLMService
    
    db = SessionLocal()
    try:
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            return {"status": "failed", "error": "Project not found"}
        
        tasks = db.query(Task).filter(Task.project_id == project_id).all()
        task_data = [
            {
                "id": task.id,
                "title": task.title,
                "estimated_hours": task.estimated_hours,
                "start_date": task.start_date.isoformat() if task.start_date else None,
                "end_date": task.end_date.isoformat() if task.end_date else None,
                "status": task.status
            }
            for task in tasks
        ]
        
        llm_service = LLMService()
        optimization_result = await llm_service.optimize_timeline(project_id, task_data)
        
        return {
            "status": "completed",
            "optimizations": optimization_result.get("optimizations", []),
            "critical_path": optimization_result.get("critical_path_analysis", {})
        }
    except Exception as e:
        return {
            "status": "failed",
            "error": str(e)
        }
    finally:
        db.close()


@shared_task
def generate_project_report(project_id: int):
    """Generate comprehensive project report"""
    db = SessionLocal()
    try:
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            return {"status": "failed", "error": "Project not found"}
        
        tasks = db.query(Task).filter(Task.project_id == project_id).all()
        
        # Calculate project metrics
        total_tasks = len(tasks)
        completed_tasks = len([t for t in tasks if t.status == "completed"])
        in_progress_tasks = len([t for t in tasks if t.status == "in_progress"])
        blocked_tasks = len([t for t in tasks if t.status == "blocked"])
        
        total_estimated_hours = sum(task.estimated_hours or 0 for task in tasks)
        total_actual_hours = sum(task.actual_hours or 0 for task in tasks)
        
        # Generate report data
        report_data = {
            "project_id": project_id,
            "project_title": project.title,
            "generated_at": datetime.utcnow().isoformat(),
            "metrics": {
                "total_tasks": total_tasks,
                "completed_tasks": completed_tasks,
                "in_progress_tasks": in_progress_tasks,
                "blocked_tasks": blocked_tasks,
                "completion_percentage": (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0,
                "total_estimated_hours": total_estimated_hours,
                "total_actual_hours": total_actual_hours,
                "efficiency_ratio": (total_actual_hours / total_estimated_hours) if total_estimated_hours > 0 else 0
            },
            "tasks": [
                {
                    "id": task.id,
                    "title": task.title,
                    "status": task.status,
                    "priority": task.priority,
                    "completion_percentage": task.completion_percentage,
                    "estimated_hours": task.estimated_hours,
                    "actual_hours": task.actual_hours
                }
                for task in tasks
            ]
        }
        
        return {
            "status": "completed",
            "report": report_data
        }
    except Exception as e:
        return {
            "status": "failed",
            "error": str(e)
        }
    finally:
        db.close()



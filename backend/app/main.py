from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
import os
from dotenv import load_dotenv

from backend.app.database import get_db, engine, Base
from backend.app.routers import auth, projects, tasks
from backend.app.models import User, Project, Task, TaskAssignment, TaskDependency, LLMAnalysis, ProjectTemplate, TimeTracking

# Load environment variables
load_dotenv()

# Create database tables
Base.metadata.create_all(bind=engine)

# Initialize FastAPI app
app = FastAPI(
    title="Smart Task Planner API",
    description="An intelligent system that breaks down goals into actionable tasks with realistic timelines and dependencies",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:8080").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(tasks.router)


@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "message": "Smart Task Planner API",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc",
        "endpoints": {
            "auth": "/auth",
            "projects": "/projects",
            "tasks": "/tasks"
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "message": "Smart Task Planner API is running"}


@app.get("/stats")
async def get_stats(db: Session = Depends(get_db)):
    """Get basic API statistics"""
    try:
        total_users = db.query(User).count()
        total_projects = db.query(Project).count()
        total_tasks = db.query(Task).count()
        total_analyses = db.query(LLMAnalysis).count()
        
        return {
            "total_users": total_users,
            "total_projects": total_projects,
            "total_tasks": total_tasks,
            "total_analyses": total_analyses,
            "status": "operational"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get stats: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)




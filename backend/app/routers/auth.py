from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta
from backend.app.database import get_db
from backend.app.schemas import User, UserCreate, Token, UserLogin
from backend.app.auth import authenticate_user, create_access_token, get_current_active_user
from backend.app.services import UserService
from backend.app.models import User as UserModel

router = APIRouter(prefix="/auth", tags=["authentication"])

ACCESS_TOKEN_EXPIRE_MINUTES = 30


@router.post("/register", response_model=User)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user"""
    user_service = UserService(db)
    
    # Check if user already exists
    existing_user = user_service.get_user_by_username(user_data.username)
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Username already registered"
        )
    
    # Check if email already exists
    existing_email = db.query(UserModel).filter(UserModel.email == user_data.email).first()
    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )
    
    # Create new user
    user = user_service.create_user(user_data)
    return user


@router.post("/login", response_model=Token)
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """Login and get access token"""
    user = authenticate_user(db, user_data.username, user_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=User)
async def read_users_me(current_user: UserModel = Depends(get_current_active_user)):
    """Get current user information"""
    return current_user


from backend.app.schemas import User, UserCreate, Token, UserLogin, PasswordUpdate


@router.put("/me", response_model=User)
async def update_user_profile(
    user_data: dict,
    current_user: UserModel = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update current user profile"""
    user_service = UserService(db)
    
    # Convert dict to UserUpdate schema
    from backend.app.schemas import UserUpdate
    update_data = UserUpdate(**user_data)
    
    updated_user = user_service.update_user(current_user.id, update_data)
    if not updated_user:
        raise HTTPException(status_code=400, detail="Failed to update user")
    
    return updated_user


@router.put("/password")
async def change_password(
    password_data: PasswordUpdate,
    current_user: UserModel = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Change current user's password"""
    user_service = UserService(db)
    success = user_service.change_password(
        current_user.id, password_data.current_password, password_data.new_password
    )
    if not success:
        raise HTTPException(status_code=400, detail="Incorrect current password")
    return {"message": "Password changed successfully"}
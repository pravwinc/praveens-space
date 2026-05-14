from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from datetime import timedelta
from database import get_db
from models import User, AppPermission
from dependencies import verify_password, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES, get_current_user

router = APIRouter()

@router.post("/api/admin/login")
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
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

@router.get("/api/auth/me")
def get_my_info(current_user: User = Depends(get_current_user), db = Depends(get_db)):
    allowed_apps = set()
    if current_user.is_admin:
        allowed_apps.add("*")
    else:
        user_perms = db.query(AppPermission).filter(AppPermission.entity_type == "user", AppPermission.entity_id == current_user.id).all()
        for p in user_perms:
            allowed_apps.add(p.app_name)
        if current_user.groups:
            group_ids = [g.id for g in current_user.groups]
            group_perms = db.query(AppPermission).filter(AppPermission.entity_type == "group", AppPermission.entity_id.in_(group_ids)).all()
            for p in group_perms:
                allowed_apps.add(p.app_name)
                
    return {
        "user_id": current_user.id,
        "username": current_user.username,
        "is_admin": current_user.is_admin,
        "allowed_apps": list(allowed_apps)
    }

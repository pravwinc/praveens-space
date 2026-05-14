from typing import List
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from database import get_db
from models import User, Group, AppPermission
from dependencies import get_current_admin_user, get_password_hash

router = APIRouter()

class UserCreate(BaseModel):
    username: str
    password: str
    is_admin: bool = False

@router.post("/api/admin/users", response_model=dict)
def create_user(user: UserCreate, db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_password = get_password_hash(user.password)
    new_user = User(username=user.username, password_hash=hashed_password, is_admin=user.is_admin)
    db.add(new_user)
    db.commit()
    return {"status": "User created", "id": new_user.id}

@router.get("/api/admin/users")
def get_users(db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    users = db.query(User).all()
    # Serialize securely
    result = []
    for u in users:
        group_names = [g.name for g in u.groups]
        result.append({
            "id": u.id, "username": u.username, "is_admin": u.is_admin, "groups": group_names
        })
    return result

@router.delete("/api/admin/users/{user_id}")
def delete_user(user_id: int, db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    if db_user.username == "admin":
        raise HTTPException(status_code=400, detail="Cannot delete super admin")
    db.delete(db_user)
    db.commit()
    return {"status": "User deleted"}

class GroupCreate(BaseModel):
    name: str

@router.get("/api/admin/groups")
def get_groups(db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    groups = db.query(Group).all()
    return [{"id": g.id, "name": g.name} for g in groups]

@router.post("/api/admin/groups")
def create_group(group: GroupCreate, db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    db_group = db.query(Group).filter(Group.name == group.name).first()
    if db_group:
         raise HTTPException(status_code=400, detail="Group already exists")
         
    new_group = Group(name=group.name)
    db.add(new_group)
    db.commit()
    return {"status": "Group created"}

@router.delete("/api/admin/groups/{group_id}")
def delete_group(group_id: int, db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    group = db.query(Group).filter(Group.id == group_id).first()
    if not group:
         raise HTTPException(status_code=404, detail="Group not found")
    db.delete(group)
    db.commit()
    return {"status": "Group deleted"}

class AssignGroup(BaseModel):
    group_ids: List[int]

@router.post("/api/admin/users/{user_id}/groups")
def assign_groups_to_user(user_id: int, payload: AssignGroup, db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    groups = db.query(Group).filter(Group.id.in_(payload.group_ids)).all()
    user.groups = groups
    db.commit()
    return {"status": f"Assigned {len(groups)} groups to user"}

# Permissions
class PermissionCreate(BaseModel):
    entity_type: str # 'user' or 'group'
    entity_id: int
    app_name: str
    
@router.get("/api/admin/permissions")
def get_all_permissions(db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    perms = db.query(AppPermission).all()
    return [{"id": p.id, "entity_type": p.entity_type, "entity_id": p.entity_id, "app_name": p.app_name} for p in perms]

@router.post("/api/admin/permissions")
def set_permissions(perms: List[PermissionCreate], db = Depends(get_db), current_admin: User = Depends(get_current_admin_user)):
    db.query(AppPermission).delete()
    for p in perms:
        db.add(AppPermission(entity_type=p.entity_type, entity_id=p.entity_id, app_name=p.app_name))
    db.commit()
    return {"status": "Permissions updated"}

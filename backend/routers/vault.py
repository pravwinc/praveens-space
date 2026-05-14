from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import VaultItem, User
from dependencies import get_current_user

router = APIRouter()

class VaultItemCreate(BaseModel):
    encrypted_data: str

class VaultItemUpdate(BaseModel):
    encrypted_data: str

@router.get("/api/vault")
def get_vault_items(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    items = db.query(VaultItem).filter(VaultItem.user_id == current_user.id).all()
    return [{"id": item.id, "encrypted_data": item.encrypted_data, "created_at": item.created_at, "updated_at": item.updated_at} for item in items]

@router.post("/api/vault")
def create_vault_item(item: VaultItemCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_item = VaultItem(user_id=current_user.id, encrypted_data=item.encrypted_data)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return {"id": db_item.id, "encrypted_data": db_item.encrypted_data, "created_at": db_item.created_at, "updated_at": db_item.updated_at}

@router.put("/api/vault/{item_id}")
def update_vault_item(item_id: int, item: VaultItemUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_item = db.query(VaultItem).filter(VaultItem.id == item_id, VaultItem.user_id == current_user.id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    db_item.encrypted_data = item.encrypted_data
    db.commit()
    db.refresh(db_item)
    return {"id": db_item.id, "encrypted_data": db_item.encrypted_data, "created_at": db_item.created_at, "updated_at": db_item.updated_at}

@router.delete("/api/vault/{item_id}")
def delete_vault_item(item_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_item = db.query(VaultItem).filter(VaultItem.id == item_id, VaultItem.user_id == current_user.id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    db.delete(db_item)
    db.commit()
    return {"status": "success"}

import random
import string
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from sqlalchemy.orm import Session
from database import get_db
from models import QrCode, User
from dependencies import get_current_user
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter()

def generate_short_code(length=6):
    chars = string.ascii_letters + string.digits
    return ''.join(random.choice(chars) for _ in range(length))

class QrCreateRequest(BaseModel):
    target_url: str
    fg_color: str = "#000000"
    bg_color: str = "#ffffff"
    expiry_date: Optional[datetime] = None

class QrResponse(BaseModel):
    id: int
    code: str
    target_url: str
    fg_color: str
    bg_color: str
    expiry_date: Optional[datetime]
    created_at: datetime
    
    class Config:
        from_attributes = True

@router.post("/api/qr", response_model=QrResponse, tags=["qr"])
def create_qr_code(
    req: QrCreateRequest, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    try:
        # Generate unique code
        while True:
            code = generate_short_code()
            if not db.query(QrCode).filter(QrCode.code == code).first():
                break
                
        new_qr = QrCode(
            user_id=current_user.id,
            code=code,
            target_url=req.target_url,
            fg_color=req.fg_color,
            bg_color=req.bg_color,
            expiry_date=req.expiry_date
        )
        db.add(new_qr)
        db.commit()
        db.refresh(new_qr)
        return new_qr
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/api/qr", response_model=List[QrResponse], tags=["qr"])
def get_user_qrs(
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    qrs = db.query(QrCode).filter(QrCode.user_id == current_user.id).order_by(QrCode.created_at.desc()).all()
    return qrs

@router.delete("/api/qr/{qr_id}", tags=["qr"])
def delete_qr_code(
    qr_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    qr = db.query(QrCode).filter(QrCode.id == qr_id, QrCode.user_id == current_user.id).first()
    if not qr:
        raise HTTPException(status_code=404, detail="QR Code not found")
        
    db.delete(qr)
    db.commit()
    return {"message": "Deleted successfully"}

# PUBLIC REDIRECT ENDPOINT
@router.get("/api/q/{code}", tags=["qr_public"])
def handle_qr_redirect(code: str, db: Session = Depends(get_db)):
    qr = db.query(QrCode).filter(QrCode.code == code).first()
    
    if not qr:
        return HTMLResponse(content='''
        <html><body style="font-family:sans-serif;text-align:center;padding:50px;">
        <h2>QR Code Not Found</h2>
        <p>This QR code does not exist or has been deleted.</p>
        </body></html>
        ''', status_code=404)
        
    if qr.expiry_date and qr.expiry_date < datetime.utcnow():
        return HTMLResponse(content='''
        <html><body style="font-family:sans-serif;text-align:center;padding:50px;">
        <h2>QR Code Expired</h2>
        <p>This link has passed its expiration date.</p>
        </body></html>
        ''', status_code=410)
        
    # Valid redirect
    return RedirectResponse(url=qr.target_url, status_code=307)

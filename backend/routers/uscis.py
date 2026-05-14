from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User, UscisCase
from dependencies import get_current_user
from pydantic import BaseModel
from datetime import datetime
import requests
from bs4 import BeautifulSoup
import re

router = APIRouter(prefix="/api/uscis", tags=["uscis"])

class UscisCaseCreate(BaseModel):
    receipt_number: str
    notes: str = ""

class UscisCaseUpdate(BaseModel):
    notes: str = ""

def fetch_uscis_status(receipt_number: str):
    """
    Attempts to scrape the status from the public USCIS case status site.
    Fallback to a mocked or basic message if blocked by Cloudflare or parsing fails.
    """
    url = "https://egov.uscis.gov/casestatus/mycasestatus.do"
    payload = {
        "appReceiptNum": receipt_number,
        "initCaseSearch": "CHECK STATUS"
    }
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
        "Content-Type": "application/x-www-form-urlencoded"
    }
    try:
        response = requests.post(url, data=payload, headers=headers, timeout=10)
        if response.status_code == 200:
            soup = BeautifulSoup(response.text, "html.parser")
            # The structure usually has <div class="rows text-center"><h1>Status Title</h1><p>Description...</p></div>
            status_div = soup.find("div", class_="rows text-center")
            if status_div:
                title = status_div.find("h1")
                desc = status_div.find("p")
                if title and desc:
                    return {
                        "status_title": title.text.strip(),
                        "status_description": desc.text.strip(),
                        "form_type": _extract_form_type(desc.text.strip())
                    }
        # If blocked or structure changed
        return {
            "status_title": "Status Unavailable",
            "status_description": "Could not fetch status from USCIS. The site may be blocking automated requests or the receipt number is invalid.",
            "form_type": "Unknown"
        }
    except Exception as e:
        return {
            "status_title": "Error Fetching",
            "status_description": str(e),
            "form_type": "Unknown"
        }

def _extract_form_type(description: str):
    match = re.search(r"Form (I-\d+[A-Z]*|N-\d+[A-Z]*)", description)
    if match:
        return match.group(1)
    return "Unknown"

@router.get("/")
def get_cases(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    cases = db.query(UscisCase).filter(UscisCase.user_id == current_user.id).order_by(UscisCase.created_at.desc()).all()
    return cases

@router.post("/")
def create_case(case_in: UscisCaseCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not case_in.receipt_number:
        raise HTTPException(status_code=400, detail="Receipt number is required")
        
    existing = db.query(UscisCase).filter(UscisCase.user_id == current_user.id, UscisCase.receipt_number == case_in.receipt_number).first()
    if existing:
        raise HTTPException(status_code=400, detail="Case already tracked")
        
    # Fetch initial status
    status_info = fetch_uscis_status(case_in.receipt_number)
    
    new_case = UscisCase(
        user_id=current_user.id,
        receipt_number=case_in.receipt_number,
        notes=case_in.notes,
        status_title=status_info.get("status_title"),
        status_description=status_info.get("status_description"),
        form_type=status_info.get("form_type"),
        last_checked=datetime.utcnow()
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)
    return new_case

@router.put("/{case_id}")
def update_case(case_id: int, case_in: UscisCaseUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_case = db.query(UscisCase).filter(UscisCase.id == case_id, UscisCase.user_id == current_user.id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    if case_in.notes is not None:
        db_case.notes = case_in.notes
        
    db.commit()
    db.refresh(db_case)
    return db_case

@router.post("/{case_id}/refresh")
def refresh_case(case_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_case = db.query(UscisCase).filter(UscisCase.id == case_id, UscisCase.user_id == current_user.id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    status_info = fetch_uscis_status(db_case.receipt_number)
    db_case.status_title = status_info.get("status_title")
    db_case.status_description = status_info.get("status_description")
    
    if status_info.get("form_type") != "Unknown":
        db_case.form_type = status_info.get("form_type")
        
    db_case.last_checked = datetime.utcnow()
    db.commit()
    db.refresh(db_case)
    return db_case

@router.delete("/{case_id}")
def delete_case(case_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db_case = db.query(UscisCase).filter(UscisCase.id == case_id, UscisCase.user_id == current_user.id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    db.delete(db_case)
    db.commit()
    return {"message": "Case deleted"}

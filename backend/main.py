try:
    from dotenv import load_dotenv
    load_dotenv()  
except ImportError:
    print("Warning: python-dotenv not found. Environment variables from .env file will not be loaded.")

import os
import pytesseract
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import SessionLocal, engine, Base
from models import User
from dependencies import get_password_hash
from scheduler import scheduler
from routers import auth, admin, ocr, pdf, url, smtp, automator, vault, webauthn, qr, documents, scripts, uscis, remote

TESS_PATH = os.getenv('TESSERACT_PATH')
if TESS_PATH and os.path.exists(TESS_PATH):
    pytesseract.pytesseract.tesseract_cmd = TESS_PATH

RAW_POPPLER_PATH = os.getenv('POPPLER_PATH', None)
POPPLER_PATH = RAW_POPPLER_PATH if RAW_POPPLER_PATH and os.path.exists(RAW_POPPLER_PATH) else None

# Ensure tables are created (already done in models.py, but safe to keep)
Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, tags=["auth"])
app.include_router(admin.router, tags=["admin"])
app.include_router(ocr.router, tags=["ocr"])
app.include_router(pdf.router, tags=["pdf"])
app.include_router(url.router, tags=["url"])
app.include_router(smtp.router, tags=["smtp"])
app.include_router(automator.router, tags=["automator"])
app.include_router(vault.router, tags=["vault"])
app.include_router(webauthn.router, prefix="/api/webauthn", tags=["webauthn"])
app.include_router(qr.router)
app.include_router(documents.router)
app.include_router(scripts.router, tags=["scripts"])
app.include_router(uscis.router)
app.include_router(remote.router, tags=["remote"])

@app.on_event("startup")
def startup_event():
    # Create default admin
    db = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.username == "admin").first()
        if not admin_user:
            hashed_pwd = get_password_hash("efficiencyapps")
            new_admin = User(username="admin", password_hash=hashed_pwd, is_admin=True)
            db.add(new_admin)
            db.commit()
            
        try:
            from sqlalchemy import text
            db.execute(text("ALTER TABLE scripts ADD COLUMN api_key VARCHAR DEFAULT ''"))
            db.commit()
            print("Successfully patched 'scripts' table API Key.")
        except Exception as e:
            pass
            
    finally:
        db.close()
        
    # Start automator scheduler
    if not scheduler.running:
        scheduler.start()
        db = SessionLocal()
        from models import ScheduleJob
        from routers.automator import add_job_to_scheduler
        jobs = db.query(ScheduleJob).all()
        for job in jobs:
            add_job_to_scheduler(job)
        db.close()
        print("Automator scheduler started and jobs restored.")

@app.on_event("shutdown")
def shutdown_event():
    if scheduler.running:
        scheduler.shutdown()

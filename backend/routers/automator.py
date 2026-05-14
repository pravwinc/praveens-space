import threading
import json
import httpx
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from database import get_db, SessionLocal
from models import ScheduleJob, JobLog
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.date import DateTrigger
from scheduler import scheduler

router = APIRouter()

def execute_job(job_id: int):
    db = SessionLocal()
    job = db.query(ScheduleJob).filter(ScheduleJob.id == job_id).first()
    
    if not job:
        db.close()
        return

    log = JobLog(job_id=job.id, job_name=job.name, timestamp=datetime.utcnow())
    
    try:
        req_headers = {}
        if job.headers:
            try:
                req_headers = json.loads(job.headers)
            except:
                pass 
        
        req_body = job.body if job.body else None
        method = job.method.upper()

        if method == "GET":
            response = httpx.get(job.url, headers=req_headers, timeout=30)
        elif method == "POST":
            response = httpx.post(job.url, headers=req_headers, content=req_body, timeout=30)
        elif method == "PUT":
            response = httpx.put(job.url, headers=req_headers, content=req_body, timeout=30)
        elif method == "DELETE":
            response = httpx.delete(job.url, headers=req_headers, timeout=30)
        else:
            response = httpx.request(method, job.url, headers=req_headers, content=req_body, timeout=30)

        log.status_code = response.status_code
        log.response_body = response.text[:1000] 
        
    except Exception as e:
        log.error_message = str(e)
        log.status_code = 0
    
    job.next_run_time = datetime.now() 
    db.add(log)
    
    total_logs = db.query(JobLog).count()
    if total_logs > 50:
        subquery = db.query(JobLog.id).order_by(JobLog.timestamp.desc()).limit(50).scalar_subquery()
        db.query(JobLog).filter(JobLog.id.notin_(subquery)).delete(synchronize_session=False)

    db.commit()
    db.close()

def add_job_to_scheduler(job):
    trigger = None
    if job.trigger_type == 'interval':
        seconds = int(job.trigger_value)
        trigger = IntervalTrigger(seconds=seconds)
    elif job.trigger_type == 'cron':
        try:
            trigger = CronTrigger.from_crontab(job.trigger_value)
        except:
             print(f"Invalid cron: {job.trigger_value}")
             return
    elif job.trigger_type == 'date':
        run_date = datetime.fromisoformat(job.trigger_value)
        trigger = DateTrigger(run_date=run_date)
    
    if trigger:
        scheduler.add_job(
            execute_job,
            trigger,
            args=[job.id],
            id=str(job.id),
            replace_existing=True
        )

# Scheduler Endpoints
class JobCreate(BaseModel):
    name: str
    url: str
    method: str = "GET"
    headers: str = "{}" 
    body: str = ""
    trigger_type: str = "interval"
    trigger_value: str 

@router.post("/api/scheduler/jobs")
async def create_job(job_data: JobCreate):
    db = SessionLocal()
    try:
        try:
            json.loads(job_data.headers)
        except:
            raise HTTPException(status_code=400, detail="Invalid JSON format for headers")

        job = ScheduleJob(
            name=job_data.name,
            url=job_data.url,
            method=job_data.method,
            headers=job_data.headers,
            body=job_data.body,
            trigger_type=job_data.trigger_type,
            trigger_value=job_data.trigger_value
        )
        db.add(job)
        db.commit()
        db.refresh(job)
        
        add_job_to_scheduler(job)
        return {"status": "success", "job_id": job.id}
    finally:
        db.close()

@router.get("/api/scheduler/jobs")
async def list_jobs():
    db = SessionLocal()
    try:
        jobs = db.query(ScheduleJob).all()
        job_list = []
        for j in jobs:
            aps_job = scheduler.get_job(str(j.id))
            next_run = aps_job.next_run_time if aps_job else None
            job_list.append({
                "id": j.id,
                "name": j.name,
                "url": j.url,
                "method": j.method,
                "headers": j.headers,
                "body": j.body,
                "trigger_type": j.trigger_type,
                "trigger_value": j.trigger_value,
                "next_run_time": next_run
            })
        return {"jobs": job_list}
    finally:
        db.close()

@router.delete("/api/scheduler/jobs/{job_id}")
async def delete_job(job_id: int):
    db = SessionLocal()
    try:
        job = db.query(ScheduleJob).filter(ScheduleJob.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        if scheduler.get_job(str(job_id)):
            scheduler.remove_job(str(job_id))
            
        db.delete(job)
        db.commit()
        return {"status": "success"}
    finally:
        db.close()

@router.post("/api/scheduler/jobs/{job_id}/run")
async def run_job_now(job_id: int):
    db = SessionLocal()
    job = db.query(ScheduleJob).filter(ScheduleJob.id == job_id).first()
    db.close()
    
    if not job:
         raise HTTPException(status_code=404, detail="Job not found")
         
    threading.Thread(target=execute_job, args=(job_id,)).start()
    return {"status": "triggered"}

@router.put("/api/scheduler/jobs/{job_id}")
async def update_job(job_id: int, job_data: JobCreate):
    db = SessionLocal()
    try:
        job = db.query(ScheduleJob).filter(ScheduleJob.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
            
        job.name = job_data.name
        job.url = job_data.url
        job.method = job_data.method
        job.headers = job_data.headers
        job.body = job_data.body
        job.trigger_type = job_data.trigger_type
        job.trigger_value = job_data.trigger_value
        
        db.commit()
        
        if scheduler.get_job(str(job_id)):
            scheduler.remove_job(str(job_id))
        add_job_to_scheduler(job)
        
        return {"status": "updated"}
    finally:
        db.close()

@router.get("/api/scheduler/logs")
async def get_logs():
    db = SessionLocal()
    try:
        logs = db.query(JobLog).order_by(JobLog.timestamp.desc()).limit(50).all()
        return {"logs": logs}
    finally:
        db.close()

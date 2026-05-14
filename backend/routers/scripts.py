import os
import tempfile
import subprocess
import json
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from database import SessionLocal
from models import ScriptItem

router = APIRouter()

class ScriptCreate(BaseModel):
    name: str
    description: str = ""
    language: str = "python"
    code: str
    route_path: str
    api_key: str = ""

class ScriptUpdate(BaseModel):
    name: str
    description: str
    language: str
    code: str
    route_path: str
    api_key: str = ""

@router.post("/api/scripts")
async def create_script(script_data: ScriptCreate):
    db = SessionLocal()
    try:
        existing = db.query(ScriptItem).filter(ScriptItem.route_path == script_data.route_path).first()
        if existing:
            raise HTTPException(status_code=400, detail="Route path already exists")
            
        new_script = ScriptItem(
            name=script_data.name,
            description=script_data.description,
            language=script_data.language,
            code=script_data.code,
            route_path=script_data.route_path,
            api_key=script_data.api_key
        )
        db.add(new_script)
        db.commit()
        return {"status": "success", "id": new_script.id}
    finally:
        db.close()

@router.get("/api/scripts")
async def list_scripts():
    db = SessionLocal()
    try:
        scripts = db.query(ScriptItem).all()
        return {"scripts": scripts}
    finally:
        db.close()

@router.get("/api/scripts/{script_id}")
async def get_script(script_id: int):
    db = SessionLocal()
    try:
        script = db.query(ScriptItem).filter(ScriptItem.id == script_id).first()
        if not script:
            raise HTTPException(status_code=404, detail="Script not found")
        return script
    finally:
        db.close()

@router.put("/api/scripts/{script_id}")
async def update_script(script_id: int, script_data: ScriptUpdate):
    db = SessionLocal()
    try:
        script = db.query(ScriptItem).filter(ScriptItem.id == script_id).first()
        if not script:
            raise HTTPException(status_code=404, detail="Script not found")
            
        if script.route_path != script_data.route_path:
            existing = db.query(ScriptItem).filter(ScriptItem.route_path == script_data.route_path).first()
            if existing:
                raise HTTPException(status_code=400, detail="Route path already exists")
                
        script.name = script_data.name
        script.description = script_data.description
        script.language = script_data.language
        script.code = script_data.code
        script.route_path = script_data.route_path
        script.api_key = script_data.api_key
        
        db.commit()
        return {"status": "success"}
    finally:
        db.close()

@router.delete("/api/scripts/{script_id}")
async def delete_script(script_id: int):
    db = SessionLocal()
    try:
        script = db.query(ScriptItem).filter(ScriptItem.id == script_id).first()
        if not script:
            raise HTTPException(status_code=404, detail="Script not found")
        db.delete(script)
        db.commit()
        return {"status": "success"}
    finally:
        db.close()

@router.api_route("/api/scripts/run/{route_path:path}", methods=["GET", "POST", "PUT"])
async def run_script(route_path: str, request: Request):
    db = SessionLocal()
    try:
        script = db.query(ScriptItem).filter(ScriptItem.route_path == route_path).first()
        if not script:
            raise HTTPException(status_code=404, detail="Script route not found")
            
        if script.api_key and script.api_key.strip():
            provided_key = request.headers.get("X-API-Key")
            if not provided_key or provided_key != script.api_key:
                raise HTTPException(status_code=403, detail="Invalid or missing API Key")
            
        # Execute script securely using tempfile
        if script.language == "python":
            ext = ".py"
        elif script.language == "powershell":
            ext = ".ps1"
        elif script.language == "javascript":
            ext = ".js"
        elif script.language == "typescript":
            ext = ".ts"
        elif script.language == "vbs":
            ext = ".vbs"
        else:
            ext = ".txt"
            
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext, mode='w', encoding='utf-8-sig') as temp:
            temp.write(script.code)
            temp_path = temp.name

        args_map = {}
        for k, v in request.query_params.items():
            args_map[k] = v
        try:
            body = await request.json()
            if isinstance(body, dict):
                for k, v in body.items():
                    args_map[k] = v
        except:
            pass
            
        try:
            if script.language == "python":
                cmd = ["python", temp_path]
            elif script.language == "powershell":
                ps_exec = "pwsh" if os.name != "nt" else "powershell"
                cmd = [ps_exec, "-ExecutionPolicy", "Bypass", "-File", temp_path]
            elif script.language == "javascript":
                cmd = ["node", temp_path]
            elif script.language == "typescript":
                cmd = ["npx", "ts-node", temp_path]
            elif script.language == "vbs":
                cmd = ["cscript", "//nologo", temp_path]
            else:
                return {"error": f"Unsupported language: {script.language}", "returncode": -1}
                
            for k, v in args_map.items():
                prefix = "-" if script.language in ["powershell", "vbs"] else "--"
                if script.language == "vbs":
                    cmd.append(f"/{k}:{str(v)}")
                    continue
                if isinstance(v, bool):
                    if v:
                        cmd.append(f"{prefix}{k}")
                else:
                    cmd.extend([f"{prefix}{k}", str(v)])

            env = os.environ.copy()
            env["SCRIPT_PAYLOAD"] = json.dumps(args_map)
                
            # Timeout set to 30 seconds to prevent infinite loop locking
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30, env=env)
            
            output = {
                "stdout": result.stdout,
                "stderr": result.stderr,
                "returncode": result.returncode
            }
            
            try:
                if result.stdout and result.stdout.strip():
                    parsed_stdout = json.loads(result.stdout)
                    output["stdout"] = parsed_stdout
            except Exception:
                pass
                
            return output
        except subprocess.TimeoutExpired:
            return {"error": "Execution timed out after 30 seconds", "returncode": -1}
        except Exception as e:
             return {"error": str(e), "returncode": -1}
        finally:
            if os.path.exists(temp_path):
                try:
                    os.remove(temp_path)
                except:
                    pass
    finally:
        db.close()

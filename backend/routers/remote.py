from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import asyncio
from typing import Optional

try:
    from samsungtvws.async_remote import SamsungTVWSAsyncRemote
except ImportError:
    SamsungTVWSAsyncRemote = None

router = APIRouter()

class TVCommand(BaseModel):
    tv_ip: str
    key_code: str
    tv_mac: Optional[str] = None # For Wake On Lan if needed in future

@router.post("/api/remote/control")
async def send_tv_command(command: TVCommand):
    if not SamsungTVWSAsyncRemote:
        raise HTTPException(status_code=500, detail="samsungtvws library not installed or failed to load")
    
    try:
        # 8002 is the default port for modern Tizen TVs (2016+)
        tv = SamsungTVWSAsyncRemote(host=command.tv_ip, port=8002, name="EfficiencyAppRemote")
        
        # Send the key code asynchronously
        await tv.send_key(command.key_code)
        
        return {"status": "success", "key_sent": command.key_code}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to communicate with TV at {command.tv_ip}: {str(e)}")

@router.get("/api/remote/status")
async def check_tv_status(tv_ip: str):
    if not SamsungTVWSAsyncRemote:
        raise HTTPException(status_code=500, detail="samsungtvws library not installed")
        
    try:
        # Just attempting connection or device info
        tv = SamsungTVWSAsyncRemote(host=tv_ip, port=8002, name="EfficiencyAppRemote")
        # For simplicity, if we don't throw, we assume it's reachable
        info = await tv.rest_device_info()
        return {"status": "success", "reachable": True, "info": info}
    except Exception as e:
        return {"status": "error", "reachable": False, "detail": str(e)}

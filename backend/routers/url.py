import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

class UnshortenRequest(BaseModel):
    url: str

@router.post("/unshorten-url")
@router.post("/api/unshorten-url")
async def unshorten_url(request: UnshortenRequest):
    try:
        async with httpx.AsyncClient(follow_redirects=True) as client:
            response = await client.head(request.url, timeout=10.0)
            
            if response.status_code >= 400:
                response = await client.get(request.url, timeout=10.0)
                
            return {
                "original_url": request.url,
                "final_url": str(response.url),
                "status_code": response.status_code,
                "history": [str(r.url) for r in response.history]
            }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to unshorten URL: {str(e)}")

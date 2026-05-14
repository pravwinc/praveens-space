import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

class SmtpRequest(BaseModel):
    host: str
    port: int
    username: str
    password: str
    security: str 
    from_email: str
    to_email: str
    subject: str = "SMTP Test"
    body: str = "This is a test email."
    body_type: str = "plain" 

@router.post("/test-smtp")
@router.post("/api/test-smtp")
def test_smtp(request: SmtpRequest):
    try:
        msg = MIMEMultipart()
        msg['From'] = request.from_email
        msg['To'] = request.to_email
        msg['Subject'] = request.subject
        msg.attach(MIMEText(request.body, request.body_type))

        server = None
        if request.security == "SSL/TLS":
            server = smtplib.SMTP_SSL(request.host, request.port)
            server.login(request.username, request.password)
        else:
            server = smtplib.SMTP(request.host, request.port)
            if request.security == "STARTTLS":
                server.starttls()
            server.login(request.username, request.password)

        server.send_message(msg)
        server.quit()
        return {"status": "success", "message": "Email sent successfully"}
    except smtplib.SMTPAuthenticationError as e:
        raise HTTPException(status_code=401, detail=f"Authentication Failed: {str(e)}")
    except smtplib.SMTPConnectError as e:
         raise HTTPException(status_code=502, detail=f"Connection Failed: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")

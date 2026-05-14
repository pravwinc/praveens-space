from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from typing import List, Optional
import os
import json
from webauthn import generate_registration_options, verify_registration_response, generate_authentication_options, verify_authentication_response
from webauthn.helpers.structs import RegistrationCredential, AuthenticationCredential, AuthenticatorSelectionCriteria, UserVerificationRequirement, PublicKeyCredentialDescriptor, PublicKeyCredentialType
from webauthn.helpers.parse_registration_credential_json import parse_registration_credential_json
from webauthn.helpers.parse_authentication_credential_json import parse_authentication_credential_json
from webauthn.helpers.options_to_json import options_to_json
from webauthn.helpers import base64url_to_bytes
from urllib.parse import urlparse
import base64

from database import get_db
from models import User, WebAuthnCredential
from dependencies import get_current_user, create_access_token
from datetime import timedelta
from sqlalchemy.orm import Session

router = APIRouter()

RP_ID = os.getenv("RP_ID", "localhost")
RP_NAME = "Efficiency Apps"
ORIGIN = os.getenv("RP_ORIGIN", "http://localhost:3000")

# Store challenges in memory for simplicity (in prod, use Redis or similar)
challenges = {} # mapping user_id or username to challenge

class VerifyRegRequest(BaseModel):
    response: dict

class VerifyAuthRequest(BaseModel):
    username: str
    response: dict

@router.get("/register/options")
async def get_registration_options(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    user_creds = db.query(WebAuthnCredential).filter(WebAuthnCredential.user_id == current_user.id).all()
    exclude_credentials = [
        PublicKeyCredentialDescriptor(
            type=PublicKeyCredentialType.PUBLIC_KEY, 
            id=base64url_to_bytes(cred.id)
        ) for cred in user_creds
    ]

    options = generate_registration_options(
        rp_id=RP_ID,
        rp_name=RP_NAME,
        user_id=str(current_user.id).encode("utf-8"),
        user_name=current_user.username,
        user_display_name=current_user.username,
        exclude_credentials=exclude_credentials,
        authenticator_selection=AuthenticatorSelectionCriteria(
            user_verification=UserVerificationRequirement.PREFERRED
        )
    )
    
    options_json = json.loads(options_to_json(options))
    challenges[current_user.id] = options_json["challenge"]
    
    return options_json

@router.post("/register/verify")
async def verify_registration(req: VerifyRegRequest, request: Request, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    challenge = challenges.get(current_user.id)
    if not challenge:
        raise HTTPException(status_code=400, detail="Challenge not found")
        
    client_origin = request.headers.get("origin", ORIGIN)
    parsed_origin = urlparse(client_origin)
    client_rp_id = parsed_origin.hostname or RP_ID

    try:
        credential = parse_registration_credential_json(req.response)
        verification = verify_registration_response(
            credential=credential,
            expected_challenge=base64url_to_bytes(challenge),
            expected_origin=client_origin,
            expected_rp_id=client_rp_id,
            require_user_verification=False,
        )
        
        # Save credential
        new_cred = WebAuthnCredential(
            id=req.response.get("id"),
            user_id=current_user.id,
            public_key=base64.b64encode(verification.credential_public_key).decode('utf-8'),
            sign_count=verification.sign_count
        )
        db.add(new_cred)
        db.commit()
        
        # Remove challenge
        del challenges[current_user.id]
        return {"status": "ok", "message": "Passkey registered successfully"}
    except Exception as e:
        print("WebAuthn verification error:", str(e))
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/authenticate/options/{username}")
async def get_authentication_options(username: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        # Prevent user enumeration by generating dummy options, but we don't return real challenges
        return {"error": "User not found"}
        
    user_creds = db.query(WebAuthnCredential).filter(WebAuthnCredential.user_id == user.id).all()
    allow_credentials = [
        PublicKeyCredentialDescriptor(
            type=PublicKeyCredentialType.PUBLIC_KEY, 
            id=base64url_to_bytes(cred.id)
        ) for cred in user_creds
    ]
    
    options = generate_authentication_options(
        rp_id=RP_ID,
        allow_credentials=allow_credentials,
        user_verification=UserVerificationRequirement.PREFERRED
    )
    
    options_json = json.loads(options_to_json(options))
    challenges[username] = options_json["challenge"]
    
    return options_json


@router.post("/authenticate/verify")
async def verify_authentication(req: VerifyAuthRequest, request: Request, db: Session = Depends(get_db)):
    username = req.username
    challenge = challenges.get(username)
    if not challenge:
        raise HTTPException(status_code=400, detail="Challenge not found")
        
    client_origin = request.headers.get("origin", ORIGIN)
    parsed_origin = urlparse(client_origin)
    client_rp_id = parsed_origin.hostname or RP_ID

    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=400, detail="User not found")
        
    try:
        credential_json = req.response
        cred_id = credential_json.get("id")
        
        stored_cred = db.query(WebAuthnCredential).filter(WebAuthnCredential.id == cred_id, WebAuthnCredential.user_id == user.id).first()
        if not stored_cred:
            raise HTTPException(status_code=400, detail="Credential not recognized")
            
        credential = parse_authentication_credential_json(credential_json)
        verification = verify_authentication_response(
            credential=credential,
            expected_challenge=base64url_to_bytes(challenge),
            expected_origin=client_origin,
            expected_rp_id=client_rp_id,
            credential_public_key=base64.b64decode(stored_cred.public_key.encode('utf-8')),
            credential_current_sign_count=stored_cred.sign_count,
            require_user_verification=False,
        )
        
        # Update sign count
        stored_cred.sign_count = verification.new_sign_count
        db.commit()
        del challenges[username]
        
        # Generate token
        access_token_expires = timedelta(minutes=60)
        access_token = create_access_token(
            data={"sub": user.username}, expires_delta=access_token_expires
        )
        
        return {"access_token": access_token, "token_type": "bearer", "username": user.username, "is_admin": user.is_admin}
        
    except Exception as e:
        print("WebAuthn auth error:", str(e))
        raise HTTPException(status_code=400, detail=str(e))

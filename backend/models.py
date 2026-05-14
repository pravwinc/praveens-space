import os
from sqlalchemy import Column, Integer, String, DateTime, Text, Boolean, ForeignKey, Table
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base, engine

user_group_association = Table('user_group_association', Base.metadata,
    Column('user_id', Integer, ForeignKey('users.id')),
    Column('group_id', Integer, ForeignKey('groups.id'))
)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    is_admin = Column(Boolean, default=False)
    groups = relationship("Group", secondary=user_group_association, back_populates="users")
    vault_items = relationship("VaultItem", back_populates="user", cascade="all, delete-orphan")
    webauthn_credentials = relationship("WebAuthnCredential", back_populates="user", cascade="all, delete-orphan")

class Group(Base):
    __tablename__ = "groups"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    users = relationship("User", secondary=user_group_association, back_populates="groups")

class AppPermission(Base):
    __tablename__ = "app_permissions"
    id = Column(Integer, primary_key=True, index=True)
    entity_type = Column(String) # 'user' or 'group'
    entity_id = Column(Integer)  # user.id or group.id
    app_name = Column(String)    # e.g. "ocr", "pdf", "*"

class ScheduleJob(Base):
    __tablename__ = "jobs"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    url = Column(String)
    method = Column(String, default="GET")
    headers = Column(Text, nullable=True) # JSON string
    body = Column(Text, nullable=True)
    trigger_type = Column(String, default="interval") # interval, cron, date
    trigger_value = Column(String) # e.g. "60" for interval, "* * * * *" for cron
    next_run_time = Column(DateTime, nullable=True)

class JobLog(Base):
    __tablename__ = "job_logs"
    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer)
    job_name = Column(String)
    timestamp = Column(DateTime, default=datetime.utcnow)
    status_code = Column(Integer, nullable=True)
    response_body = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)

class VaultItem(Base):
    __tablename__ = "vault_items"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    encrypted_data = Column(Text, nullable=False) # Stores JSON of name, login url, username, password, notes, etc encrypted
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="vault_items")

class WebAuthnCredential(Base):
    __tablename__ = "webauthn_credentials"
    id = Column(String, primary_key=True, index=True) # Credential ID (base64url)
    user_id = Column(Integer, ForeignKey("users.id"))
    public_key = Column(Text, nullable=False) # base64url encoded
    sign_count = Column(Integer, default=0)
    transports = Column(String, nullable=True) # comma separated
    
    user = relationship("User", back_populates="webauthn_credentials")

class QrCode(Base):
    __tablename__ = "qr_codes"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    code = Column(String, unique=True, index=True, nullable=False) # 6-char shortcode
    target_url = Column(Text, nullable=False)
    fg_color = Column(String, default="#000000")
    bg_color = Column(String, default="#ffffff")
    expiry_date = Column(DateTime, nullable=True) # Null = never expires
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User")

class DocumentTemplate(Base):
    __tablename__ = "document_templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    content_html = Column(Text, nullable=False) 
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class ScriptItem(Base):
    __tablename__ = "scripts"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String, nullable=True)
    language = Column(String, default="python") # python, powershell
    code = Column(Text)
    route_path = Column(String, unique=True, index=True)
    api_key = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class UscisCase(Base):
    __tablename__ = "uscis_cases"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    receipt_number = Column(String, index=True)
    form_type = Column(String, nullable=True)
    status_title = Column(String, nullable=True)
    status_description = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    last_checked = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

# Create all tables if they don't exist
Base.metadata.create_all(bind=engine)

from pydantic import BaseModel
from typing import Optional, List

# ── Auth ──────────────────────────────────────────────────────────
class SignUpRequest(BaseModel):
    email: str
    password: str
    full_name: str

class SignInRequest(BaseModel):
    email: str
    password: str

class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    user_id: str
    email: str
    full_name: Optional[str] = None
    plan: str = "free"
    ai_credits_used: int = 0
    ai_credits_max: int = 20
    onboarded: bool = False

# ── Accounts ──────────────────────────────────────────────────────
class ConnectAccountRequest(BaseModel):
    email_address: str
    display_name: Optional[str] = None
    imap_host: str
    imap_port: int = 993
    smtp_host: str
    smtp_port: int = 587
    password: str

class AccountOut(BaseModel):
    id: str
    email_address: str
    display_name: Optional[str] = None
    imap_host: str
    is_active: bool
    last_synced_at: Optional[str] = None
    total_synced: int = 0
    class Config: extra = "ignore"

# ── Emails ────────────────────────────────────────────────────────
class EmailOut(BaseModel):
    id: str
    account_id: str
    subject: str
    sender: str
    sender_name: Optional[str] = None
    snippet: Optional[str] = None
    received_at: Optional[str] = None
    is_read: bool = False
    is_starred: bool = False
    is_archived: bool = False
    category: Optional[str] = None
    is_urgent: bool = False
    is_financial: bool = False
    is_sensitive: bool = False
    ai_processed: bool = False
    class Config: extra = "ignore"

class EmailDetailOut(EmailOut):
    body_text: Optional[str] = None
    recipients: Optional[List[str]] = []
    message_id: Optional[str] = None

# ── Drafts ────────────────────────────────────────────────────────
class DraftOut(BaseModel):
    id: str
    email_id: Optional[str] = None
    to_address: str
    subject: str
    reply: str
    short_reply: Optional[str] = None
    tone: str = "professional"
    status: str
    created_at: Optional[str] = None
    class Config: extra = "ignore"

class ApproveRequest(BaseModel):
    draft_id: str
    edited_reply: Optional[str] = None

# ── AI ────────────────────────────────────────────────────────────
class GenerateReplyRequest(BaseModel):
    email_id: str
    tone: str = "professional"  # professional | friendly | concise | formal

# ── Labels ────────────────────────────────────────────────────────
class LabelCreate(BaseModel):
    name: str
    color: str = "#6C63FF"

class LabelOut(BaseModel):
    id: str
    name: str
    color: str
    class Config: extra = "ignore"

# ── Profile ───────────────────────────────────────────────────────
class ProfileOut(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None
    plan: str
    ai_credits_used: int
    ai_credits_max: int
    onboarded: bool
    class Config: extra = "ignore"

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    onboarded: Optional[bool] = None

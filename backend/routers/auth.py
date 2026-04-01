from fastapi import APIRouter, HTTPException
from models.schemas import SignUpRequest, SignInRequest, AuthResponse
from db.client import get_db
import httpx
from config import get_settings

router = APIRouter()
s = get_settings()

def _supabase_post(path: str, body: dict) -> dict:
    resp = httpx.post(
        f"{s.SUPABASE_URL}/auth/v1{path}",
        json=body,
        headers={"apikey": s.SUPABASE_KEY, "Content-Type": "application/json"},
        transport=httpx.HTTPTransport(http2=False),
        timeout=15,
    )
    return resp.status_code, resp.json()


@router.post("/signup", response_model=AuthResponse)
def signup(body: SignUpRequest):
    code, data = _supabase_post("/signup", {
        "email": body.email,
        "password": body.password,
        "data": {"full_name": body.full_name},
    })
    if code not in (200, 201):
        msg = data.get("msg") or data.get("error_description") or "Signup failed"
        raise HTTPException(400, msg)

    user = data.get("user") or {}
    session = data.get("session") or {}
    return AuthResponse(
        access_token=session.get("access_token", ""),
        refresh_token=session.get("refresh_token", ""),
        user_id=user.get("id", ""),
        email=user.get("email", ""),
        full_name=body.full_name,
    )


@router.post("/signin", response_model=AuthResponse)
def signin(body: SignInRequest):
    code, data = _supabase_post("/token?grant_type=password", {
        "email": body.email, "password": body.password,
    })
    if code != 200:
        raise HTTPException(401, "Invalid email or password")

    user = data.get("user") or {}
    db = get_db()
    profile_res = db.table("profiles").select("*").eq("id", user.get("id", "")).execute()
    profile = profile_res.data[0] if profile_res.data else {}

    return AuthResponse(
        access_token=data.get("access_token", ""),
        refresh_token=data.get("refresh_token", ""),
        user_id=user.get("id", ""),
        email=user.get("email", ""),
        full_name=profile.get("full_name"),
        plan=profile.get("plan", "free"),
        ai_credits_used=profile.get("ai_credits_used", 0),
        ai_credits_max=profile.get("ai_credits_max", 20),
        onboarded=profile.get("onboarded", False),
    )


@router.post("/refresh")
def refresh_token(refresh_token: str):
    code, data = _supabase_post("/token?grant_type=refresh_token", {
        "refresh_token": refresh_token,
    })
    if code != 200:
        raise HTTPException(401, "Session expired, please sign in again")
    return {
        "access_token": data.get("access_token"),
        "refresh_token": data.get("refresh_token"),
    }

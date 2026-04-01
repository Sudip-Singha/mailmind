from fastapi import APIRouter, HTTPException, Depends
from db.client import get_db
from models.schemas import ProfileOut, ProfileUpdate
from middleware.auth import get_current_user

router = APIRouter()


@router.get("", response_model=ProfileOut)
def get_profile(user=Depends(get_current_user)):
    db = get_db()
    res = db.table("profiles").select("*").eq("id", user["user_id"]).execute()
    if not res.data: raise HTTPException(404, "Profile not found")
    return res.data[0]


@router.patch("", response_model=ProfileOut)
def update_profile(body: ProfileUpdate, user=Depends(get_current_user)):
    db = get_db()
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    if update:
        db.table("profiles").update(update).eq("id", user["user_id"]).execute()
    res = db.table("profiles").select("*").eq("id", user["user_id"]).execute()
    return res.data[0]


@router.post("/upgrade")
def upgrade_to_pro(user=Depends(get_current_user)):
    """
    In production: integrate Stripe/RevenueCat here and verify payment.
    For now: flip the plan and raise credit limit.
    """
    from config import get_settings
    s = get_settings()
    db = get_db()
    db.table("profiles").update({
        "plan": "pro",
        "ai_credits_max": s.PRO_AI_CREDITS,
    }).eq("id", user["user_id"]).execute()
    return {"success": True, "plan": "pro", "ai_credits_max": s.PRO_AI_CREDITS}


@router.post("/reset-credits")
def reset_credits(user=Depends(get_current_user)):
    """Call this on the 1st of each month (cron job / Supabase Edge Function)."""
    db = get_db()
    db.table("profiles").update({"ai_credits_used": 0}).eq("id", user["user_id"]).execute()
    return {"success": True}

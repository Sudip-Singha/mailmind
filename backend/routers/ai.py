from fastapi import APIRouter, HTTPException, Depends
from db.client import get_db
from models.schemas import GenerateReplyRequest, DraftOut
from middleware.auth import get_current_user
from services.ai_service import analyze_email
import uuid

router = APIRouter()


def _consume_credit(user_id: str) -> dict:
    db = get_db()
    res = db.table("profiles").select("ai_credits_used,ai_credits_max,plan").eq("id", user_id).execute()
    if not res.data:
        raise HTTPException(404, "Profile not found")
    p = res.data[0]
    if p["ai_credits_used"] >= p["ai_credits_max"]:
        raise HTTPException(
            402,
            f"Free limit of {p['ai_credits_max']} AI replies/month reached. "
            "Upgrade to Pro for 500/month."
        )
    db.table("profiles").update({"ai_credits_used": p["ai_credits_used"] + 1}).eq("id", user_id).execute()
    return p


@router.post("/generate-reply", response_model=DraftOut)
async def generate_reply(body: GenerateReplyRequest, user=Depends(get_current_user)):
    db = get_db()
    _consume_credit(user["user_id"])

    # Get email
    email_res = db.table("emails").select("*").eq("id", body.email_id).eq("user_id", user["user_id"]).execute()
    if not email_res.data:
        raise HTTPException(404, "Email not found")
    em = email_res.data[0]

    # Call AI
    try:
        result = await analyze_email(
            subject=em["subject"],
            sender=em["sender"],
            body=em.get("body_text") or em.get("snippet", ""),
            tone=body.tone,
        )
    except Exception as e:
        raise HTTPException(500, f"AI error: {e}")

    # Persist classification back to email
    db.table("emails").update({
        "category": result.get("category"),
        "is_urgent":   result.get("risk_analysis", {}).get("urgent", False),
        "is_financial": result.get("risk_analysis", {}).get("financial", False),
        "is_sensitive": result.get("risk_analysis", {}).get("sensitive", False),
        "ai_processed": True,
    }).eq("id", body.email_id).execute()

    # Upsert draft
    existing = db.table("drafts").select("id").eq("email_id", body.email_id).eq("user_id", user["user_id"]).execute()
    draft_id = existing.data[0]["id"] if existing.data else str(uuid.uuid4())
    draft_payload = {
        "email_id": body.email_id,
        "account_id": em["account_id"],
        "user_id": user["user_id"],
        "to_address": em["sender"],
        "subject": f"Re: {em['subject']}",
        "reply": result.get("reply", ""),
        "short_reply": result.get("short_reply", ""),
        "tone": body.tone,
        "status": "pending",
    }
    if existing.data:
        db.table("drafts").update(draft_payload).eq("id", draft_id).execute()
    else:
        db.table("drafts").insert({"id": draft_id, **draft_payload}).execute()

    res = db.table("drafts").select("*").eq("id", draft_id).execute()
    return res.data[0]


@router.get("/credits")
def get_credits(user=Depends(get_current_user)):
    db = get_db()
    res = db.table("profiles").select("ai_credits_used,ai_credits_max,plan").eq("id", user["user_id"]).execute()
    if not res.data: raise HTTPException(404, "Profile not found")
    p = res.data[0]
    return {
        "used": p["ai_credits_used"],
        "max": p["ai_credits_max"],
        "remaining": max(0, p["ai_credits_max"] - p["ai_credits_used"]),
        "plan": p["plan"],
    }

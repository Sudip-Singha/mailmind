from fastapi import APIRouter, HTTPException, Depends, Query
from db.client import get_db
from models.schemas import DraftOut, ApproveRequest
from middleware.auth import get_current_user
from services.imap_service import send_email, decode_password
from typing import List, Optional

router = APIRouter()


@router.get("", response_model=List[DraftOut])
def list_drafts(
    user=Depends(get_current_user),
    status: Optional[str] = None,
):
    db = get_db()
    q = db.table("drafts").select("*").eq("user_id", user["user_id"])
    if status: q = q.eq("status", status)
    res = q.order("created_at", desc=True).execute()
    return res.data


@router.get("/{draft_id}", response_model=DraftOut)
def get_draft(draft_id: str, user=Depends(get_current_user)):
    db = get_db()
    res = db.table("drafts").select("*").eq("id", draft_id).eq("user_id", user["user_id"]).execute()
    if not res.data: raise HTTPException(404, "Draft not found")
    return res.data[0]


@router.post("/approve")
def approve_draft(body: ApproveRequest, user=Depends(get_current_user)):
    db = get_db()
    draft_res = db.table("drafts").select("*").eq("id", body.draft_id).eq("user_id", user["user_id"]).execute()
    if not draft_res.data: raise HTTPException(404, "Draft not found")
    draft = draft_res.data[0]
    if draft["status"] == "sent": raise HTTPException(400, "Already sent")

    acc_res = db.table("connected_accounts").select("*").eq("id", draft["account_id"]).execute()
    if not acc_res.data: raise HTTPException(404, "Account not found")
    acc = acc_res.data[0]

    final_reply = body.edited_reply if body.edited_reply else draft["reply"]

    try:
        send_email(
            from_address=acc["email_address"],
            password=decode_password(acc["password_enc"]),
            smtp_host=acc["smtp_host"],
            smtp_port=acc["smtp_port"],
            to=draft["to_address"],
            subject=draft["subject"],
            body=final_reply,
        )
    except Exception as e:
        raise HTTPException(502, f"Send failed: {e}")

    db.table("drafts").update({
        "status": "sent",
        "reply": final_reply,
        "sent_at": "now()",
    }).eq("id", body.draft_id).execute()

    return {"success": True, "message": "Email sent"}


@router.delete("/{draft_id}")
def discard_draft(draft_id: str, user=Depends(get_current_user)):
    db = get_db()
    db.table("drafts").update({"status": "discarded"}).eq("id", draft_id).eq("user_id", user["user_id"]).execute()
    return {"success": True}

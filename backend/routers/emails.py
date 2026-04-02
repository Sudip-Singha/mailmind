from fastapi import APIRouter, HTTPException, Depends, Query
from db.client import get_db
from models.schemas import EmailOut, EmailDetailOut
from middleware.auth import get_current_user
from typing import List, Optional

router = APIRouter()


@router.get("", response_model=List[EmailOut])
def list_emails(
    user=Depends(get_current_user),
    account_id: Optional[str] = None,
    category: Optional[str] = None,
    is_urgent: Optional[bool] = None,
    is_read: Optional[bool] = None,
    is_starred: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(30, ge=1, le=100),
):
    db = get_db()
    q = db.table("emails").select(
        "id,account_id,subject,sender,sender_name,snippet,received_at,"
        "is_read,is_starred,is_archived,category,is_urgent,is_financial,"
        "is_sensitive,ai_processed"
    ).eq("user_id", user["user_id"]).eq("is_archived", False)

    if account_id: q = q.eq("account_id", account_id)
    if category:   q = q.eq("category", category)
    if is_urgent is not None:  q = q.eq("is_urgent", is_urgent)
    if is_read is not None:    q = q.eq("is_read", is_read)
    if is_starred is not None: q = q.eq("is_starred", is_starred)
    if search:     q = q.ilike("subject", f"%{search}%")

    offset = (page - 1) * per_page
    res = q.order("received_at", desc=True).range(offset, offset + per_page - 1).execute()
    return res.data


@router.get("/stats")
def email_stats(user=Depends(get_current_user)):
    db = get_db()
    total  = db.table("emails").select("id", count="exact").eq("user_id", user["user_id"]).eq("is_archived", False).execute()
    unread = db.table("emails").select("id", count="exact").eq("user_id", user["user_id"]).eq("is_read", False).execute()
    urgent = db.table("emails").select("id", count="exact").eq("user_id", user["user_id"]).eq("is_urgent", True).execute()
    return {
        "total": total.count or 0,
        "unread": unread.count or 0,
        "urgent": urgent.count or 0,
    }


@router.get("/{email_id}", response_model=EmailDetailOut)
def get_email(email_id: str, user=Depends(get_current_user)):
    db = get_db()
    res = db.table("emails").select("*").eq("id", email_id).eq("user_id", user["user_id"]).execute()
    if not res.data:
        raise HTTPException(404, "Email not found")
    db.table("emails").update({"is_read": True}).eq("id", email_id).execute()
    return res.data[0]


@router.patch("/{email_id}/star")
def toggle_star(email_id: str, user=Depends(get_current_user)):
    db = get_db()
    cur = db.table("emails").select("is_starred").eq("id", email_id).eq("user_id", user["user_id"]).execute()
    if not cur.data: raise HTTPException(404, "Not found")
    new = not cur.data[0]["is_starred"]
    db.table("emails").update({"is_starred": new}).eq("id", email_id).execute()
    return {"is_starred": new}


@router.patch("/{email_id}/archive")
def archive(email_id: str, user=Depends(get_current_user)):
    db = get_db()
    db.table("emails").update({"is_archived": True}).eq("id", email_id).eq("user_id", user["user_id"]).execute()
    return {"success": True}


@router.patch("/{email_id}/read")
def mark_read(email_id: str, is_read: bool = True, user=Depends(get_current_user)):
    db = get_db()
    db.table("emails").update({"is_read": is_read}).eq("id", email_id).eq("user_id", user["user_id"]).execute()
    return {"success": True}


@router.delete("/{email_id}")
def delete_email(email_id: str, user=Depends(get_current_user)):
    db = get_db()
    db.table("emails").delete().eq("id", email_id).eq("user_id", user["user_id"]).execute()
    return {"success": True}

from fastapi import APIRouter, HTTPException, Depends
from db.client import get_db
from models.schemas import ConnectAccountRequest, AccountOut
from middleware.auth import get_current_user
from services.imap_service import test_imap_login, fetch_emails, encode_password, decode_password
from config import get_settings
from typing import List
import uuid

router = APIRouter()
s = get_settings()


@router.get("", response_model=List[AccountOut])
def list_accounts(user=Depends(get_current_user)):
    db = get_db()
    res = db.table("connected_accounts").select(
        "id,email_address,display_name,imap_host,is_active,last_synced_at,total_synced"
    ).eq("user_id", user["user_id"]).eq("is_active", True).execute()
    return res.data


@router.post("", response_model=AccountOut)
def connect_account(body: ConnectAccountRequest, user=Depends(get_current_user)):
    # Validate credentials first
    try:
        test_imap_login(body.imap_host, body.imap_port, body.email_address, body.password)
    except Exception as e:
        raise HTTPException(400, f"Cannot connect: {e}")

    db = get_db()
    existing = db.table("connected_accounts").select("id").eq(
        "user_id", user["user_id"]
    ).eq("email_address", body.email_address).execute()

    record = {
        "user_id": user["user_id"],
        "email_address": body.email_address,
        "display_name": body.display_name or body.email_address,
        "imap_host": body.imap_host,
        "imap_port": body.imap_port,
        "smtp_host": body.smtp_host,
        "smtp_port": body.smtp_port,
        "password_enc": encode_password(body.password),
        "is_active": True,
    }

    if existing.data:
        account_id = existing.data[0]["id"]
        db.table("connected_accounts").update(record).eq("id", account_id).execute()
    else:
        account_id = str(uuid.uuid4())
        db.table("connected_accounts").insert({"id": account_id, **record}).execute()

    # Mark user as onboarded
    db.table("profiles").update({"onboarded": True}).eq("id", user["user_id"]).execute()

    res = db.table("connected_accounts").select("*").eq("id", account_id).execute()
    return res.data[0]


@router.post("/{account_id}/sync")
def sync_account(account_id: str, user=Depends(get_current_user)):
    db = get_db()
    acc_res = db.table("connected_accounts").select("*").eq("id", account_id).eq(
        "user_id", user["user_id"]
    ).execute()
    if not acc_res.data:
        raise HTTPException(404, "Account not found")
    acc = acc_res.data[0]

    try:
        emails = fetch_emails(
            email_address=acc["email_address"],
            password=decode_password(acc["password_enc"]),
            imap_host=acc["imap_host"],
            imap_port=acc["imap_port"],
            max_count=s.MAX_EMAILS_FETCH,
        )
    except Exception as e:
        raise HTTPException(502, f"Sync failed: {e}")

    new_count = 0
    for em in emails:
        existing = db.table("emails").select("id").eq("account_id", account_id).eq(
            "message_id", em["message_id"]
        ).execute()
        if existing.data:
            continue
        db.table("emails").insert({
            "id": str(uuid.uuid4()),
            "account_id": account_id,
            "user_id": user["user_id"],
            "message_id": em["message_id"],
            "thread_id": em.get("thread_id"),
            "subject": em["subject"],
            "sender": em["sender"],
            "sender_name": em.get("sender_name", ""),
            "recipients": em.get("recipients", []),
            "body_text": em.get("body_text", ""),
            "snippet": em.get("snippet", ""),
            "received_at": em.get("received_at"),
            "is_read": em.get("is_read", False),
        }).execute()
        new_count += 1

    db.table("connected_accounts").update({
        "last_synced_at": "now()",
        "total_synced": acc.get("total_synced", 0) + new_count,
    }).eq("id", account_id).execute()

    return {"success": True, "new_emails": new_count}


@router.delete("/{account_id}")
def remove_account(account_id: str, user=Depends(get_current_user)):
    db = get_db()
    db.table("connected_accounts").update({"is_active": False}).eq(
        "id", account_id
    ).eq("user_id", user["user_id"]).execute()
    return {"success": True}

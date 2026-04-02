import imaplib, smtplib, email as email_lib, base64
from email.header import decode_header
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import parsedate_to_datetime
from typing import List, Dict


def _decode_str(val: str) -> str:
    if not val: return ""
    parts = decode_header(val)
    out = ""
    for part, charset in parts:
        if isinstance(part, bytes):
            out += part.decode(charset or "utf-8", errors="replace")
        else:
            out += str(part)
    return out.strip()

def _parse_date(s: str):
    if not s: return None
    try:
        return parsedate_to_datetime(s.split("(")[0].strip()).isoformat()
    except Exception:
        return None

def _get_body(msg) -> str:
    body = ""
    if msg.is_multipart():
        for part in msg.walk():
            ct = part.get_content_type()
            cd = str(part.get("Content-Disposition", ""))
            if "attachment" in cd: continue
            if ct == "text/plain":
                try:
                    payload = part.get_payload(decode=True)
                    if payload:
                        body = payload.decode(part.get_content_charset() or "utf-8", errors="replace")
                        break
                except Exception:
                    continue
    else:
        try:
            payload = msg.get_payload(decode=True)
            if payload:
                body = payload.decode(msg.get_content_charset() or "utf-8", errors="replace")
        except Exception:
            pass
    return body.strip()

def encode_password(pw: str) -> str:
    return base64.b64encode(pw.encode()).decode()

def decode_password(enc: str) -> str:
    return base64.b64decode(enc.encode()).decode()

def test_imap_login(host: str, port: int, email: str, password: str) -> bool:
    mail = imaplib.IMAP4_SSL(host, port)
    mail.login(email, password)
    mail.logout()
    return True

def fetch_emails(
    email_address: str, password: str,
    imap_host: str, imap_port: int = 993,
    max_count: int = 50,
) -> List[Dict]:
    results = []
    mail = imaplib.IMAP4_SSL(imap_host, imap_port)
    mail.login(email_address, password)
    mail.select("INBOX")
    _, data = mail.search(None, "ALL")
    ids = data[0].split()[-max_count:]

    for mid in reversed(ids):
        try:
            _, msg_data = mail.fetch(mid, "(RFC822)")
            msg = email_lib.message_from_bytes(msg_data[0][1])

            sender_full = _decode_str(msg.get("From", ""))
            if "<" in sender_full:
                sender_name = sender_full.split("<")[0].strip().strip('"')
                sender_email = sender_full.split("<")[-1].replace(">", "").strip()
            else:
                sender_name = ""
                sender_email = sender_full

            body = _get_body(msg)
            snippet = (body[:200] + "…") if len(body) > 200 else body

            results.append({
                "message_id": msg.get("Message-ID", "").strip() or mid.decode(),
                "thread_id": msg.get("Thread-Index", ""),
                "subject": _decode_str(msg.get("Subject", "(No Subject)")),
                "sender": sender_email,
                "sender_name": sender_name,
                "recipients": [r.strip() for r in msg.get("To", "").split(",") if r.strip()],
                "body_text": body,
                "snippet": snippet,
                "received_at": _parse_date(msg.get("Date")),
                "is_read": False,
            })
        except Exception:
            continue

    mail.logout()
    return results


def send_email(
    from_address: str, password: str,
    smtp_host: str, smtp_port: int,
    to: str, subject: str, body: str,
) -> bool:
    msg = MIMEMultipart("alternative")
    msg["From"] = from_address
    msg["To"] = to
    msg["Subject"] = subject
    msg.attach(MIMEText(body, "plain", "utf-8"))
    with smtplib.SMTP(smtp_host, smtp_port) as server:
        server.ehlo()
        server.starttls()
        server.login(from_address, password)
        server.sendmail(from_address, to, msg.as_string())
    return True

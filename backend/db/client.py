from supabase import create_client, Client
import httpx
from config import get_settings

_client: Client = None

def _patch_http1(client: Client, key: str) -> None:
    session = httpx.Client(
        transport=httpx.HTTPTransport(http2=False),
        headers={"apikey": key, "Authorization": f"Bearer {key}"},
        timeout=20,
    )
    for attr in ("session", "_session", "http"):
        try:
            setattr(client.postgrest, attr, session)
            break
        except Exception:
            pass

def get_db() -> Client:
    global _client
    if _client is None:
        s = get_settings()
        _client = create_client(s.SUPABASE_URL, s.SUPABASE_KEY)
        _patch_http1(_client, s.SUPABASE_KEY)
    return _client

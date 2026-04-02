from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import base64, json, httpx
from config import get_settings

bearer = HTTPBearer()
_jwks_cache = None

def _decode_part(p: str) -> dict:
    try:
        p += "=" * (4 - len(p) % 4)
        return json.loads(base64.urlsafe_b64decode(p))
    except Exception:
        return {}

def _get_jwks(supabase_url: str) -> dict:
    global _jwks_cache
    if _jwks_cache is None:
        with httpx.Client(transport=httpx.HTTPTransport(http2=False), timeout=10) as c:
            r = c.get(f"{supabase_url}/auth/v1/.well-known/jwks.json")
            r.raise_for_status()
            _jwks_cache = r.json()
    return _jwks_cache

def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> dict:
    s = get_settings()
    token = creds.credentials
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(401, "Malformed token")

    alg = _decode_part(parts[0]).get("alg", "ES256")

    try:
        from jose import jwt

        if alg == "HS256":
            # Legacy key — verify with shared secret
            payload = jwt.decode(
                token, s.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                options={"verify_aud": False, "verify_iss": False},
            )
        else:
            # ECC P-256 (ES256) or RSA (RS256) — verify with JWKS
            payload = jwt.decode(
                token, _get_jwks(s.SUPABASE_URL),
                algorithms=["ES256", "RS256"],
                options={"verify_aud": False, "verify_iss": False},
            )

        uid = payload.get("sub")
        if not uid:
            raise HTTPException(401, "Invalid token")
        return {"user_id": uid, "email": payload.get("email", "")}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(401, f"Token invalid: {e}")
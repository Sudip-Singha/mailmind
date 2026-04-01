from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from config import get_settings

bearer = HTTPBearer()

def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> dict:
    s = get_settings()
    try:
        payload = jwt.decode(
            creds.credentials,
            s.SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
        uid = payload.get("sub")
        if not uid:
            raise HTTPException(401, "Invalid token")
        return {"user_id": uid, "email": payload.get("email", "")}
    except JWTError as e:
        raise HTTPException(401, f"Token error: {e}")

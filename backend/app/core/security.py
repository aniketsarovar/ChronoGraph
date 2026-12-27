"""Authentication, password hashing, JWT helpers, and audit logging.

Uses Python standard library PBKDF2-HMAC-SHA256 for password hashing (zero C
dependency issues on Windows) and PyJWT for bearer access tokens.
Never hardcode secret keys — set SECRET_KEY in root .env for persistent tokens.
"""

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import secrets
from typing import Any, Dict, Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt

from app.core.config import get_settings
from app.core.database import get_db_connection

_EPHEMERAL_SECRET = secrets.token_urlsafe(48)
_PBKDF2_ITERATIONS = 260_000
_bearer_scheme = HTTPBearer(auto_error=False)


def _signing_secret() -> str:
    configured = get_settings().secret_key.strip()
    if configured and configured != "replace-with-a-strong-random-secret":
        return configured
    return _EPHEMERAL_SECRET


def hash_password(password: str) -> str:
    """Hash a plaintext password using PBKDF2-HMAC-SHA256 with random salt."""
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        _PBKDF2_ITERATIONS,
    ).hex()
    return f"pbkdf2_sha256${_PBKDF2_ITERATIONS}${salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time password verification against stored PBKDF2 hash."""
    try:
        scheme, iterations_str, salt, expected_hex = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        iterations = int(iterations_str)
    except (ValueError, AttributeError):
        return False

    actual_hex = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        iterations,
    ).hex()
    return hmac.compare_digest(actual_hex, expected_hex)


def create_access_token(user_id: int, email: str, role: str) -> str:
    """Create a signed JWT access token."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.jwt_expire_minutes)).timestamp()),
    }
    return jwt.encode(payload, _signing_secret(), algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> Dict[str, Any]:
    """Verify and decode a JWT access token."""
    settings = get_settings()
    try:
        return jwt.decode(
            token,
            _signing_secret(),
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        ) from exc


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
) -> Dict[str, Any]:
    """Require a valid JWT bearer token and return the active SQLite user."""
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    payload = decode_access_token(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token payload.",
        )

    conn = get_db_connection()
    try:
        row = conn.execute(
            "SELECT id, full_name, email, role, created_at FROM users WHERE id = ?",
            (int(user_id),),
        ).fetchone()
    finally:
        conn.close()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found.",
        )
    return dict(row)


def record_audit_log(
    *,
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    actor_email: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
) -> None:
    """Persist a sensitive action in the SQLite audit_logs table."""
    conn = get_db_connection()
    try:
        conn.execute(
            """
            INSERT INTO audit_logs (actor_email, action, resource_type, resource_id, details_json)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                actor_email,
                action,
                resource_type,
                resource_id,
                json.dumps(details or {}, ensure_ascii=False),
            ),
        )
        conn.commit()
    finally:
        conn.close()

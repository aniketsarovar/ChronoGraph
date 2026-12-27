"""Authentication and audit log REST API endpoints."""

import json
import sqlite3
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_db_connection
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    record_audit_log,
    verify_password,
)
from app.schemas.auth import (
    AuditLogItem,
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UserPublic,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide a valid email address.",
        )

    pw_hash = hash_password(payload.password)
    conn = get_db_connection()
    try:
        cursor = conn.execute(
            """
            INSERT INTO users (full_name, email, password_hash, role)
            VALUES (?, ?, ?, ?)
            """,
            (payload.full_name.strip(), email, pw_hash, "investigator"),
        )
        conn.commit()
        user_id = int(cursor.lastrowid)
        row = conn.execute(
            "SELECT id, full_name, email, role, created_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc
    finally:
        conn.close()

    user_dict = dict(row)
    token = create_access_token(user_dict["id"], user_dict["email"], user_dict["role"])
    record_audit_log(
        action="user_registered",
        resource_type="user",
        resource_id=str(user_dict["id"]),
        actor_email=user_dict["email"],
        details={"role": user_dict["role"]},
    )
    return AuthResponse(access_token=token, user=UserPublic(**user_dict))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    email = payload.email.strip().lower()
    conn = get_db_connection()
    try:
        row = conn.execute(
            "SELECT id, full_name, email, password_hash, role, created_at FROM users WHERE email = ?",
            (email,),
        ).fetchone()
    finally:
        conn.close()

    if not row or not verify_password(payload.password, row["password_hash"]):
        record_audit_log(
            action="login_failed",
            resource_type="auth",
            resource_id=email,
            actor_email=email,
            details={"reason": "invalid_credentials"},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user_dict = {
        "id": row["id"],
        "full_name": row["full_name"],
        "email": row["email"],
        "role": row["role"],
        "created_at": row["created_at"],
    }
    token = create_access_token(user_dict["id"], user_dict["email"], user_dict["role"])
    record_audit_log(
        action="login_success",
        resource_type="auth",
        resource_id=str(user_dict["id"]),
        actor_email=user_dict["email"],
    )
    return AuthResponse(access_token=token, user=UserPublic(**user_dict))


@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    """Record logout in audit logs; client discards the bearer JWT."""
    record_audit_log(
        action="logout",
        resource_type="auth",
        resource_id=str(current_user["id"]),
        actor_email=current_user["email"],
    )
    return {"status": "signed_out", "email": current_user["email"]}


@router.get("/me", response_model=UserPublic)
def get_me(current_user: dict = Depends(get_current_user)):
    return UserPublic(**current_user)


@router.get("/audit-logs", response_model=List[AuditLogItem])
def get_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    current_user: dict = Depends(get_current_user),
):
    del current_user  # Requires valid authenticated investigator
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT id, actor_email, action, resource_type, resource_id, details_json, created_at
            FROM audit_logs
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    finally:
        conn.close()

    items: List[AuditLogItem] = []
    for row in rows:
        try:
            details = json.loads(row["details_json"] or "{}")
        except json.JSONDecodeError:
            details = {}
        items.append(
            AuditLogItem(
                id=row["id"],
                actor_email=row["actor_email"],
                action=row["action"],
                resource_type=row["resource_type"],
                resource_id=row["resource_id"],
                details=details,
                created_at=row["created_at"],
            )
        )
    return items

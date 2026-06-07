import secrets
import urllib.parse
from datetime import datetime, timedelta, timezone
from typing import Annotated

import httpx
import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from jose import jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db import get_db
from app.deps import get_current_user
from app.models.user import User
from app.services import audit as audit_svc

router = APIRouter(prefix="/auth", tags=["auth"])


def _user_response(user: User) -> dict:
    return {
        "id": str(user.id),
        "email": user.google_email,
        "display_name": user.display_name,
        "avatar_url": user.avatar_url,
        "role": user.role,
        "requires_consent": user.consent_acknowledged_at is None,
    }


@router.get("/me")
async def me(
    user: Annotated[User, Depends(get_current_user)],
) -> dict:
    return _user_response(user)


@router.post("/acknowledge-consent")
async def acknowledge_consent(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Record that the user has read and accepted the privacy notice.

    Idempotent — calling it again when already acknowledged is a no-op.
    """
    now = datetime.now(timezone.utc)
    if user.consent_acknowledged_at is None:
        user.consent_acknowledged_at = now
        await session.commit()
        await session.refresh(user)
        await audit_svc.log(
            action="consent_acknowledged",
            user_id=user.id,
            details={"acknowledged_at": now.isoformat()},
        )
    return _user_response(user)


@router.post("/logout")
async def logout(
    response: Response,
    user: Annotated[User, Depends(get_current_user)],
) -> dict:
    await audit_svc.log(action="logout", user_id=user.id)
    response.delete_cookie("access_token", httponly=True, samesite="none")
    return {"status": "ok"}

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"

STATE_TTL = 300  # seconds — CSRF state lives 5 minutes
TOKEN_TTL_HOURS = 8


def _create_jwt(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "email": user.google_email,
        "role": user.role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=TOKEN_TTL_HOURS)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


@router.get("/google/login")
async def google_login(request: Request) -> RedirectResponse:
    state = secrets.token_urlsafe(16)

    r = aioredis.from_url(settings.redis_cache_url, decode_responses=True)
    try:
        await r.setex(f"oauth_state:{state}", STATE_TTL, "1")
    finally:
        await r.aclose()

    redirect_uri = settings.google_redirect_uri or str(request.url_for("google_callback"))
    params: dict[str, str] = {
        "client_id": settings.google_oauth_client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "online",
    }
    if settings.google_workspace_domain:
        params["hd"] = settings.google_workspace_domain

    return RedirectResponse(f"{GOOGLE_AUTH_URL}?{urllib.parse.urlencode(params)}")


@router.get("/google/callback", name="google_callback")
async def google_callback(
    request: Request,
    code: str,
    state: str,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    # Validate CSRF state (atomic get-and-delete)
    r = aioredis.from_url(settings.redis_cache_url, decode_responses=True)
    try:
        stored = await r.getdel(f"oauth_state:{state}")
    finally:
        await r.aclose()
    if not stored:
        raise HTTPException(status_code=400, detail="Invalid or expired OAuth state")

    # Exchange authorization code for tokens
    redirect_uri = settings.google_redirect_uri or str(request.url_for("google_callback"))
    async with httpx.AsyncClient() as client:
        token_resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.google_oauth_client_id,
                "client_secret": settings.google_oauth_client_secret,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
        )
    if token_resp.status_code != 200:
        raise HTTPException(status_code=502, detail="Failed to exchange OAuth code")
    tokens = token_resp.json()

    # Fetch canonical userinfo from Google
    async with httpx.AsyncClient() as client:
        info_resp = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {tokens['access_token']}"},
        )
    if info_resp.status_code != 200:
        raise HTTPException(status_code=502, detail="Failed to fetch Google userinfo")
    info = info_resp.json()

    # Require email_verified (Gotcha 7 — hd alone is not sufficient)
    if not info.get("email_verified"):
        raise HTTPException(status_code=403, detail="Google account email is not verified")

    # Enforce workspace domain restriction
    if settings.google_workspace_domain:
        hd_claim = info.get("hd", "")
        email_domain = info.get("email", "").split("@")[-1]
        if (
            hd_claim != settings.google_workspace_domain
            and email_domain != settings.google_workspace_domain
        ):
            raise HTTPException(
                status_code=403,
                detail="Account is not from the allowed Google Workspace domain",
            )

    # Upsert the users row
    email: str = info["email"]
    sub: str = info.get("sub", "")
    result = await session.execute(select(User).where(User.google_email == email))
    user = result.scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if user is None:
        user = User(
            google_email=email,
            google_sub=sub,
            display_name=info.get("name"),
            avatar_url=info.get("picture"),
            role="L1",
            last_login_at=now,
        )
        session.add(user)
    else:
        user.google_sub = sub
        user.display_name = info.get("name")
        user.avatar_url = info.get("picture")
        user.last_login_at = now

    await session.commit()
    await session.refresh(user)

    await audit_svc.log(
        action="login",
        user_id=user.id,
        details={"email": user.google_email},
    )

    token = _create_jwt(user)

    # Set httpOnly cookie and redirect to the chat UI.
    # cookie_domain=.decomplica.tech lets the cookie be read by chat.decomplica.tech
    # even though it was set by api.decomplica.tech.
    frontend_url = settings.cors_origins[0] if settings.cors_origins else "/"
    response = RedirectResponse(url=f"{frontend_url}/chat")
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="none",
        max_age=TOKEN_TTL_HOURS * 3600,
        domain=settings.cookie_domain or None,
    )
    return response

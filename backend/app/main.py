import logging
from contextlib import asynccontextmanager

import redis.asyncio as aioredis
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import settings
from app.context import request_ip, request_ua
from app.db import engine, session_factory
from app.routers import admin, auth, chat, conversations, models as models_router, quota as quota_router, reveal
import app.services.classifier as classifier

_log = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: load classifier rules at startup, clean up on shutdown."""
    # Load data-classification rules into the in-process cache (§7.6).
    # A transient DB failure here is non-fatal: detect_tier() will default to
    # TIER_1_PUBLIC until the admin triggers a reload.
    try:
        async with session_factory() as session:
            count = await classifier.load_rules(session)
            _log.info("Classifier ready: %d rules loaded.", count)
    except Exception:
        _log.exception(
            "Failed to load classifier rules at startup — defaulting to TIER_1_PUBLIC."
        )

    # Ping the local model server at startup — non-fatal, mirrors the classifier pattern above.
    try:
        from app.llm.router import get_router, LOCAL_MODEL_CODE
        reachable = await get_router().get(LOCAL_MODEL_CODE).ping()
        if reachable:
            _log.info("Local model OK at %s (model: %s)", settings.llm_primary_url, settings.llm_primary_model)
        else:
            _log.warning(
                "Local model unreachable at %s — chat requests will fail until it is reachable.",
                settings.llm_primary_url,
            )
    except Exception:
        _log.exception("Error pinging local model at startup.")

    yield
    # (shutdown teardown goes here if needed)


class RequestContextMiddleware(BaseHTTPMiddleware):
    """Capture IP and User-Agent into context vars for the duration of each request."""

    async def dispatch(self, request: Request, call_next):
        forwarded_for = request.headers.get("X-Forwarded-For")
        ip = forwarded_for.split(",")[0].strip() if forwarded_for else (
            request.client.host if request.client else None
        )
        ua = request.headers.get("User-Agent")
        tok_ip = request_ip.set(ip)
        tok_ua = request_ua.set(ua)
        try:
            return await call_next(request)
        finally:
            request_ip.reset(tok_ip)
            request_ua.reset(tok_ua)


app = FastAPI(title="AI Gateway", version="0.1.0", lifespan=lifespan)

# RequestContextMiddleware must be outermost so context vars are set before
# any route handler or other middleware runs.
app.add_middleware(RequestContextMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(conversations.router)
app.include_router(models_router.router)
app.include_router(quota_router.router)
app.include_router(reveal.router)
app.include_router(admin.router)


@app.get("/health")
async def health() -> dict[str, str]:
    db_status = "error"
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception:
        pass

    redis_status = "error"
    try:
        r = aioredis.from_url(settings.redis_cache_url)
        await r.ping()
        await r.aclose()
        redis_status = "ok"
    except Exception:
        pass

    llm_status = "error"
    try:
        from app.llm.router import get_router, LOCAL_MODEL_CODE
        llm_status = "ok" if await get_router().get(LOCAL_MODEL_CODE).ping() else "error"
    except Exception:
        pass

    # DB + Redis are authoritative for overall status; a down model is degraded, not critical.
    overall = "ok" if db_status == "ok" and redis_status == "ok" else "degraded"
    return {"status": overall, "db": db_status, "redis": redis_status, "llm": llm_status}

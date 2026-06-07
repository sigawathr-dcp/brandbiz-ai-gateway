"""
app/services/audit.py

Async audit logger — enqueues to Celery 'audit' queue.

§7.3 contract:
- audit_log is append-only; no update or delete ever touches it
- writes are async (Celery, acks_late=True) so they cannot slow user requests
- fire-and-forget: if the broker is temporarily unreachable, log a warning
  and continue — the user request must not fail due to audit
"""
from __future__ import annotations

import logging
import uuid
from typing import Any

from app.context import request_ip, request_ua
from app.workers.audit_writer import write_audit_log

logger = logging.getLogger(__name__)


async def log(
    *,
    action: str,
    user_id: uuid.UUID | None,
    details: dict[str, Any] | None = None,
    actor_id: uuid.UUID | None = None,
    resource_type: str | None = None,
    resource_id: uuid.UUID | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None,
) -> None:
    """Enqueue an audit event. Never raises — broker failures are swallowed."""
    payload: dict[str, Any] = {
        "action": action,
        "user_id": str(user_id) if user_id else None,
        "actor_id": str(actor_id) if actor_id else None,
        "resource_type": resource_type,
        "resource_id": str(resource_id) if resource_id else None,
        "details": details,
        # Explicit params win; fall back to request-level context vars
        "ip_address": ip_address if ip_address is not None else request_ip.get(),
        "user_agent": user_agent if user_agent is not None else request_ua.get(),
    }
    try:
        write_audit_log.apply_async(args=[payload], queue="audit")
    except Exception:
        logger.warning(
            "audit enqueue failed action=%s user_id=%s", action, user_id, exc_info=True
        )

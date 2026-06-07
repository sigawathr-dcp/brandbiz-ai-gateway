"""Celery task: consume from the 'audit' queue and write to audit_log.

Design notes:
- acks_late=True + reject_on_worker_lost=True → at-least-once delivery (§7.3)
- asyncpg is event-loop-bound, so each task call gets a fresh async engine
  via asyncio.run(). At 100-user scale this is fine; revisit if throughput
  exceeds ~50 audit writes/second.
- audit_log is append-only — no UPDATE or DELETE here (§7.3).
"""
from __future__ import annotations

import asyncio
import logging
import uuid
from typing import Any

from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(
    name="app.workers.audit_writer.write_audit_log",
    queue="audit",
    acks_late=True,
    reject_on_worker_lost=True,
)
def write_audit_log(payload: dict[str, Any]) -> None:
    """Insert one row into audit_log. Idempotency is not required — duplicate rows are safe."""
    asyncio.run(_insert_row(payload))


async def _insert_row(payload: dict[str, Any]) -> None:
    from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

    from app.config import settings
    from app.models.audit import AuditLog

    engine = create_async_engine(settings.database_url, pool_size=1, max_overflow=0)
    try:
        sf = async_sessionmaker(engine, expire_on_commit=False)
        async with sf() as session:
            row = AuditLog(
                action=payload["action"],
                user_id=uuid.UUID(payload["user_id"]) if payload.get("user_id") else None,
                actor_id=uuid.UUID(payload["actor_id"]) if payload.get("actor_id") else None,
                resource_type=payload.get("resource_type"),
                resource_id=uuid.UUID(payload["resource_id"]) if payload.get("resource_id") else None,
                details=payload.get("details"),
                ip_address=payload.get("ip_address"),
                user_agent=payload.get("user_agent"),
            )
            session.add(row)
            await session.commit()
    finally:
        await engine.dispose()

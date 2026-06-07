"""Celery beat task: create the audit_log partition for 2 months from now.

Runs on the 1st of each month (see celery_app.beat_schedule).
Uses CREATE TABLE IF NOT EXISTS so reruns are safe.
Covers the gap between the last pre-provisioned partition (2027-12) and
whatever month the system is actually running in.
"""
from __future__ import annotations

import asyncio
import logging
from datetime import date, timedelta

from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)


def _first_of_month_plus(months: int) -> date:
    """Return the 1st of the month that is `months` ahead of today."""
    today = date.today()
    # Advance month by month to handle year roll-overs correctly.
    year, month = today.year, today.month
    month += months
    while month > 12:
        month -= 12
        year += 1
    return date(year, month, 1)


def _next_month_start(d: date) -> date:
    """Return the 1st of the month following `d`."""
    year, month = d.year, d.month + 1
    if month > 12:
        month = 1
        year += 1
    return date(year, month, 1)


@celery_app.task(
    name="app.workers.retention.create_audit_partition",
    queue="default",
    acks_late=True,
)
def create_audit_partition() -> None:
    """Idempotently provision the audit_log partition for 2 months from now."""
    asyncio.run(_create_partition())


async def _create_partition() -> None:
    from sqlalchemy.ext.asyncio import create_async_engine

    from app.config import settings

    target = _first_of_month_plus(2)
    next_target = _next_month_start(target)
    table_name = f"audit_log_{target.strftime('%Y_%m')}"

    engine = create_async_engine(settings.database_url, pool_size=1, max_overflow=0)
    try:
        async with engine.connect() as conn:
            await conn.execute(
                __import__("sqlalchemy").text(f"""
                    CREATE TABLE IF NOT EXISTS {table_name}
                        PARTITION OF audit_log
                        FOR VALUES FROM ('{target}') TO ('{next_target}')
                """)
            )
            await conn.commit()
        logger.info("audit_log partition %s ensured", table_name)
    finally:
        await engine.dispose()

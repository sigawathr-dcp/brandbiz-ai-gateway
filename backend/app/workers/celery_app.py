"""Celery application — shared by all worker queues.

Broker:  Redis DB 1 (§8.1 key-space separation)
Backend: Redis DB 2

task_acks_late=True gives at-least-once delivery: if a worker dies between
receiving a task and finishing it, the message is redelivered after the
visibility timeout (Section 7.3 requirement for audit writes).
"""
from celery import Celery
from celery.schedules import crontab

from app.config import settings

celery_app = Celery("ai_gateway")
celery_app.conf.update(
    broker_url=settings.redis_broker_url,
    result_backend=settings.redis_result_url,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    beat_schedule={
        # Run at midnight on the 1st of every month.
        # Creates the audit_log partition for 2 months ahead so there is
        # always at least one future partition ready before it is needed.
        "create-audit-partition-monthly": {
            "task": "app.workers.retention.create_audit_partition",
            "schedule": crontab(day_of_month="1", hour="0", minute="0"),
        },
    },
)

# Re-export the Celery app so `celery -A app.workers` resolves correctly.
# Celery looks for app.workers.celery; the real instance lives in celery_app.py.
from app.workers.celery_app import celery_app as celery  # noqa: F401

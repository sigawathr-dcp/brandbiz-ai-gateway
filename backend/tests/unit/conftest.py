import os
import sys
from types import ModuleType
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

# Required env vars must be set before any app module loads Settings()
os.environ.setdefault("POSTGRES_PASSWORD", "test")
os.environ.setdefault("ENCRYPTION_KEY", "dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==")
os.environ.setdefault("JWT_SECRET", "test-jwt-secret")

# asyncpg and redis are not installed in the local dev env; stub them at import time
for _mod in ("asyncpg", "redis", "redis.asyncio"):
    if _mod not in sys.modules:
        sys.modules[_mod] = ModuleType(_mod)

# celery is not installed in the local dev env; stub it so worker modules are importable
if "celery" not in sys.modules:
    _celery_stub = MagicMock()
    sys.modules["celery"] = _celery_stub
    sys.modules["celery.app"] = _celery_stub.app
    sys.modules["celery.schedules"] = _celery_stub.schedules
    sys.modules["celery.utils"] = _celery_stub.utils
    sys.modules["celery.utils.log"] = _celery_stub.utils.log

# Stub app.db so the engine isn't created at import time (no real DB in unit tests)
if "app.db" not in sys.modules:
    db_stub = ModuleType("app.db")
    db_stub.engine = MagicMock()
    db_stub.get_db = AsyncMock()
    sys.modules["app.db"] = db_stub


@pytest.fixture(autouse=True)
def _silence_audit_celery():
    """Prevent audit.log() from attempting a real broker connection in unit tests.

    Yields the MagicMock so tests can assert on call_args_list when needed.
    Tests in test_audit.py use their own nested patches for finer-grained control.
    """
    with patch("app.workers.audit_writer.write_audit_log.apply_async") as mock_apply:
        yield mock_apply

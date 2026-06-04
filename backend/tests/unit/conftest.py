import os
import sys
from types import ModuleType
from unittest.mock import AsyncMock, MagicMock

# Required env vars must be set before any app module loads Settings()
os.environ.setdefault("POSTGRES_PASSWORD", "test")
os.environ.setdefault("ENCRYPTION_KEY", "dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdGtleQ==")
os.environ.setdefault("JWT_SECRET", "test-jwt-secret")

# asyncpg and redis are not installed in the local dev env; stub them at import time
for _mod in ("asyncpg", "redis", "redis.asyncio"):
    if _mod not in sys.modules:
        sys.modules[_mod] = ModuleType(_mod)

# Stub app.db so the engine isn't created at import time (no real DB in unit tests)
if "app.db" not in sys.modules:
    db_stub = ModuleType("app.db")
    db_stub.engine = MagicMock()
    db_stub.get_db = AsyncMock()
    sys.modules["app.db"] = db_stub

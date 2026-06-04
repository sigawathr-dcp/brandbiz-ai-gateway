import os
import uuid
from datetime import datetime, timezone

import pytest
from jose import jwt

# Provide required env vars before importing app modules
os.environ.setdefault("POSTGRES_PASSWORD", "test")
os.environ.setdefault("ENCRYPTION_KEY", "dGVzdGtleXRlc3RrZXl0ZXN0a2V5dGVzdA==")  # 32-byte base64
os.environ.setdefault("JWT_SECRET", "test-jwt-secret-for-unit-tests-only")

from app.models.user import User  # noqa: E402
from app.routers.auth import TOKEN_TTL_HOURS, _create_jwt  # noqa: E402


def _make_user(**kwargs) -> User:
    defaults = {
        "id": uuid.uuid4(),
        "google_email": "alice@company.com",
        "role": "L1",
    }
    defaults.update(kwargs)
    return User(**defaults)


def test_create_jwt_contains_expected_claims():
    user = _make_user()
    secret = os.environ["JWT_SECRET"]
    token = _create_jwt(user)
    payload = jwt.decode(token, secret, algorithms=["HS256"])

    assert payload["sub"] == str(user.id)
    assert payload["email"] == "alice@company.com"
    assert payload["role"] == "L1"


def test_create_jwt_expiry_is_eight_hours():
    user = _make_user()
    token = _create_jwt(user)
    secret = os.environ["JWT_SECRET"]
    payload = jwt.decode(token, secret, algorithms=["HS256"])

    delta = payload["exp"] - payload["iat"]
    assert abs(delta - TOKEN_TTL_HOURS * 3600) < 5  # within 5 seconds


def test_create_jwt_role_preserved():
    for role in ("L1", "L2", "L3", "L4", "L5", "L6", "ADMIN"):
        user = _make_user(role=role)
        token = _create_jwt(user)
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=["HS256"])
        assert payload["role"] == role


def test_create_jwt_unique_per_user():
    u1 = _make_user(google_email="a@company.com")
    u2 = _make_user(google_email="b@company.com")
    assert _create_jwt(u1) != _create_jwt(u2)


def test_create_jwt_tampered_secret_raises():
    user = _make_user()
    token = _create_jwt(user)
    with pytest.raises(Exception):
        jwt.decode(token, "wrong-secret", algorithms=["HS256"])

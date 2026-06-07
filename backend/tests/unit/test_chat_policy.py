"""Orchestration-level test for the downgrade → audit → SSE path (Task 2.2).

Fidelity note:
    This test uses a mocked AsyncSession (no real Postgres), which means it
    proves control flow and data shapes but not actual SQL execution or partition
    routing. A true DB-backed E2E test is deferred until an integration harness
    exists (planned alongside Task 2.4).

Thai national ID acceptance case (integration acceptance criterion):
    Sending model=claude-sonnet-4 with a Thai national ID in the message must:
    - succeed (no exception)
    - result in model_code=qwen2.5-14b-local (downgraded)
    - write an audit row with action="tier_blocked",
      details["model_used"]="qwen2.5-14b-local",
      details["model_requested"]="claude-sonnet-4"
"""

from __future__ import annotations

import json
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, call, patch

import pytest

import app.services.classifier as classifier_module
from app.llm.router import LOCAL_MODEL_CODE
from app.models.classification import DataTier
from app.models.user import User
from app.services.chat_policy import PreparedChat, prepare_chat
from app.services.classifier import _compile_rules


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

def _make_user(role: str = "L3") -> User:
    user = MagicMock(spec=User)
    user.id = uuid.uuid4()
    user.role = role
    return user


def _thai_id_row():
    return SimpleNamespace(
        name="Thai National ID",
        pattern_type="regex",
        pattern=r"\d-\d{4}-\d{5}-\d{2}-\d",
        detected_tier="TIER_3_CONFIDENTIAL",
    )


@pytest.fixture(autouse=True)
def seed_classifier():
    """Load the Thai-ID rule into the in-process classifier cache."""
    classifier_module._RULES = _compile_rules([_thai_id_row()])
    yield
    classifier_module._RULES = []


def _active_model_result(code: str) -> MagicMock:
    model = MagicMock()
    model.is_active = True
    model.code = code
    r = MagicMock()
    r.scalar_one_or_none.return_value = model
    return r


def _empty_history_session(model_code: str = "claude-sonnet-4") -> AsyncMock:
    """
    Session mock that satisfies:
    - load_history_messages: one execute for Conversation (None → new conv created),
      one for Message list (empty)
    - _get_model: returns active model for `model_code`
    The session is reused so we track all add() calls.
    """
    conv = MagicMock()
    conv.id = uuid.uuid4()

    # Conversation lookup → None (triggers creation)
    conv_result = MagicMock()
    conv_result.scalar_one_or_none.return_value = None

    # Message history → empty
    msg_result = MagicMock()
    scalars = MagicMock()
    scalars.all.return_value = []
    msg_result.scalars.return_value = scalars

    # _get_model → active external model
    model_result = _active_model_result(model_code)

    session = AsyncMock()
    session.execute = AsyncMock(side_effect=[conv_result, msg_result, model_result])
    # flush() resolves the Conversation insert — give the conv a real id
    async def _flush():
        # After flush, the Conversation added via session.add() needs an id.
        # We patch it by inspecting the add calls below in the test.
        pass
    session.flush = AsyncMock(side_effect=_flush)
    session.commit = AsyncMock()
    session.add = MagicMock()  # synchronous — collects all added ORM objects
    return session, conv.id


# ---------------------------------------------------------------------------
# Core acceptance test: Thai ID with claude-sonnet-4 → downgrade → tier_blocked audit
# ---------------------------------------------------------------------------

class TestThaiIDDowngrade:
    async def test_downgrade_writes_tier_blocked_audit(self, _silence_audit_celery):
        """
        Sending a message containing a Thai national ID (TIER_3) with
        model=claude-sonnet-4 must:
        - return PreparedChat with model_code=local and downgrade_to_local=True
        - enqueue a tier_blocked audit event (via Celery, no direct DB write)
        - also enqueue a pii_detected event for TIER_3 content
        """
        user = _make_user("L3")
        session, _conv_id = _empty_history_session("claude-sonnet-4")

        # Valid Thai ID that passes the mod-11 checksum
        thai_id_content = "My ID is 1-2345-67890-12-1, please help."

        prepared = await prepare_chat(
            session=session,
            user=user,
            conversation_id=None,
            user_content=thai_id_content,
            requested_model="claude-sonnet-4",
        )

        # Policy decision
        assert prepared.model_code == LOCAL_MODEL_CODE
        assert prepared.downgrade_to_local is True

        # Audit events go to Celery now (Task 2.4) — no AuditLog added to session
        payloads = [
            c.kwargs["args"][0] for c in _silence_audit_celery.call_args_list
        ]
        actions = [p["action"] for p in payloads]
        assert "pii_detected" in actions, f"Expected pii_detected, got {actions}"
        assert "tier_blocked" in actions, f"Expected tier_blocked, got {actions}"

        tier_blocked = next(p for p in payloads if p["action"] == "tier_blocked")
        assert tier_blocked["details"]["model_used"] == LOCAL_MODEL_CODE
        assert tier_blocked["details"]["model_requested"] == "claude-sonnet-4"
        assert tier_blocked["user_id"] == str(user.id)

        # Session still committed — for the conversation row created in load_history
        session.commit.assert_called_once()

    async def test_downgrade_reasons_contain_tier_blocks_external(self):
        user = _make_user("L3")
        session, _ = _empty_history_session("claude-sonnet-4")
        session.add = MagicMock()

        prepared = await prepare_chat(
            session=session,
            user=user,
            conversation_id=None,
            user_content="My ID is 1-2345-67890-12-1",
            requested_model="claude-sonnet-4",
        )
        assert "tier_blocks_external" in prepared.reasons


# ---------------------------------------------------------------------------
# Auto-model → always local (no DB calls for policy needed)
# ---------------------------------------------------------------------------

class TestAutoModel:
    async def test_auto_model_stays_local(self):
        """model='auto' resolves to LOCAL_MODEL_CODE before decide()."""
        user = _make_user("L1")

        conv_result = MagicMock()
        conv_result.scalar_one_or_none.return_value = None
        msg_result = MagicMock()
        scalars = MagicMock()
        scalars.all.return_value = []
        msg_result.scalars.return_value = scalars

        session = AsyncMock()
        session.execute = AsyncMock(side_effect=[conv_result, msg_result])
        session.flush = AsyncMock()
        session.commit = AsyncMock()
        session.add = MagicMock()

        prepared = await prepare_chat(
            session=session,
            user=user,
            conversation_id=None,
            user_content="Hello!",
            requested_model="auto",
        )
        assert prepared.model_code == LOCAL_MODEL_CODE
        assert prepared.downgrade_to_local is False


# ---------------------------------------------------------------------------
# Deny path: Tier4 + low role → HTTPException(403)
# ---------------------------------------------------------------------------

class TestDenyPath:
    async def test_tier4_low_role_raises_403(self):
        from fastapi import HTTPException

        # Seed a Tier-4 keyword rule
        tier4_row = SimpleNamespace(
            name="Project Apollo",
            pattern_type="keyword",
            pattern="Project Apollo",
            detected_tier="TIER_4_RESTRICTED",
        )
        classifier_module._RULES = _compile_rules([tier4_row])

        user = _make_user("L3")  # not L5+, so Tier4 denies even local

        conv_result = MagicMock()
        conv_result.scalar_one_or_none.return_value = None
        msg_result = MagicMock()
        scalars = MagicMock()
        scalars.all.return_value = []
        msg_result.scalars.return_value = scalars

        session = AsyncMock()
        session.execute = AsyncMock(side_effect=[conv_result, msg_result])
        session.flush = AsyncMock()
        session.commit = AsyncMock()
        session.add = MagicMock()

        with pytest.raises(HTTPException) as exc:
            await prepare_chat(
                session=session,
                user=user,
                conversation_id=None,
                user_content="Project Apollo M&A target list",
                requested_model=LOCAL_MODEL_CODE,
            )
        assert exc.value.status_code == 403
        assert exc.value.detail["error"] == "policy_denied"
        assert "tier_4_requires_L5" in exc.value.detail["reasons"]


# ---------------------------------------------------------------------------
# SSE downgrade notice is emitted before content
# ---------------------------------------------------------------------------

class TestSSEDowngradeNotice:
    async def test_downgrade_notice_precedes_content(self):
        """The orchestrator emits a notice/downgrade_to_local event before LLM content."""
        import asyncio

        from app.agents.orchestrator import run_chat_stream

        # Fake streaming LLM client
        async def _fake_stream(messages, **_):
            from app.llm.base import ChatChunk
            yield ChatChunk(content="Hello", prompt_tokens=5, completion_tokens=3)

        fake_client = MagicMock()
        fake_client.stream_chat = _fake_stream

        # Minimal session for the orchestrator (no DB calls — history pre-loaded)
        session = AsyncMock()
        session.add = MagicMock()
        session.commit = AsyncMock()

        user_id = uuid.uuid4()
        conv_id = uuid.uuid4()

        events: list[dict] = []
        with patch("app.agents.orchestrator.get_router") as mock_router:
            mock_router.return_value.get.return_value = fake_client
            async for line in run_chat_stream(
                session=session,
                user_id=user_id,
                user=MagicMock(),
                resolved_conversation_id=conv_id,
                user_content="My ID is 1-2345-67890-12-1",
                model_code=LOCAL_MODEL_CODE,
                history=[],
                downgrade_to_local=True,
                reasons=["tier_blocks_external"],
            ):
                payload = json.loads(line.removeprefix("data: ").strip())
                events.append(payload)

        types_in_order = [e["type"] for e in events]
        assert "notice" in types_in_order
        assert "content" in types_in_order
        notice_idx = types_in_order.index("notice")
        content_idx = types_in_order.index("content")
        assert notice_idx < content_idx, "notice must precede content"

        notice = events[notice_idx]
        assert notice["event"] == "downgrade_to_local"
        assert notice["reason"] == "tier_blocks_external"

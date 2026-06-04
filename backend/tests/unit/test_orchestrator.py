"""Unit tests for the LangGraph chat orchestrator."""
import asyncio
import base64
import json
import secrets
import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

import app.crypto as app_crypto
from app.agents.orchestrator import ChatState, call_llm, load_history, run_chat_stream
from app.llm.base import ChatChunk

_TEST_KEY = base64.b64encode(secrets.token_bytes(32)).decode()


@pytest.fixture(autouse=True)
def setup_crypto_key(monkeypatch):
    """Ensure a valid 256-bit key is available for all orchestrator tests."""
    monkeypatch.setenv("ENCRYPTION_KEY", _TEST_KEY)
    monkeypatch.setenv("ENCRYPTION_KEY_VERSION", "1")
    app_crypto._key_store = None
    yield
    app_crypto._key_store = None


# ---------------------------------------------------------------------------
# Shared fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def mock_session():
    session = AsyncMock()
    session.add = MagicMock()
    session.flush = AsyncMock()
    session.commit = AsyncMock()
    return session


@pytest.fixture
def user_id() -> uuid.UUID:
    return uuid.uuid4()


@pytest.fixture
def conv_id() -> uuid.UUID:
    return uuid.uuid4()


# ---------------------------------------------------------------------------
# load_history tests
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_load_history_creates_new_conversation(mock_session, user_id):
    """When conversation_id is None a new Conversation row is added and flushed."""
    queue: asyncio.Queue = asyncio.Queue()
    new_id = uuid.uuid4()

    msg_result = MagicMock()
    msg_result.scalars.return_value.all.return_value = []
    mock_session.execute = AsyncMock(return_value=msg_result)

    with patch("app.agents.orchestrator.Conversation") as MockConv:
        fake_conv = MagicMock()
        fake_conv.id = new_id
        MockConv.return_value = fake_conv

        state: ChatState = {
            "session": mock_session,
            "user_id": user_id,
            "conversation_id": None,
            "user_content": "hello",
            "model_code": "qwen2.5-14b-local",
            "chunk_queue": queue,
        }
        result = await load_history(state)

    mock_session.add.assert_called_once()
    mock_session.flush.assert_called_once()
    assert result["resolved_conversation_id"] == new_id
    assert result["history"] == []


@pytest.mark.asyncio
async def test_load_history_puts_start_event_in_queue(mock_session, user_id):
    """After resolving a conversation, a start event is put in the queue."""
    queue: asyncio.Queue = asyncio.Queue()

    msg_result = MagicMock()
    msg_result.scalars.return_value.all.return_value = []
    mock_session.execute = AsyncMock(return_value=msg_result)

    with patch("app.agents.orchestrator.Conversation") as MockConv:
        fake_conv = MagicMock()
        fake_conv.id = uuid.uuid4()
        MockConv.return_value = fake_conv

        state: ChatState = {
            "session": mock_session,
            "user_id": user_id,
            "conversation_id": None,
            "user_content": "hello",
            "model_code": "qwen2.5-14b-local",
            "chunk_queue": queue,
        }
        await load_history(state)

    assert not queue.empty()
    parsed = json.loads(queue.get_nowait())
    assert parsed["type"] == "start"
    assert "conversation_id" in parsed
    assert parsed["model"] == "qwen2.5-14b-local"


@pytest.mark.asyncio
async def test_load_history_decrypts_existing_messages(mock_session, user_id, conv_id):
    """Messages stored as ciphertext are decrypted into plaintext history."""
    queue: asyncio.Queue = asyncio.Queue()

    ct1, n1, t1, kv1 = app_crypto.encrypt("Hello from user")
    ct2, n2, t2, kv2 = app_crypto.encrypt("Response from AI")

    def _fake_msg(role, ct, n, t, kv):
        m = MagicMock()
        m.role = role
        m.content_ciphertext = ct
        m.content_nonce = n
        m.content_tag = t
        m.key_version = kv
        return m

    conv_result = MagicMock()
    conv_result.scalar_one_or_none.return_value = MagicMock(id=conv_id)

    msg_result = MagicMock()
    msg_result.scalars.return_value.all.return_value = [
        _fake_msg("user", ct1, n1, t1, kv1),
        _fake_msg("assistant", ct2, n2, t2, kv2),
    ]

    mock_session.execute = AsyncMock(side_effect=[conv_result, msg_result])

    state: ChatState = {
        "session": mock_session,
        "user_id": user_id,
        "conversation_id": conv_id,
        "user_content": "next message",
        "model_code": "qwen2.5-14b-local",
        "chunk_queue": queue,
    }
    result = await load_history(state)

    assert result["history"] == [
        {"role": "user", "content": "Hello from user"},
        {"role": "assistant", "content": "Response from AI"},
    ]


# ---------------------------------------------------------------------------
# call_llm tests
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_call_llm_adds_two_encrypted_messages(mock_session, user_id, conv_id):
    """One user row and one assistant row are added to the DB session."""
    queue: asyncio.Queue = asyncio.Queue()

    async def fake_stream(messages, **opts):
        yield ChatChunk(content="Hi", prompt_tokens=5, completion_tokens=1, finish_reason="stop")

    mock_client = MagicMock()
    mock_client.stream_chat = fake_stream

    with patch("app.agents.orchestrator.get_router") as mock_router:
        mock_router.return_value.get.return_value = mock_client

        state: ChatState = {
            "session": mock_session,
            "user_id": user_id,
            "resolved_conversation_id": conv_id,
            "conversation_id": None,
            "user_content": "hello",
            "model_code": "qwen2.5-14b-local",
            "chunk_queue": queue,
            "history": [],
        }
        result = await call_llm(state)

    assert mock_session.add.call_count == 2
    mock_session.commit.assert_called_once()
    assert result["full_response"] == "Hi"
    assert result["tokens_input"] == 5
    assert result["tokens_output"] == 1


@pytest.mark.asyncio
async def test_call_llm_content_is_encrypted_not_plaintext(mock_session, user_id, conv_id):
    """The Message objects added to the session contain ciphertext, not plaintext."""
    queue: asyncio.Queue = asyncio.Queue()

    async def fake_stream(messages, **opts):
        yield ChatChunk(content="Secret answer", finish_reason="stop")

    mock_client = MagicMock()
    mock_client.stream_chat = fake_stream

    with patch("app.agents.orchestrator.get_router") as mock_router:
        mock_router.return_value.get.return_value = mock_client

        state: ChatState = {
            "session": mock_session,
            "user_id": user_id,
            "resolved_conversation_id": conv_id,
            "conversation_id": None,
            "user_content": "secret question",
            "model_code": "qwen2.5-14b-local",
            "chunk_queue": queue,
            "history": [],
        }
        await call_llm(state)

    added_messages = [call.args[0] for call in mock_session.add.call_args_list]
    for msg in added_messages:
        # content_ciphertext must be bytes and must NOT equal the plaintext
        assert isinstance(msg.content_ciphertext, bytes)
        assert msg.content_ciphertext != b"secret question"
        assert msg.content_ciphertext != b"Secret answer"
        # Decrypting must yield the original plaintext
        plaintext = app_crypto.decrypt(
            msg.content_ciphertext, msg.content_nonce, msg.content_tag, msg.key_version
        )
        assert plaintext in ("secret question", "Secret answer")


@pytest.mark.asyncio
async def test_call_llm_puts_chunks_and_done_in_queue(mock_session, user_id, conv_id):
    """Content chunks and a final done event are put in the queue, then a sentinel."""
    queue: asyncio.Queue = asyncio.Queue()

    async def fake_stream(messages, **opts):
        yield ChatChunk(content="Hello")
        yield ChatChunk(content=" world", finish_reason="stop", prompt_tokens=5, completion_tokens=2)

    mock_client = MagicMock()
    mock_client.stream_chat = fake_stream

    with patch("app.agents.orchestrator.get_router") as mock_router:
        mock_router.return_value.get.return_value = mock_client

        state: ChatState = {
            "session": mock_session,
            "user_id": user_id,
            "resolved_conversation_id": conv_id,
            "conversation_id": None,
            "user_content": "test",
            "model_code": "qwen2.5-14b-local",
            "chunk_queue": queue,
            "history": [],
        }
        await call_llm(state)

    items = []
    while not queue.empty():
        item = queue.get_nowait()
        if item is None:
            break
        items.append(json.loads(item))

    content_chunks = [i for i in items if i["type"] == "content"]
    assert len(content_chunks) == 2
    assert content_chunks[0]["delta"] == "Hello"
    assert content_chunks[1]["delta"] == " world"

    done = [i for i in items if i["type"] == "done"]
    assert len(done) == 1
    assert done[0]["tokens_input"] == 5
    assert done[0]["tokens_output"] == 2


# ---------------------------------------------------------------------------
# run_chat_stream tests
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_run_chat_stream_yields_formatted_sse(mock_session, user_id):
    """run_chat_stream wraps queue events as SSE lines (data: ...\\n\\n)."""

    async def fake_graph_safe(state: ChatState) -> None:
        q = state["chunk_queue"]
        await q.put('{"type":"start","conversation_id":"abc","model":"qwen2.5-14b-local"}')
        await q.put('{"type":"content","delta":"Hi"}')
        await q.put('{"type":"done","tokens_input":5,"tokens_output":1}')
        await q.put(None)

    with patch("app.agents.orchestrator._run_graph_safe", fake_graph_safe):
        events = []
        async for line in run_chat_stream(
            session=mock_session,
            user_id=user_id,
            conversation_id=None,
            user_content="hello",
        ):
            events.append(line)

    assert len(events) == 3
    assert all(e.startswith("data: ") and e.endswith("\n\n") for e in events)

    parsed = [json.loads(e[6:]) for e in events]
    assert parsed[0]["type"] == "start"
    assert parsed[1]["type"] == "content"
    assert parsed[1]["delta"] == "Hi"
    assert parsed[2]["type"] == "done"

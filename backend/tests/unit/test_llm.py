"""Unit tests for LLM base, llamacpp adapter, and router."""
import json
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest

from app.llm.base import ChatChunk, ChatMessage, LLMProviderError
from app.llm.llamacpp import LlamaCppClient
from app.llm.router import LOCAL_MODEL_CODE, LLMRouter


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_sse_lines(*contents: str, include_usage: bool = True) -> list[str]:
    """Build fake SSE lines like llama.cpp server emits."""
    lines: list[str] = []
    for i, text in enumerate(contents):
        finish = "stop" if i == len(contents) - 1 else None
        chunk: dict = {
            "id": f"chunk-{i}",
            "object": "chat.completion.chunk",
            "model": "qwen2.5-14b-local",
            "choices": [{"index": 0, "delta": {"content": text}, "finish_reason": finish}],
        }
        if finish and include_usage:
            chunk["usage"] = {"prompt_tokens": 10, "completion_tokens": len(contents)}
        lines.append(f"data: {json.dumps(chunk)}")
    lines.append("data: [DONE]")
    return lines


async def _async_iter(items: list[str]):
    for item in items:
        yield item


# ---------------------------------------------------------------------------
# LlamaCppClient tests
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_stream_chat_yields_chunks():
    lines = _make_sse_lines("Hello", " world", "!")
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.aiter_lines = lambda: _async_iter(lines)

    mock_ctx = AsyncMock()
    mock_ctx.__aenter__ = AsyncMock(return_value=mock_response)
    mock_ctx.__aexit__ = AsyncMock(return_value=False)

    mock_client_ctx = AsyncMock()
    mock_client_ctx.__aenter__ = AsyncMock(return_value=MagicMock(stream=lambda *a, **kw: mock_ctx))
    mock_client_ctx.__aexit__ = AsyncMock(return_value=False)

    client = LlamaCppClient(base_url="http://localhost:8080", model="qwen2.5-14b-local")

    with patch("app.llm.llamacpp.httpx.AsyncClient", return_value=mock_client_ctx):
        chunks = []
        async for chunk in client.stream_chat([ChatMessage(role="user", content="Hi")]):
            chunks.append(chunk)

    assert len(chunks) == 3
    assert chunks[0].content == "Hello"
    assert chunks[1].content == " world"
    assert chunks[2].content == "!"
    assert chunks[2].finish_reason == "stop"


@pytest.mark.asyncio
async def test_stream_chat_last_chunk_has_usage():
    lines = _make_sse_lines("Answer", include_usage=True)
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.aiter_lines = lambda: _async_iter(lines)

    mock_ctx = AsyncMock()
    mock_ctx.__aenter__ = AsyncMock(return_value=mock_response)
    mock_ctx.__aexit__ = AsyncMock(return_value=False)

    mock_client_ctx = AsyncMock()
    mock_client_ctx.__aenter__ = AsyncMock(return_value=MagicMock(stream=lambda *a, **kw: mock_ctx))
    mock_client_ctx.__aexit__ = AsyncMock(return_value=False)

    client = LlamaCppClient(base_url="http://localhost:8080")

    with patch("app.llm.llamacpp.httpx.AsyncClient", return_value=mock_client_ctx):
        chunks = [c async for c in client.stream_chat([ChatMessage(role="user", content="Hi")])]

    last = chunks[-1]
    assert last.prompt_tokens == 10
    assert last.completion_tokens == 1


@pytest.mark.asyncio
async def test_stream_chat_http_error_raises():
    mock_response = MagicMock()
    mock_response.status_code = 500
    mock_response.aread = AsyncMock(return_value=b"Internal server error")

    mock_ctx = AsyncMock()
    mock_ctx.__aenter__ = AsyncMock(return_value=mock_response)
    mock_ctx.__aexit__ = AsyncMock(return_value=False)

    mock_client_ctx = AsyncMock()
    mock_client_ctx.__aenter__ = AsyncMock(return_value=MagicMock(stream=lambda *a, **kw: mock_ctx))
    mock_client_ctx.__aexit__ = AsyncMock(return_value=False)

    client = LlamaCppClient(base_url="http://localhost:8080")

    with patch("app.llm.llamacpp.httpx.AsyncClient", return_value=mock_client_ctx):
        with pytest.raises(LLMProviderError, match="500"):
            async for _ in client.stream_chat([ChatMessage(role="user", content="Hi")]):
                pass


@pytest.mark.asyncio
async def test_stream_chat_connect_error_raises_provider_error():
    client = LlamaCppClient(base_url="http://localhost:8080")

    with patch("app.llm.llamacpp.httpx.AsyncClient") as mock_cls:
        mock_cls.return_value.__aenter__ = AsyncMock(
            side_effect=httpx.ConnectError("Name or service not known")
        )
        mock_cls.return_value.__aexit__ = AsyncMock(return_value=False)

        with pytest.raises(LLMProviderError, match="unreachable"):
            async for _ in client.stream_chat([ChatMessage(role="user", content="Hi")]):
                pass


@pytest.mark.asyncio
async def test_stream_chat_timeout_raises_provider_error():
    client = LlamaCppClient(base_url="http://localhost:8080")

    with patch("app.llm.llamacpp.httpx.AsyncClient") as mock_cls:
        mock_cls.return_value.__aenter__ = AsyncMock(
            side_effect=httpx.TimeoutException("timed out")
        )
        mock_cls.return_value.__aexit__ = AsyncMock(return_value=False)

        with pytest.raises(LLMProviderError, match="unreachable"):
            async for _ in client.stream_chat([ChatMessage(role="user", content="Hi")]):
                pass


@pytest.mark.asyncio
async def test_stream_chat_skips_malformed_sse():
    lines = ["data: not-json", "data: [DONE]"]
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.aiter_lines = lambda: _async_iter(lines)

    mock_ctx = AsyncMock()
    mock_ctx.__aenter__ = AsyncMock(return_value=mock_response)
    mock_ctx.__aexit__ = AsyncMock(return_value=False)

    mock_client_ctx = AsyncMock()
    mock_client_ctx.__aenter__ = AsyncMock(return_value=MagicMock(stream=lambda *a, **kw: mock_ctx))
    mock_client_ctx.__aexit__ = AsyncMock(return_value=False)

    client = LlamaCppClient(base_url="http://localhost:8080")

    with patch("app.llm.llamacpp.httpx.AsyncClient", return_value=mock_client_ctx):
        chunks = [c async for c in client.stream_chat([ChatMessage(role="user", content="Hi")])]

    assert chunks == []


# ---------------------------------------------------------------------------
# LLMRouter tests
# ---------------------------------------------------------------------------

def test_router_returns_local_client():
    router = LLMRouter(primary_url="http://localhost:8080")
    client = router.get(LOCAL_MODEL_CODE)
    assert client is not None


def test_router_unknown_model_raises():
    router = LLMRouter(primary_url="http://localhost:8080")
    with pytest.raises(KeyError, match="claude-sonnet-4"):
        router.get("claude-sonnet-4")


def test_router_register_and_retrieve():
    router = LLMRouter(primary_url="http://localhost:8080")
    fake_client = MagicMock()
    router.register("test-model", fake_client)
    assert router.get("test-model") is fake_client

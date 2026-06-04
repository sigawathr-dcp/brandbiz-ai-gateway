import json
from typing import AsyncIterator

import httpx

from app.llm.base import ChatChunk, ChatMessage, LLMClient, LLMProviderError


class LlamaCppClient(LLMClient):
    def __init__(self, base_url: str, model: str = "local") -> None:
        self._base_url = base_url.rstrip("/")
        self._model = model

    async def stream_chat(
        self,
        messages: list[ChatMessage],
        **opts,
    ) -> AsyncIterator[ChatChunk]:
        payload: dict = {
            "model": self._model,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "stream": True,
            "stream_options": {"include_usage": True},
        }
        payload.update(opts)

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(connect=10.0, read=120.0, write=10.0, pool=5.0)) as client:
                async with client.stream(
                    "POST",
                    f"{self._base_url}/v1/chat/completions",
                    json=payload,
                ) as response:
                    if response.status_code != 200:
                        body = await response.aread()
                        raise LLMProviderError(
                            f"llamacpp returned {response.status_code}: {body.decode()}"
                        )
                    async for line in response.aiter_lines():
                        if not line.startswith("data: "):
                            continue
                        data = line[6:]
                        if data == "[DONE]":
                            return
                        try:
                            chunk = json.loads(data)
                        except json.JSONDecodeError:
                            continue
                        choices = chunk.get("choices", [])
                        if not choices:
                            continue
                        choice = choices[0]
                        delta = choice.get("delta", {})
                        content = delta.get("content") or ""
                        finish_reason = choice.get("finish_reason")
                        usage = chunk.get("usage")
                        yield ChatChunk(
                            content=content,
                            model=chunk.get("model"),
                            finish_reason=finish_reason,
                            prompt_tokens=usage["prompt_tokens"] if usage else None,
                            completion_tokens=usage["completion_tokens"] if usage else None,
                        )
        except LLMProviderError:
            raise
        except httpx.HTTPError as exc:
            raise LLMProviderError(f"llamacpp unreachable: {exc}") from exc

import asyncio
import json
from typing import AsyncIterator

import httpx

from app.llm.base import ChatChunk, ChatMessage, LLMClient, LLMProviderError

# Backoff delays (seconds) between connect retries: 0.5 s, 1.0 s, …
_RETRY_BACKOFF = [0.5 * (i + 1) for i in range(10)]


class LlamaCppClient(LLMClient):
    def __init__(
        self,
        base_url: str,
        model: str = "local",
        connect_timeout: float = 10.0,
        read_timeout: float = 120.0,
        connect_retries: int = 3,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._model = model
        self._connect_timeout = connect_timeout
        self._read_timeout = read_timeout
        self._connect_retries = max(connect_retries, 1)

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

        timeout = httpx.Timeout(
            connect=self._connect_timeout,
            read=self._read_timeout,
            write=self._connect_timeout,
            pool=5.0,
        )

        last_connect_exc: Exception | None = None

        for attempt in range(self._connect_retries):
            try:
                async with httpx.AsyncClient(timeout=timeout) as client:
                    async with client.stream(
                        "POST",
                        f"{self._base_url}/v1/chat/completions",
                        json=payload,
                    ) as response:
                        if response.status_code != 200:
                            body = await response.aread()
                            body_text = body.decode(errors="replace")[:400]
                            if response.status_code == 404 and (
                                "model" in body_text.lower() and "not found" in body_text.lower()
                            ):
                                raise LLMProviderError(
                                    f"Model '{self._model}' is not available on the local server. "
                                    "Run `ollama list` on the server to see available models."
                                )
                            raise LLMProviderError(
                                f"llamacpp returned {response.status_code}: {body_text}"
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
                # Stream completed successfully — exit the retry loop.
                return

            except LLMProviderError:
                raise

            except (httpx.ConnectError, httpx.ConnectTimeout, httpx.PoolTimeout) as exc:
                last_connect_exc = exc
                if attempt < self._connect_retries - 1:
                    await asyncio.sleep(_RETRY_BACKOFF[attempt])
                # continue to next attempt

            except httpx.ReadTimeout as exc:
                raise LLMProviderError(
                    "Local model timed out while generating a response."
                ) from exc

            except httpx.HTTPError as exc:
                raise LLMProviderError(f"llamacpp unreachable: {exc}") from exc

        # All connect attempts exhausted.
        raise LLMProviderError(
            f"Local model server is not reachable at {self._base_url}. "
            "Check that the model server is running and on the network."
        ) from last_connect_exc

    async def ping(self) -> bool:
        """Return True if the Ollama server is reachable and responding."""
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(3.0)) as client:
                r = await client.get(f"{self._base_url}/v1/models")
                return r.status_code == 200
        except Exception:
            return False

from typing import AsyncIterator

import openai

from app.llm.base import ChatChunk, ChatMessage, LLMClient, LLMProviderError


class OpenAIClient(LLMClient):
    def __init__(self, api_key: str, model: str) -> None:
        self._model = model
        self._client = openai.AsyncOpenAI(api_key=api_key)

    async def stream_chat(
        self,
        messages: list[ChatMessage],
        **opts,
    ) -> AsyncIterator[ChatChunk]:
        sdk_messages = [{"role": m.role, "content": m.content} for m in messages]

        kwargs: dict = {
            "model": self._model,
            "messages": sdk_messages,
            "stream": True,
            "stream_options": {"include_usage": True},
            **opts,
        }

        try:
            finish_reason: str | None = None
            prompt_tokens: int | None = None
            completion_tokens: int | None = None

            stream = await self._client.chat.completions.create(**kwargs)
            async for chunk in stream:
                if chunk.usage is not None:
                    prompt_tokens = chunk.usage.prompt_tokens
                    completion_tokens = chunk.usage.completion_tokens
                for choice in chunk.choices:
                    if choice.finish_reason is not None:
                        finish_reason = choice.finish_reason
                    if choice.delta.content:
                        yield ChatChunk(content=choice.delta.content, model=self._model)

            yield ChatChunk(
                content="",
                model=self._model,
                finish_reason=finish_reason,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
            )
        except openai.APIStatusError as exc:
            raise LLMProviderError(
                f"openai {exc.status_code}: {exc.message}"
            ) from exc
        except openai.APIConnectionError as exc:
            raise LLMProviderError(f"openai unreachable: {exc}") from exc

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import AsyncIterator


@dataclass
class ChatMessage:
    role: str  # "system" | "user" | "assistant"
    content: str


@dataclass
class ChatChunk:
    content: str
    model: str | None = None
    finish_reason: str | None = None
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    metadata: dict | None = None


class LLMProviderError(Exception):
    pass


class LLMClient(ABC):
    @abstractmethod
    def stream_chat(
        self,
        messages: list[ChatMessage],
        **opts,
    ) -> AsyncIterator[ChatChunk]:
        """Stream chat completions as ChatChunk deltas."""
        ...

    async def ping(self) -> bool:
        """Return True if the provider is reachable. External providers always return True."""
        return True

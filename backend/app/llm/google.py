import asyncio
from typing import AsyncIterator

from google import genai
from google.genai import errors as genai_errors
from google.genai import types as genai_types

from app.llm.base import ChatChunk, ChatMessage, LLMClient, LLMProviderError

_DEFAULT_TEXT_MODEL = "gemini-2.5-flash"
_DEFAULT_IMAGE_MODEL = "imagen-4.0-fast-generate-001"


class GoogleClient(LLMClient):
    def __init__(
        self,
        api_key: str,
        text_model: str = _DEFAULT_TEXT_MODEL,
        image_model: str = _DEFAULT_IMAGE_MODEL,
    ) -> None:
        self._text_model = text_model
        self._image_model = image_model
        self._client = genai.Client(api_key=api_key)

    async def stream_chat(
        self,
        messages: list[ChatMessage],
        **opts,
    ) -> AsyncIterator[ChatChunk]:
        system_text: str | None = None
        contents: list[dict] = []
        for m in messages:
            if m.role == "system":
                system_text = m.content
            else:
                role = "model" if m.role == "assistant" else "user"
                contents.append({"role": role, "parts": [{"text": m.content}]})

        config_args: dict = {}
        if system_text is not None:
            config_args["system_instruction"] = system_text
        if "max_tokens" in opts:
            config_args["max_output_tokens"] = opts.pop("max_tokens")
        config_args.update(opts)

        config: genai_types.GenerateContentConfig | None = (
            genai_types.GenerateContentConfig(**config_args) if config_args else None
        )

        try:
            prompt_tokens: int | None = None
            completion_tokens: int | None = None
            finish_reason: str | None = None

            async for chunk in self._client.aio.models.generate_content_stream(
                model=self._text_model,
                contents=contents,
                config=config,
            ):
                if chunk.text:
                    yield ChatChunk(content=chunk.text, model=self._text_model)
                if chunk.usage_metadata is not None:
                    um = chunk.usage_metadata
                    if um.prompt_token_count is not None:
                        prompt_tokens = um.prompt_token_count
                    if um.candidates_token_count is not None:
                        completion_tokens = um.candidates_token_count
                if chunk.candidates:
                    fr = chunk.candidates[0].finish_reason
                    if fr is not None:
                        fr_val = fr.value if hasattr(fr, "value") else 0
                        if fr_val != 0:
                            finish_reason = fr.name if hasattr(fr, "name") else str(fr)

            yield ChatChunk(
                content="",
                model=self._text_model,
                finish_reason=finish_reason,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
            )
        except genai_errors.APIError as exc:
            code = getattr(exc, "code", "unknown")
            raise LLMProviderError(f"google {code}: {exc}") from exc
        except LLMProviderError:
            raise
        except Exception as exc:
            raise LLMProviderError(f"google unreachable: {exc}") from exc

    async def generate_image(self, prompt: str) -> bytes:
        """Generate an image using Imagen. Returns raw image bytes (PNG/JPEG)."""
        try:
            response = await asyncio.to_thread(
                lambda: self._client.models.generate_images(
                    model=self._image_model,
                    prompt=prompt,
                    config=genai_types.GenerateImagesConfig(number_of_images=1),
                )
            )
            return response.generated_images[0].image.image_bytes
        except genai_errors.APIError as exc:
            code = getattr(exc, "code", "unknown")
            raise LLMProviderError(f"google {code}: {exc}") from exc
        except LLMProviderError:
            raise
        except Exception as exc:
            raise LLMProviderError(f"google unreachable: {exc}") from exc

    async def generate_image_gemini(self, prompt: str, model: str = "gemini-3.1-flash-image") -> bytes:
        """Generate an image via a Gemini model using generate_content with IMAGE modality.

        Unlike Imagen, this path uses the standard content-generation API and does
        not require a separately billed Imagen quota.
        """
        import base64 as _b64

        try:
            response = await asyncio.to_thread(
                lambda: self._client.models.generate_content(
                    model=model,
                    contents=prompt,
                    config=genai_types.GenerateContentConfig(
                        response_modalities=["IMAGE"],
                    ),
                )
            )
            for candidate in response.candidates or []:
                for part in (candidate.content.parts or []):
                    if part.inline_data is not None:
                        data = part.inline_data.data
                        # SDK may return bytes or a base64 string depending on version
                        if isinstance(data, (bytes, bytearray)):
                            return bytes(data)
                        return _b64.b64decode(data)
            raise LLMProviderError(
                f"Gemini model '{model}' returned no image data in the response"
            )
        except genai_errors.APIError as exc:
            code = getattr(exc, "code", "unknown")
            raise LLMProviderError(f"google {code}: {exc}") from exc
        except LLMProviderError:
            raise
        except Exception as exc:
            raise LLMProviderError(f"google unreachable: {exc}") from exc

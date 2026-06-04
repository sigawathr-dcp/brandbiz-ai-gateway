from functools import lru_cache

from app.llm.base import LLMClient

LOCAL_MODEL_CODE = "qwen2.5-14b-local"


class LLMRouter:
    def __init__(self, primary_url: str, primary_model: str = LOCAL_MODEL_CODE) -> None:
        from app.llm.llamacpp import LlamaCppClient

        self._clients: dict[str, LLMClient] = {
            LOCAL_MODEL_CODE: LlamaCppClient(base_url=primary_url, model=primary_model),
        }

    def get(self, model_code: str) -> LLMClient:
        client = self._clients.get(model_code)
        if client is None:
            raise KeyError(f"No LLM client registered for model code '{model_code}'")
        return client

    def register(self, model_code: str, client: LLMClient) -> None:
        self._clients[model_code] = client


@lru_cache
def get_router() -> LLMRouter:
    from app.config import get_settings

    return LLMRouter(primary_url=get_settings().llm_primary_url, primary_model=get_settings().llm_primary_model)

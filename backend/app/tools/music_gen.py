"""
app/tools/music_gen.py

Music generation tool — authorization helpers and Google Lyria integration.

Exported helpers used by the studio service.
Authorization is always delegated to PolicyEngine.decide() — never bypassed (§7.2).
"""
from __future__ import annotations

from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.llm.base import LLMProviderError
from app.llm.google import GoogleClient
from app.models.classification import DataTier
from app.models.user import User
from app.services.policy_engine import PolicyDecision, PolicyEngine
from app.tools.image_gen import bytes_to_data_url

# Matches the model_catalog.code seeded by migration 0016.
MUSIC_MODEL_CODE = "lyria-3-clip-preview"


async def authorize_music(
    session: AsyncSession,
    user: User,
    tier: DataTier,
) -> PolicyDecision:
    """Run PolicyEngine.decide() for MUSIC_MODEL_CODE.

    Callers must check music_authorized(decision) on the result before proceeding.
    Passes estimated_input_tokens=0 — music generation is not token-quota-gated.
    """
    return await PolicyEngine(session).decide(user, MUSIC_MODEL_CODE, tier, 0)


def music_authorized(decision: PolicyDecision) -> bool:
    """Return True only when PolicyEngine granted the music model without downgrade."""
    return (
        decision.allowed
        and not decision.downgrade_to_local
        and decision.model_code == MUSIC_MODEL_CODE
    )


async def generate_music_bytes(prompt: str, settings: dict[str, Any]) -> tuple[bytes, str]:
    """Call Lyria and return (raw_audio_bytes, mime_type).

    Authorization must be checked BEFORE calling this function via
    authorize_music() + music_authorized().

    Settings are mapped into the prompt (Lyria Clip doesn't accept config knobs):
    - instrumental_only → appends "Instrumental only, no vocals."
    - negative_prompt → appends "Avoid: <value>."
    Duration is always 30s for Lyria 3 Clip; the duration setting is ignored.
    """
    cfg = get_settings()
    if not cfg.google_api_key:
        raise LLMProviderError("GOOGLE_API_KEY is not configured — music generation unavailable")

    # Augment the prompt with settings that must be expressed in text
    augmented = prompt.strip()
    if settings.get("instrumental_only"):
        augmented += " Instrumental only, no vocals."
    negative = settings.get("negative_prompt", "")
    if isinstance(negative, str) and negative.strip():
        augmented += f" Avoid: {negative.strip()}."

    client = GoogleClient(api_key=cfg.google_api_key)
    return await client.generate_music(augmented, model=MUSIC_MODEL_CODE)


__all__ = [
    "MUSIC_MODEL_CODE",
    "authorize_music",
    "music_authorized",
    "generate_music_bytes",
    "bytes_to_data_url",
]

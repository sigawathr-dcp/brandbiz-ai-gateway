import asyncio
import json
import time
import uuid
from decimal import Decimal
from typing import Any, AsyncIterator, TypedDict

from langgraph.graph import END, START, StateGraph
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import crypto
from app.llm.base import ChatMessage
from app.llm.router import LOCAL_MODEL_CODE, get_router
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.model_catalog import ModelCatalog
from app.models.user import User
from app.services import audit as audit_svc
from app.services import quota as quota_svc
from app.tools import image_gen as image_gen_tool


class ChatState(TypedDict, total=False):
    # Caller-supplied inputs
    session: Any            # AsyncSession — not JSON-serializable; ok without checkpointer
    user_id: uuid.UUID
    user: User              # Full User object — required for quota consumption
    user_content: str
    model_code: str
    chunk_queue: Any        # asyncio.Queue[str | None]
    downgrade_to_local: bool
    reasons: list[str]
    # Pre-loaded by chat_policy.prepare_chat (avoids double-decrypt)
    resolved_conversation_id: uuid.UUID
    history: list[dict]     # {"role": ..., "content": ...} plaintext dicts
    # Set by run_chat_stream when chat_policy authorised an image request.
    # Presence (non-None) tells _route_after_start to go to generate_image_node.
    image_model_code: str | None
    # RAG context block (plaintext; injected as system message in call_llm)
    rag_context: str
    # Citation metadata for the SSE "sources" event
    citations: list[dict]
    # Set by call_llm
    full_response: str
    tokens_input: int | None
    tokens_output: int | None
    latency_ms: int | None


async def emit_start(state: ChatState) -> dict:
    """Emit the SSE start event, optional downgrade notice, and optional sources."""
    queue: asyncio.Queue = state["chunk_queue"]
    model_code: str = state["model_code"]
    resolved_id: uuid.UUID = state["resolved_conversation_id"]

    await queue.put(json.dumps({
        "type": "start",
        "conversation_id": str(resolved_id),
        "model": model_code,
    }))

    if state.get("downgrade_to_local"):
        reasons: list[str] = state.get("reasons", [])
        await queue.put(json.dumps({
            "type": "notice",
            "event": "downgrade_to_local",
            "model": model_code,
            "reason": reasons[0] if reasons else "tier_blocks_external",
        }))

    # Emit retrieved citations so the frontend can show source chips before
    # the LLM starts streaming content.
    citations: list[dict] = state.get("citations", [])
    if citations:
        await queue.put(json.dumps({
            "type": "sources",
            "sources": citations,
        }))

    return {}


async def _compute_cost(
    session: AsyncSession,
    model_code: str,
    tokens_input: int,
    tokens_output: int,
) -> Decimal:
    """Return cost in USD based on ModelCatalog rates; returns 0 if rates unknown."""
    row = (await session.execute(
        select(
            ModelCatalog.cost_per_1k_input_tokens,
            ModelCatalog.cost_per_1k_output_tokens,
        ).where(ModelCatalog.code == model_code)
    )).one_or_none()
    if row is None or row.cost_per_1k_input_tokens is None:
        return Decimal("0")
    cost_in = row.cost_per_1k_input_tokens * Decimal(tokens_input) / 1000
    cost_out = (row.cost_per_1k_output_tokens or Decimal("0")) * Decimal(tokens_output) / 1000
    return cost_in + cost_out


async def call_llm(state: ChatState) -> dict:
    session: AsyncSession = state["session"]
    resolved_conv_id: uuid.UUID = state["resolved_conversation_id"]
    user_content: str = state["user_content"]
    model_code: str = state["model_code"]
    history: list[dict] = state.get("history", [])
    queue: asyncio.Queue = state["chunk_queue"]
    user: User | None = state.get("user")

    # Inject RAG context as a system message prepended before the conversation
    # history so the LLM has access to retrieved knowledge for this turn.
    rag_context: str = state.get("rag_context", "")
    llm_messages: list[ChatMessage] = []
    if rag_context:
        llm_messages.append(ChatMessage(role="system", content=rag_context))
    llm_messages.extend(
        ChatMessage(role=msg["role"], content=msg["content"])
        for msg in history
    )
    llm_messages.append(ChatMessage(role="user", content=user_content))

    client = get_router().get(model_code)

    full_response = ""
    tokens_input: int | None = None
    tokens_output: int | None = None
    t0 = time.monotonic()

    # §7.5: wrap stream so mid-stream failures charge partial usage
    stream_exc: Exception | None = None
    try:
        async for chunk in client.stream_chat(llm_messages):
            if chunk.content:
                full_response += chunk.content
                await queue.put(json.dumps({"type": "content", "delta": chunk.content}))
            if chunk.prompt_tokens is not None:
                tokens_input = chunk.prompt_tokens
            if chunk.completion_tokens is not None:
                tokens_output = chunk.completion_tokens
    except Exception as exc:
        stream_exc = exc

    latency_ms = int((time.monotonic() - t0) * 1000)

    # Persist user message — encrypted at the app boundary (Section 7.1)
    ct, nonce, tag, kv = crypto.encrypt(user_content)
    session.add(Message(
        conversation_id=resolved_conv_id,
        role="user",
        content_ciphertext=ct,
        content_nonce=nonce,
        content_tag=tag,
        key_version=kv,
        model_used=model_code,
        tokens_input=tokens_input,
    ))

    # Persist assistant message — encrypted
    ct2, nonce2, tag2, kv2 = crypto.encrypt(full_response or "")
    session.add(Message(
        conversation_id=resolved_conv_id,
        role="assistant",
        content_ciphertext=ct2,
        content_nonce=nonce2,
        content_tag=tag2,
        key_version=kv2,
        model_used=model_code,
        tokens_input=tokens_input,
        tokens_output=tokens_output,
        latency_ms=latency_ms,
    ))
    await session.commit()

    user_id: uuid.UUID = state["user_id"]
    await audit_svc.log(
        action="message_sent",
        user_id=user_id,
        details={"conversation_id": str(resolved_conv_id), "model_used": model_code},
    )
    await audit_svc.log(
        action="message_received",
        user_id=user_id,
        details={
            "conversation_id": str(resolved_conv_id),
            "model_used": model_code,
            "tokens_input": tokens_input,
            "tokens_output": tokens_output,
            "latency_ms": latency_ms,
        },
    )

    # §7.5: commit actual token usage — external calls only, skip local LLM
    if model_code != LOCAL_MODEL_CODE and user is not None:
        t_in = tokens_input or 0
        t_out = tokens_output or 0
        if t_in > 0 or t_out > 0:
            cost = await _compute_cost(session, model_code, t_in, t_out)
            await quota_svc.consume(session, user, t_in, t_out, cost)

    # Re-raise stream exception after persisting partial usage (§7.5)
    if stream_exc is not None:
        raise stream_exc

    await queue.put(json.dumps({
        "type": "done",
        "tokens_input": tokens_input,
        "tokens_output": tokens_output,
    }))
    await queue.put(None)  # sentinel — signals run_chat_stream to stop

    return {
        "full_response": full_response,
        "tokens_input": tokens_input,
        "tokens_output": tokens_output,
        "latency_ms": latency_ms,
    }


async def generate_image_node(state: ChatState) -> dict:
    """Orchestrator node for image generation.

    Only reachable when chat_policy.prepare_chat has already authorised the
    request via PolicyEngine.decide() — no additional permission check needed here.
    """
    session: AsyncSession = state["session"]
    user_content: str = state["user_content"]
    user_id: uuid.UUID = state["user_id"]
    resolved_conv_id: uuid.UUID = state["resolved_conversation_id"]
    queue: asyncio.Queue = state["chunk_queue"]
    image_model_code: str = state.get("image_model_code") or image_gen_tool.IMAGE_MODEL_CODE

    await audit_svc.log(
        action="image_requested",
        user_id=user_id,
        details={"prompt_length": len(user_content)},
    )

    try:
        image_bytes = await image_gen_tool.generate_image_bytes(user_content)
    except Exception as exc:
        await queue.put(json.dumps({"type": "error", "message": str(exc)}))
        await queue.put(None)
        return {}

    data_url = image_gen_tool.bytes_to_data_url(image_bytes)
    # Store as a markdown image so the conversation history renders correctly on reload.
    assistant_text = f"![Generated image]({data_url})"

    # Persist both messages encrypted (§7.1)
    ct, nonce, tag, kv = crypto.encrypt(user_content)
    session.add(Message(
        conversation_id=resolved_conv_id,
        role="user",
        content_ciphertext=ct,
        content_nonce=nonce,
        content_tag=tag,
        key_version=kv,
        model_used=image_model_code,
    ))
    ct2, nonce2, tag2, kv2 = crypto.encrypt(assistant_text)
    session.add(Message(
        conversation_id=resolved_conv_id,
        role="assistant",
        content_ciphertext=ct2,
        content_nonce=nonce2,
        content_tag=tag2,
        key_version=kv2,
        model_used=image_model_code,
        tokens_input=0,
        tokens_output=0,
    ))
    await session.commit()

    await audit_svc.log(
        action="image_generated",
        user_id=user_id,
        details={"bytes": len(image_bytes)},
    )

    await queue.put(json.dumps({"type": "image", "url": data_url}))
    await queue.put(json.dumps({"type": "done", "tokens_input": 0, "tokens_output": 0}))
    await queue.put(None)
    return {}


def _route_after_start(state: ChatState) -> str:
    """Route to image generation only when chat_policy pre-authorised the request.

    Authorization (PolicyEngine.decide for gpt-image-1) and image-intent detection
    both happen in prepare_chat before the StreamingResponse starts. If
    image_model_code is set, authorization already passed — route directly.
    """
    if state.get("image_model_code"):
        return "generate_image"
    return "call_llm"


def _build_graph() -> Any:
    builder: StateGraph = StateGraph(ChatState)
    builder.add_node("emit_start", emit_start)
    builder.add_node("call_llm", call_llm)
    builder.add_node("generate_image", generate_image_node)
    builder.add_edge(START, "emit_start")
    builder.add_conditional_edges(
        "emit_start",
        _route_after_start,
        {"call_llm": "call_llm", "generate_image": "generate_image"},
    )
    builder.add_edge("call_llm", END)
    builder.add_edge("generate_image", END)
    return builder.compile()


_chat_graph = _build_graph()


async def _run_graph_safe(state: ChatState) -> None:
    """Run the chat graph, funnelling any exception as an SSE error event."""
    queue: asyncio.Queue = state["chunk_queue"]
    try:
        await _chat_graph.ainvoke(state)
    except Exception as exc:
        await queue.put(json.dumps({"type": "error", "message": str(exc)}))
        await queue.put(None)


async def run_chat_collect(
    session: AsyncSession,
    user_id: uuid.UUID,
    user: User,
    resolved_conversation_id: uuid.UUID,
    user_content: str,
    model_code: str,
    history: list[dict],
    downgrade_to_local: bool = False,
    reasons: list[str] | None = None,
    image_model_code: str | None = None,
    rag_context: str = "",
    citations: list[dict] | None = None,
) -> dict:
    """Non-streaming variant of run_chat_stream — drives the same LangGraph and
    returns the full response as a plain dict.

    Used by external callers (e.g. n8n via POST /automations/agent) that cannot
    consume SSE.  All governance (audit, quota, encryption) runs inside call_llm
    identically to the streaming path — no duplication.

    Returns:
        {
            "output":        str,        # full assistant reply
            "model_used":    str,        # resolved model code
            "tokens_input":  int | None,
            "tokens_output": int | None,
            "latency_ms":    int | None,
        }
    """
    queue: asyncio.Queue[str | None] = asyncio.Queue()
    state: ChatState = {
        "session": session,
        "user_id": user_id,
        "user": user,
        "resolved_conversation_id": resolved_conversation_id,
        "user_content": user_content,
        "model_code": model_code,
        "history": history,
        "chunk_queue": queue,
        "downgrade_to_local": downgrade_to_local,
        "reasons": reasons or [],
        "image_model_code": image_model_code,
        "rag_context": rag_context,
        "citations": citations or [],
    }
    await _chat_graph.ainvoke(state)

    # Drain the queue to collect the full response and token counts.
    # ainvoke() returns only after every node completes, so all queue.put()
    # calls inside call_llm / generate_image_node are already done — draining
    # synchronously (get_nowait) is safe and avoids relying on LangGraph state
    # propagation, which varies across versions.
    full_response = ""
    tokens_input: int | None = None
    tokens_output: int | None = None

    while True:
        try:
            item = queue.get_nowait()
        except asyncio.QueueEmpty:
            break
        if item is None:  # sentinel — end of stream
            break
        data: dict = json.loads(item)
        if data.get("type") == "content":
            full_response += data.get("delta", "")
        elif data.get("type") == "done":
            tokens_input = data.get("tokens_input")
            tokens_output = data.get("tokens_output")
        # "start" / "notice" / "image" / "error" events are intentionally ignored

    return {
        "output": full_response,
        "model_used": model_code,
        "tokens_input": tokens_input,
        "tokens_output": tokens_output,
        "latency_ms": None,
    }


async def run_chat_stream(
    session: AsyncSession,
    user_id: uuid.UUID,
    user: User,
    resolved_conversation_id: uuid.UUID,
    user_content: str,
    model_code: str,
    history: list[dict],
    downgrade_to_local: bool = False,
    reasons: list[str] | None = None,
    image_model_code: str | None = None,
    rag_context: str = "",
    citations: list[dict] | None = None,
) -> AsyncIterator[str]:
    """Async generator that drives the LangGraph and yields SSE-formatted lines.

    History, model_code, image_model_code, rag_context, and citations come
    pre-resolved by chat_policy.prepare_chat so we never double-decrypt and
    PolicyEngine.decide() is the only model selector — including for image gen.
    """
    queue: asyncio.Queue[str | None] = asyncio.Queue()
    state: ChatState = {
        "session": session,
        "user_id": user_id,
        "user": user,
        "resolved_conversation_id": resolved_conversation_id,
        "user_content": user_content,
        "model_code": model_code,
        "history": history,
        "chunk_queue": queue,
        "downgrade_to_local": downgrade_to_local,
        "reasons": reasons or [],
        "image_model_code": image_model_code,
        "rag_context": rag_context,
        "citations": citations or [],
    }
    graph_task = asyncio.create_task(_run_graph_safe(state))
    deadline = asyncio.get_event_loop().time() + 1800  # 30-minute hard cap
    try:
        while True:
            remaining = deadline - asyncio.get_event_loop().time()
            if remaining <= 0:
                yield 'data: {"type":"error","message":"LLM response timeout"}\n\n'
                break
            try:
                # Short window so we can send SSE keepalives and prevent
                # proxies / browsers from dropping an idle connection mid-stream.
                item: str | None = await asyncio.wait_for(
                    queue.get(), timeout=min(25.0, remaining)
                )
            except asyncio.TimeoutError:
                # No token in the last 25 s — send an SSE comment to keep
                # the connection alive and loop back to wait again.
                yield ": keepalive\n\n"
                continue
            if item is None:
                break
            yield f"data: {item}\n\n"
    finally:
        if not graph_task.done():
            graph_task.cancel()
        try:
            await graph_task
        except (asyncio.CancelledError, Exception):
            pass

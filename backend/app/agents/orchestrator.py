import asyncio
import json
import time
import uuid
from typing import Any, AsyncIterator, TypedDict

from langgraph.graph import END, START, StateGraph
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import crypto
from app.llm.base import ChatMessage
from app.llm.router import LOCAL_MODEL_CODE, get_router
from app.models.conversation import Conversation
from app.models.message import Message


class ChatState(TypedDict, total=False):
    # Caller-supplied inputs
    session: Any            # AsyncSession — not JSON-serializable; ok without checkpointer
    user_id: uuid.UUID
    conversation_id: uuid.UUID | None
    user_content: str
    model_code: str
    chunk_queue: Any        # asyncio.Queue[str | None]
    # Set by load_history
    resolved_conversation_id: uuid.UUID
    history: list[dict]     # {"role": ..., "content": ...} plaintext dicts
    # Set by call_llm
    full_response: str
    tokens_input: int | None
    tokens_output: int | None
    latency_ms: int | None


async def load_history(state: ChatState) -> dict:
    session: AsyncSession = state["session"]
    user_id: uuid.UUID = state["user_id"]
    conv_id: uuid.UUID | None = state.get("conversation_id")
    queue: asyncio.Queue = state["chunk_queue"]
    model_code: str = state.get("model_code", LOCAL_MODEL_CODE)

    if conv_id is None:
        conv = Conversation(user_id=user_id)
        session.add(conv)
        await session.flush()
        resolved_id: uuid.UUID = conv.id
    else:
        result = await session.execute(
            select(Conversation).where(
                Conversation.id == conv_id,
                Conversation.user_id == user_id,
            )
        )
        conv = result.scalar_one_or_none()
        if conv is None:
            raise ValueError(f"Conversation {conv_id} not found or not owned by user")
        resolved_id = conv_id

    result = await session.execute(
        select(Message)
        .where(Message.conversation_id == resolved_id)
        .order_by(Message.created_at)
        .limit(20)
    )
    rows = result.scalars().all()

    history: list[dict] = []
    for row in rows:
        plaintext = crypto.decrypt(
            row.content_ciphertext,
            row.content_nonce,
            row.content_tag,
            row.key_version,
        )
        history.append({"role": row.role, "content": plaintext})

    await queue.put(json.dumps({
        "type": "start",
        "conversation_id": str(resolved_id),
        "model": model_code,
    }))

    return {
        "resolved_conversation_id": resolved_id,
        "history": history,
    }


async def call_llm(state: ChatState) -> dict:
    session: AsyncSession = state["session"]
    resolved_conv_id: uuid.UUID = state["resolved_conversation_id"]
    user_content: str = state["user_content"]
    model_code: str = state.get("model_code", LOCAL_MODEL_CODE)
    history: list[dict] = state.get("history", [])
    queue: asyncio.Queue = state["chunk_queue"]

    llm_messages = [
        ChatMessage(role=msg["role"], content=msg["content"])
        for msg in history
    ]
    llm_messages.append(ChatMessage(role="user", content=user_content))

    client = get_router().get(model_code)

    full_response = ""
    tokens_input: int | None = None
    tokens_output: int | None = None
    t0 = time.monotonic()

    async for chunk in client.stream_chat(llm_messages):
        if chunk.content:
            full_response += chunk.content
            await queue.put(json.dumps({"type": "content", "delta": chunk.content}))
        if chunk.prompt_tokens is not None:
            tokens_input = chunk.prompt_tokens
        if chunk.completion_tokens is not None:
            tokens_output = chunk.completion_tokens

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


def _build_graph() -> Any:
    builder: StateGraph = StateGraph(ChatState)
    builder.add_node("load_history", load_history)
    builder.add_node("call_llm", call_llm)
    builder.add_edge(START, "load_history")
    builder.add_edge("load_history", "call_llm")
    builder.add_edge("call_llm", END)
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


async def run_chat_stream(
    session: AsyncSession,
    user_id: uuid.UUID,
    conversation_id: uuid.UUID | None,
    user_content: str,
) -> AsyncIterator[str]:
    """Async generator that drives the LangGraph and yields SSE-formatted lines."""
    queue: asyncio.Queue[str | None] = asyncio.Queue()
    state: ChatState = {
        "session": session,
        "user_id": user_id,
        "conversation_id": conversation_id,
        "user_content": user_content,
        "model_code": LOCAL_MODEL_CODE,
        "chunk_queue": queue,
    }
    graph_task = asyncio.create_task(_run_graph_safe(state))
    try:
        while True:
            try:
                item: str | None = await asyncio.wait_for(queue.get(), timeout=120.0)
            except asyncio.TimeoutError:
                yield 'data: {"type":"error","message":"LLM response timeout"}\n\n'
                break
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

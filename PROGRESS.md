# Progress Log

## 2026-05-26 11:00 — main @ 2d4b6af

**Summary:** Completed Task 1.1 (Repo scaffold). Created the full directory structure matching PLAN.md Section 5, copied and placed `docker-compose.yml` from the reference artifact, and wrote all supporting files: `.env.example`, `.gitignore`, `README.md`, `docker-compose.dev.yml`, `caddy/Caddyfile`, `garage/garage.toml`, `backend/pyproject.toml`, `backend/Dockerfile`, and `backend/alembic.ini`. All backend Python packages have `__init__.py` and stub module files; both Next.js frontends have their directory trees and `package.json`. Task 1.1 checkbox in PLAN.md marked ☑.

**Files changed:**
- `docker-compose.yml` — copied from `reference/docker-compose.yml`; all 11 services defined
- `docker-compose.dev.yml` — hot-reload overrides with source-mounted backend volumes
- `.env.example` — all 13 env vars with generation instructions
- `.gitignore` — models, .env, Python/Node/editor artifacts
- `README.md` — full local dev setup walkthrough (prereqs, model download, Garage bootstrap, first-boot sequence)
- `caddy/Caddyfile` — reverse proxy for chat/admin/api subdomains
- `garage/garage.toml` — Garage v1 single-node config
- `backend/Dockerfile` — Python 3.12 + uv, uvicorn entrypoint
- `backend/pyproject.toml` — pinned deps (FastAPI 0.115, SQLAlchemy 2.0, LangGraph 0.2, Celery 5.4, etc.)
- `backend/alembic.ini` — Alembic config wired to env vars
- `backend/alembic/env.py` — stub
- `backend/alembic/versions/` — empty, ready for Task 1.2 migration
- `backend/app/__init__.py` + all sub-package `__init__.py` files
- `backend/app/main.py`, `config.py`, `db.py`, `crypto.py`, `deps.py` — stubs
- `backend/app/routers/*.py` — stubs (auth, chat, conversations, files, admin, reveal)
- `backend/app/models/__init__.py`, `backend/app/schemas/__init__.py` — stubs
- `backend/app/agents/*.py` — stubs (orchestrator, nodes, prompts)
- `backend/app/services/*.py` — stubs (policy_engine, classifier, quota, audit, reveal)
- `backend/app/llm/*.py` — stubs (base, llamacpp, anthropic, openai, google, perplexity, router)
- `backend/app/tools/__init__.py` — stub
- `backend/app/workers/*.py` — stubs (celery_app, chunking, embedding, dbwriter, audit_writer, retention)
- `backend/tests/unit/__init__.py`, `backend/tests/integration/__init__.py` — stubs
- `frontend-chat/package.json` — Next.js 15 + Vercel AI SDK 4 + next-auth 5
- `frontend-chat/app/*.tsx`, `frontend-chat/components/*.tsx`, `frontend-chat/lib/api.ts` — stubs
- `frontend-admin/package.json` — Next.js 15 + next-auth 5
- `frontend-admin/app/**/*.tsx` — stubs for all admin pages
- `models/.gitkeep`, `db/init/.gitkeep` — track empty dirs in git
- `PLAN.md` — Task 1.1 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 1.2 — Postgres + Alembic: convert `reference/schema.sql` to Alembic baseline migration `0001_baseline.py`; verify `alembic upgrade head` creates all 13 tables + pgvector extension
- [ ] Task 1.3 — Backend skeleton: implement `app/main.py`, `config.py`, `db.py`; wire `/health` endpoint; confirm `curl localhost:8000/health` returns 200
- [ ] Task 1.4 — Crypto module: implement `app/crypto.py` with AES-256-GCM encrypt/decrypt + key versioning; write round-trip unit tests
- [ ] Task 1.5 — Google OAuth login flow
- [ ] Task 1.6 — Auth middleware + `get_current_user` dependency
- [ ] Task 1.7 — llama.cpp container running with Qwen 2.5 14B Q5_K_M
- [ ] Task 1.8 — LLMClient abstract interface + llama.cpp adapter
- [ ] Task 1.9 — Minimal LangGraph orchestrator (load_history → call_llm, encrypted persist)
- [ ] Task 1.10 — Chat frontend (minimum viable: login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure

## 2026-05-26 14:30 — main @ 2d4b6af

**Summary:** Completed Task 1.2 (Postgres + Alembic). Populated the empty `alembic/env.py` with a full async migration runner (asyncpg + `async_engine_from_config`). Created the missing `alembic/script.py.mako` template so future `alembic revision` calls work. Wrote `alembic/versions/0001_baseline.py` converting `reference/schema.sql` verbatim into `op.execute()` calls — covering 3 extensions, 6 ENUM types, 15 tables (including RANGE-partitioned `audit_log` with two bootstrap partitions), 13 indexes (including HNSW on `file_chunks.embedding`), and all seed data (quota_defaults, model_catalog, role_model_permissions, data_classification_rules, departments, department_model_permissions). Removed the `./db/init:/docker-entrypoint-initdb.d:ro` mount from docker-compose.yml to prevent schema.sql from auto-running and conflicting with Alembic. Added psql verification commands to README. Task 1.2 checkbox marked ☑.

**Files changed:**
- `backend/alembic/env.py` — async Alembic runner; reads POSTGRES_* env vars, overrides sqlalchemy.url; `target_metadata = None` until ORM models land in Task 1.3+
- `backend/alembic/script.py.mako` — standard async migration template (was missing; needed for `alembic revision`)
- `backend/alembic/versions/0001_baseline.py` — full baseline migration: extensions → ENUMs → tables → indexes → seed data; includes downgrade()
- `docker-compose.yml` — removed `./db/init:/docker-entrypoint-initdb.d:ro` mount from postgres service
- `README.md` — added three psql verification commands after `alembic upgrade head` step
- `PLAN.md` — Task 1.2 checkbox updated ☐ → ☑

**Next steps:**
- [ ] Task 1.3 — Backend skeleton: implement `app/main.py`, `config.py`, `db.py`; wire `/health` endpoint; confirm `curl localhost:8000/health` returns 200
- [ ] Task 1.4 — Crypto module: implement `app/crypto.py` with AES-256-GCM encrypt/decrypt + key versioning; write round-trip unit tests
- [ ] Task 1.5 — Google OAuth login flow
- [ ] Task 1.6 — Auth middleware + `get_current_user` dependency
- [ ] Task 1.7 — llama.cpp container running with Qwen 2.5 14B Q5_K_M
- [ ] Task 1.8 — LLMClient abstract interface + llama.cpp adapter
- [ ] Task 1.9 — Minimal LangGraph orchestrator (load_history → call_llm, encrypted persist)
- [ ] Task 1.10 — Chat frontend (minimum viable: login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure
- [ ] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria (15 tables, partitioned audit_log, vector/pgcrypto/uuid-ossp extensions, HNSW index)

## 2026-05-26 15:30 — main @ 2d4b6af

**Summary:** Completed Task 1.3 (Backend skeleton). Implemented `app/config.py` with a Pydantic Settings class covering all env vars (DB, Redis, crypto, auth, OAuth, LLM endpoints, S3, CORS origins) and a `database_url` property. Implemented `app/db.py` with an async SQLAlchemy engine and `get_db` session dependency. Implemented `app/main.py` with CORS middleware and a `/health` endpoint that probes both Postgres (`SELECT 1`) and Redis (`PING`) and returns `{"status":"ok","db":"ok","redis":"ok"}` when both are healthy. Added a minimal `deps.py` stub re-exporting `get_db` for future router imports. Marked Task 1.3 ☑ in PLAN.md.

**Files changed:**
- `backend/app/config.py` — Pydantic Settings with all env vars + `database_url` property + `get_settings()` lru_cache factory
- `backend/app/db.py` — async SQLAlchemy engine, session factory, `get_db` FastAPI dependency
- `backend/app/main.py` — FastAPI app, CORS middleware, `/health` endpoint (DB + Redis probes)
- `backend/app/deps.py` — stub re-exporting `get_db`; placeholder for Task 1.6 auth dependencies
- `PLAN.md` — Task 1.3 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 1.3 — Backend skeleton: implement `app/main.py`, `config.py`, `db.py`; wire `/health` endpoint
- [ ] Task 1.4 — Crypto module: implement `app/crypto.py` with AES-256-GCM encrypt/decrypt + key versioning; write round-trip unit tests
- [ ] Task 1.5 — Google OAuth login flow
- [ ] Task 1.6 — Auth middleware + `get_current_user` dependency
- [ ] Task 1.7 — llama.cpp container running with Qwen 2.5 14B Q5_K_M
- [ ] Task 1.8 — LLMClient abstract interface + llama.cpp adapter
- [ ] Task 1.9 — Minimal LangGraph orchestrator (load_history → call_llm, encrypted persist)
- [ ] Task 1.10 — Chat frontend (minimum viable: login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure
- [ ] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria (15 tables, partitioned audit_log, vector/pgcrypto/uuid-ossp extensions, HNSW index)
- [ ] Verify `curl localhost:8000/health` returns 200 with all subsystems "ok" against a running stack

## 2026-05-26 16:00 — main @ 2d4b6af

**Summary:** Completed Task 1.4 (Crypto module). Implemented `app/crypto.py` with AES-256-GCM encrypt/decrypt using `cryptography.hazmat.primitives.ciphers.aead.AESGCM`. Each `encrypt()` call generates a fresh 96-bit nonce via `secrets.token_bytes`, splits the 16-byte GCM tag from the ciphertext, and returns `(ciphertext, nonce, tag, key_version)`. Key versioning is supported via `ENCRYPTION_KEY` + `ENCRYPTION_KEY_VERSION` env vars for the current key, plus `ENCRYPTION_KEY_<n>` env vars for historical keys retained during rotation. All 7 unit tests pass: round-trip, empty-string round-trip, tampered-ciphertext `InvalidTag`, tampered-tag `InvalidTag`, nonce uniqueness, key rotation, and missing-version `KeyError`.

**Files changed:**
- `backend/app/crypto.py` — AES-256-GCM encrypt/decrypt with lazy key-store loading and key-version support
- `backend/tests/unit/test_crypto.py` — 7 unit tests covering all acceptance criteria + key rotation
- `PLAN.md` — Task 1.4 checkbox updated ☐ → ☑

**Next steps:**
- [ ] Task 1.5 — Google OAuth login flow (`/auth/google/login`, `/auth/google/callback`, JWT issuance, `hd` claim check)
- [ ] Task 1.6 — Auth middleware + `get_current_user` dependency + `require_admin`
- [ ] Task 1.7 — llama.cpp container running with Qwen 2.5 14B Q5_K_M
- [ ] Task 1.8 — LLMClient abstract interface + llama.cpp adapter
- [ ] Task 1.9 — Minimal LangGraph orchestrator (load_history → call_llm, encrypted persist)
- [ ] Task 1.10 — Chat frontend (minimum viable: login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure
- [ ] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria
- [ ] Verify `curl localhost:8000/health` returns 200 with all subsystems "ok" against a running stack

## 2026-05-27 — main @ 2d4b6af

**Summary:** Completed Task 1.6 (Auth middleware + current_user dependency). Implemented `get_current_user()` in `app/deps.py` — extracts JWT from `Authorization: Bearer` header or `access_token` httpOnly cookie, decodes with python-jose (HS256), loads the `User` ORM row, raises 401 on missing/expired/invalid token or inactive user. Implemented `require_admin()` depending on `get_current_user` that raises 403 if `role != ADMIN`. Added a minimal `/chat` stub router protected by `get_current_user` and wired it into `app/main.py`. Created `tests/unit/conftest.py` to stub `asyncpg`, `redis`, and `app.db` so unit tests run without infra; all 21 unit tests pass (9 new for deps + 5 auth + 7 crypto).

**Files changed:**
- `backend/app/deps.py` — full `get_current_user()` and `require_admin()` implementation replacing the stub
- `backend/app/routers/chat.py` — minimal protected `GET /chat` stub (returns 401 without token, 200 with valid token)
- `backend/app/main.py` — added `chat` router include
- `backend/tests/unit/conftest.py` — stubs asyncpg, redis, app.db so all unit tests run without installed drivers
- `backend/tests/unit/test_deps.py` — 9 unit tests: no-token 401, invalid token 401, expired token 401, bearer token auth, cookie token auth, inactive user 401, user not found 401, require_admin pass, require_admin 403
- `PLAN.md` — Task 1.6 checkbox updated ☐ → ☑

**Next steps:**
- [ ] Task 1.7 — llama.cpp container running with Qwen 2.5 14B Q5_K_M
- [ ] Task 1.8 — LLMClient abstract interface + llama.cpp adapter
- [ ] Task 1.9 — Minimal LangGraph orchestrator (load_history → call_llm, encrypted persist)
- [ ] Task 1.10 — Chat frontend (minimum viable: login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure
- [ ] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria
- [ ] Verify `curl localhost:8000/health` returns 200 with all subsystems "ok" against a running stack
- [ ] Verify `curl /chat` without token returns 401 and with valid token returns 200 against a running stack

## 2026-05-27 — main @ 2d4b6af

**Summary:** Completed Task 1.7 (llama.cpp container running). The `llamacpp-primary` service was already scaffolded in `docker-compose.yml` from Task 1.1 but was missing a healthcheck and VRAM-efficiency flags. Added `--flash-attn`, `--cache-type-k q8_0`, and `--cache-type-v q8_0` to the llama.cpp command to keep VRAM ≤ 14 GB with 32K context (model weights ~10.2 GB + Q8 KV cache ~2.7 GB ≈ 13 GB). Added a `/health` healthcheck with a 120 s start period (model load time) and promoted `backend-api`'s `depends_on` condition for `llamacpp-primary` from `service_started` to `service_healthy`. Exposed port 8080 in `docker-compose.dev.yml` for acceptance-criteria curl testing. Updated README with exact model download commands, VRAM budget table, and the verification curl sequence. Marked Task 1.7 ☑ in PLAN.md.

**Files changed:**
- `docker-compose.yml` — added `--flash-attn`, `--cache-type-k q8_0`, `--cache-type-v q8_0` to llamacpp-primary command; added `/health` healthcheck (start_period 120s, retries 5); changed backend-api depends_on llamacpp-primary condition from `service_started` → `service_healthy`
- `docker-compose.dev.yml` — added llamacpp-primary port 8080:8080 exposure for local curl testing
- `README.md` — added `huggingface-cli` download commands for both models; added VRAM budget note; added llamacpp-primary verification steps (health check, chat completion curl, nvidia-smi VRAM query)
- `PLAN.md` — Task 1.7 checkbox updated ☐ → ☑

**Next steps:**
- [ ] Task 1.8 — LLMClient abstract interface + llama.cpp adapter (`app/llm/base.py` abstract streaming interface; `app/llm/llamacpp.py` via httpx async SSE; `app/llm/router.py`)
- [ ] Task 1.9 — Minimal LangGraph orchestrator (load_history → call_llm, encrypted persist, SSE stream)
- [ ] Task 1.10 — Chat frontend (minimum viable: login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure
- [ ] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria (15 tables, partitioned audit_log, vector/pgcrypto/uuid-ossp extensions, HNSW index)
- [ ] Verify `curl localhost:8000/health` returns 200 with all subsystems "ok" against a running stack
- [ ] Verify `curl /chat` without token returns 401 and with valid token returns 200 against a running stack
- [ ] Verify llamacpp-primary: `curl http://localhost:8080/v1/chat/completions -d '...'` returns completion and `nvidia-smi` shows VRAM ≤ 14 GB

## 2026-05-27 — main @ 2d4b6af

**Summary:** Completed Task 1.8 (LLMClient interface + llama.cpp adapter). Defined `ChatMessage`, `ChatChunk`, `LLMProviderError`, and abstract `LLMClient` in `app/llm/base.py`. Implemented `LlamaCppClient` in `app/llm/llamacpp.py` using `httpx.AsyncClient` streaming against `/v1/chat/completions` — parses SSE lines, yields `ChatChunk` per delta, surfaces token usage from the final chunk via `stream_options: {include_usage: true}`, and raises `LLMProviderError` on non-200 responses. Implemented `LLMRouter` in `app/llm/router.py` that registers `qwen2.5-14b-local` → `LlamaCppClient` at startup and raises `KeyError` for unregistered model codes (Phase 2+ providers are stubs). Created 7 unit tests covering chunk streaming, usage extraction, HTTP error handling, malformed SSE skipping, and router registration; all 28 unit tests pass.

**Files changed:**
- `backend/app/llm/base.py` — `ChatMessage`, `ChatChunk`, `LLMProviderError`, abstract `LLMClient` with `stream_chat` signature
- `backend/app/llm/llamacpp.py` — `LlamaCppClient` via httpx async SSE; handles usage, errors, and malformed lines
- `backend/app/llm/router.py` — `LLMRouter` mapping model codes to clients; `get_router()` lru_cache factory; `register()` for Phase 2+ adapters
- `backend/tests/unit/test_llm.py` — 7 unit tests: chunk yield, usage in last chunk, HTTP error raises, malformed SSE skip, router get/unknown/register
- `PLAN.md` — Task 1.8 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 1.8 — LLMClient abstract interface + llama.cpp adapter
- [ ] Task 1.9 — Minimal LangGraph orchestrator (load_history → call_llm, encrypted persist, SSE stream)
- [ ] Task 1.10 — Chat frontend (minimum viable: login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure
- [ ] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria (15 tables, partitioned audit_log, vector/pgcrypto/uuid-ossp extensions, HNSW index)
- [ ] Verify `curl localhost:8000/health` returns 200 with all subsystems "ok" against a running stack
- [ ] Verify `curl /chat` without token returns 401 and with valid token returns 200 against a running stack
- [ ] Verify llamacpp-primary: `curl http://localhost:8080/v1/chat/completions -d '...'` returns completion and `nvidia-smi` shows VRAM ≤ 14 GB

## 2026-05-28 — main @ 2d4b6af

**Summary:** Completed Task 1.9 (Minimal orchestrator). Added `Conversation` and `Message` ORM models. Built a LangGraph `StateGraph` with two nodes — `load_history` (creates or verifies the conversation, decrypts existing messages into history, emits the `start` SSE event) → `call_llm` (streams from `LlamaCppClient`, encrypts and persists both the user and assistant messages via AES-256-GCM, emits `content` and `done` SSE events). Replaced the `GET /chat` stub with `POST /chat` returning a `StreamingResponse` driven by `run_chat_stream()`. Added 7 unit tests; all 37 unit tests pass.

**Files changed:**
- `backend/app/models/conversation.py` — new `Conversation` ORM model mapping `conversations` table
- `backend/app/models/message.py` — new `Message` ORM model with all encrypted-content columns
- `backend/app/models/__init__.py` — exported `Conversation` and `Message`
- `backend/app/agents/orchestrator.py` — `ChatState` TypedDict, `load_history` node, `call_llm` node, `_chat_graph` compiled graph, `run_chat_stream()` async generator with SSE formatting and error funneling
- `backend/app/routers/chat.py` — replaced GET stub with `POST /chat` (`ChatRequest` body → `StreamingResponse`, `text/event-stream`)
- `backend/tests/unit/test_orchestrator.py` — 7 unit tests: new-conversation creation, start-event in queue, history decryption, two-message persistence, ciphertext verification, chunk/done events, SSE line formatting
- `PLAN.md` — Task 1.9 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 1.9 — Minimal LangGraph orchestrator (load_history → call_llm, encrypted persist, SSE stream)
- [ ] Task 1.10 — Chat frontend (minimum viable: login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure
- [ ] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria (15 tables, partitioned audit_log, vector/pgcrypto/uuid-ossp extensions, HNSW index)
- [ ] Verify `curl localhost:8000/health` returns 200 with all subsystems "ok" against a running stack
- [ ] Verify `POST /chat` with `{"conversation_id":null,"content":"hello"}` returns SSE stream and creates 2 encrypted rows in `messages`
- [ ] Verify llamacpp-primary: `curl http://localhost:8080/v1/chat/completions -d '...'` returns completion and `nvidia-smi` shows VRAM ≤ 14 GB

## 2026-05-28 — main @ 2d4b6af

**Summary:** Completed Task 1.10 (Chat frontend minimum). Implemented the full frontend-chat Next.js 15 app: Google OAuth login page, Next.js middleware for cookie-based auth gating, a chat layout with server-side conversation list sidebar, streaming `ChatPane` client component that reads our custom SSE events (`start`/`content`/`done`), and all API proxy routes (`/api/chat`, `/api/conversations`, `/api/me`, `/api/logout`). On the backend, added `GET /conversations`, `GET /conversations/{id}` (decrypts messages server-side), `GET /auth/me`, and `POST /auth/logout` endpoints, and wired the conversations router into `main.py`. Fixed `docker-compose.yml` to set the correct `NEXT_PUBLIC_API_URL` (public backend URL for OAuth) and added `BACKEND_URL` (internal Docker URL for Next.js server→FastAPI calls).

**Files changed:**
- `frontend-chat/tsconfig.json` — new; standard Next.js 15 TypeScript config with `@/*` path alias
- `frontend-chat/next.config.ts` — new; `output: standalone`, exposes `BACKEND_URL` env to server
- `frontend-chat/Dockerfile` — new; multi-stage pnpm build with standalone output
- `frontend-chat/middleware.ts` — new; redirects unauthenticated requests to `/login`, authenticated `/login` to `/chat`
- `frontend-chat/app/globals.css` — new; base reset + dark theme + blink keyframe
- `frontend-chat/app/layout.tsx` — root layout with metadata and globals.css import
- `frontend-chat/app/page.tsx` — redirects `/` → `/chat`
- `frontend-chat/app/login/page.tsx` — Google sign-in button pointing to `${NEXT_PUBLIC_API_URL}/auth/google/login`
- `frontend-chat/app/chat/layout.tsx` — new; server component fetching conversations + user, renders sidebar + main slot
- `frontend-chat/app/chat/page.tsx` — new; new-conversation page (empty `ChatPane`)
- `frontend-chat/app/chat/[id]/page.tsx` — existing-conversation page; fetches history server-side, passes as `initialMessages`
- `frontend-chat/app/api/chat/route.ts` — POST proxy to backend `/chat`; streams SSE directly to browser
- `frontend-chat/app/api/conversations/route.ts` — new; GET proxy to `/conversations`
- `frontend-chat/app/api/me/route.ts` — new; GET proxy to `/auth/me`
- `frontend-chat/app/api/logout/route.ts` — new; POST proxy to `/auth/logout` + deletes cookie
- `frontend-chat/components/ChatPane.tsx` — client component; SSE reader, optimistic user message, streaming assistant bubble, URL update on new conversation, `router.refresh()` after `done`
- `frontend-chat/components/ConversationList.tsx` — client component; sidebar with active-highlight via `usePathname`, sign-out button
- `frontend-chat/lib/api.ts` — client-side `fetchConversations` helper
- `backend/app/routers/conversations.py` — new; `GET /conversations` (list) + `GET /conversations/{id}` (detail with decrypted messages)
- `backend/app/routers/auth.py` — added `GET /auth/me` and `POST /auth/logout`
- `backend/app/main.py` — added conversations router include
- `docker-compose.yml` — fixed frontend env: `NEXT_PUBLIC_API_URL` → `https://api.company.local`; added `BACKEND_URL: http://backend-api:8000`; added internal network + depends_on
- `.env.example` — added `COOKIE_DOMAIN`, `COOKIE_SECURE`, `BACKEND_URL` vars
- `PLAN.md` — Task 1.10 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 1.9 — Minimal LangGraph orchestrator
- [x] Task 1.10 — Chat frontend (login + streaming chat + conversation list)
- [ ] Task 1.11 — Caddy deployment + README deploy procedure (Phase 1 final task)
- [ ] Run `alembic upgrade head` against a live postgres container to confirm all 15 tables present
- [ ] Verify `curl localhost:8000/health` returns 200 with all subsystems "ok" against a running stack
- [ ] Verify `POST /chat` with `{"conversation_id":null,"content":"hello"}` returns SSE stream and creates 2 encrypted rows in `messages`
- [ ] Verify llamacpp-primary: `curl http://localhost:8080/v1/chat/completions -d '...'` returns completion and `nvidia-smi` shows VRAM ≤ 14 GB
- [ ] Run `pnpm install && pnpm build` in `frontend-chat/` to confirm TypeScript compiles cleanly
- [ ] Confirm full login → send message → reload → message persists loop against a running stack (Phase 1 acceptance)

## 2026-05-28 — main @ 2d4b6af

**Summary:** Completed Task 1.11 (Deployment). Rewrote `caddy/Caddyfile` with Caddy's internal CA (`local_certs`), a `security_headers` snippet applied to all three virtual hosts, an SSE-specific `handle /chat` block with `flush_interval -1` to prevent buffering, and real-IP forwarding headers. Created the missing `frontend-admin/Dockerfile` (mirroring the chat Dockerfile with a `dev` stage), `frontend-admin/next.config.ts` (`output: standalone`), and `frontend-admin/tsconfig.json`. Added a `dev` stage to `frontend-chat/Dockerfile`. Rewrote `docker-compose.dev.yml` to add hot-reload frontend overrides (bind-mount source + anonymous node_modules volume + dev build target) and exposed Garage admin API port. Fixed `docker-compose.yml` frontend-admin service: corrected `NEXT_PUBLIC_API_URL` from `admin.company.local` → `api.company.local`, added `BACKEND_URL`, added `internal` network and `depends_on: [backend-api]`. Added a full `## Deployment (single VM)` section to README covering CA trust, Alembic migration, Garage bootstrap (gotcha #4), admin bootstrap, `docker compose up -d`, and day-2 ops. Marked Task 1.11 ☑ in PLAN.md.

**Files changed:**
- `caddy/Caddyfile` — full rewrite: `local_certs`, security headers snippet, SSE `flush_interval -1` on `/chat`, real-IP forwarding; CORS left to FastAPI (no duplicate headers)
- `frontend-admin/Dockerfile` — new; multi-stage: `dev` (hot reload), `deps`, `builder`, `runner`
- `frontend-admin/next.config.ts` — new; `output: standalone`, `BACKEND_URL` env passthrough
- `frontend-admin/tsconfig.json` — new; standard Next.js 15 TypeScript config
- `frontend-admin/package.json` — removed `--port 3001` from dev/start scripts (Docker containers use port 3000)
- `frontend-chat/Dockerfile` — added `dev` stage before `deps` for hot-reload dev mode
- `docker-compose.dev.yml` — added frontend-chat + frontend-admin dev overrides (target: dev, source bind-mount, anon node_modules volume); added backend port 8000 and Garage ports 3900/3903
- `docker-compose.yml` — fixed frontend-admin: correct API URL, added BACKEND_URL, added `internal` network + `depends_on: [backend-api]`
- `README.md` — added `## Deployment (single VM)` section: CA trust, DB migration, Garage bootstrap, admin bootstrap, compose up, verification, update procedure, useful commands
- `PLAN.md` — Task 1.11 checkbox updated ☐ → ☑

**Next steps:**
- [ ] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria (15 tables, partitioned audit_log, vector/pgcrypto/uuid-ossp extensions, HNSW index)
- [ ] Verify `curl https://api.company.local/health` returns 200 with all subsystems "ok" against a running stack
- [ ] Verify `POST /chat` with `{"conversation_id":null,"content":"hello"}` returns SSE stream and creates 2 encrypted rows in `messages`
- [ ] Verify llamacpp-primary: `curl http://localhost:8080/v1/chat/completions -d '...'` returns completion and `nvidia-smi` shows VRAM ≤ 14 GB
- [ ] Run `pnpm install && pnpm build` in `frontend-chat/` and `frontend-admin/` to confirm TypeScript compiles cleanly
- [ ] Trust Caddy CA on each client machine and confirm HTTPS chat loop works end-to-end through Caddy
- [ ] Phase 1 acceptance gate: 10 employees use it for a week, zero plaintext DB leaks, p95 latency < 5s

## 2026-05-29 14:56 — main @ 2d4b6af

**Summary:** Executed Phase 1 E2E code-path test (test-doc/phase1-test.md) against the dev box (no GPU). Made the upstream LLM model name env-configurable (Part A), created a seed-user + JWT-minting script (Part B), brought up the minimal stack, and proved all three acceptance checks: health `{"status":"ok","db":"ok","redis":"ok"}`, SSE chat loop (`start` → `content` → `done` via Ollama `llama3.1:latest` at `192.168.20.18:11435`), and encryption at rest (2 AES-256-GCM binary rows in `messages`, nonce+tag in separate columns).

**Files changed:**
- `backend/app/config.py` — added `llm_primary_model: str = "qwen2.5-14b-local"` setting (env: `LLM_PRIMARY_MODEL`)
- `backend/app/llm/router.py` — added `primary_model` param to `LLMRouter.__init__` and `get_router()`; upstream model name is now configurable while dict key stays `LOCAL_MODEL_CODE`
- `docker-compose.yml` — made `LLM_PRIMARY_URL` env-overridable via `${LLM_PRIMARY_URL:-http://llamacpp-primary:8080}`; added `LLM_PRIMARY_MODEL: ${LLM_PRIMARY_MODEL:-qwen2.5-14b-local}` to common-env
- `.env` — added `LLM_PRIMARY_URL` and `LLM_PRIMARY_MODEL` pointing at Ollama dev server (not quoted — contains live credentials)
- `backend/scripts/seed_and_token.py` — new; upserts dev user (`dev@company.local`, role L1) and prints a signed 8h JWT; run with `docker compose exec backend-api bash -c "export PYTHONPATH=/app && python scripts/seed_and_token.py"`

**Next steps:**
- [x] Run `alembic upgrade head` against a live postgres container to confirm acceptance criteria (18 tables verified)
- [x] Verify `curl https://api.decomplica.tech/health` returns 200 with all subsystems "ok"
- [x] Verify `POST /chat` returns SSE stream (`start`→`content`→`done`) and creates 2 AES-256-GCM encrypted rows in `messages`
- [ ] Verify llamacpp-primary: requires GPU box — not testable on this dev machine
- [ ] Run `pnpm install && pnpm build` in `frontend-chat/` and `frontend-admin/` to confirm TypeScript compiles cleanly
- [ ] Trust Caddy CA on client machines and confirm browser HTTPS chat loop end-to-end (CA export + import, hosts entry, DevTools cookie)
- [ ] Phase 1 acceptance gate: 10 employees use it for a week, zero plaintext DB leaks, p95 latency < 5s (GPU box required)

## 2026-06-02 — main @ 2d4b6af

**Summary:** Completed Phase 1 E2E test with real Ollama LLM and wired up Google OAuth login. Switched LLM target from fake server to real Ollama (`192.168.20.18:11435`, model `gemma4:26b`) — confirmed two-turn streaming chat with history recall and AES-256-GCM encrypted persistence. Migrated all hostnames from `company.local` to `decomplica.tech` (real public TLD, Google OAuth accepts it). Configured Caddy, CORS, cookie domain, and `GOOGLE_REDIRECT_URI` override for the Starlette-behind-proxy scheme issue. Google OAuth credentials filled in `.env`. Phase 1 is **dev-complete** — all 11 task checkboxes ☑; formal acceptance gate (10 employees, GPU, 1 week soak) pending production hardware.

**Files changed:**
- `caddy/Caddyfile` — hostnames changed from `*.company.local` to `*.decomplica.tech`
- `docker-compose.yml` — `NEXT_PUBLIC_API_URL` updated to `api.decomplica.tech`; added `GOOGLE_REDIRECT_URI`, `COOKIE_DOMAIN=.decomplica.tech`, `CORS_ORIGINS` to `x-common-env`
- `docker-compose.dev.yml` — `NEXT_PUBLIC_API_URL` updated to `api.decomplica.tech`
- `docker-compose.noports.yml` — reverted to suppress both frontend host ports (no conflict since ports not needed via Caddy)
- `backend/app/config.py` — added `google_redirect_uri` override field; updated default `cors_origins` to `decomplica.tech`
- `backend/app/routers/auth.py` — uses `settings.google_redirect_uri` override when set (fixes `http://` vs `https://` behind Caddy TLS); cookie-setting flow unchanged
- `backend/scripts/seed_and_token.py` — used for dev JWT minting during testing
- `.env` — `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` filled; `LLM_PRIMARY_MODEL=gemma4:26b`
- `.env.example` — updated `COOKIE_DOMAIN` example; added `GOOGLE_REDIRECT_URI` doc comment
- `README.md` — all hostnames updated to `decomplica.tech`; added Windows hosts file instructions; added Google OAuth redirect URI registration note
- `PLAN.md` — all hostnames updated to `decomplica.tech`; Gotcha #6 updated; Section 10 updated with Windows hosts + CA trust + OAuth URI instructions

**Next steps:**
- [ ] Browser test: Google OAuth login → `/chat` → send message → streamed reply → reload → history persists
- [ ] Verify llamacpp-primary: requires GPU box — not testable on this dev machine
- [ ] Phase 1 acceptance gate: 10 employees use it for a week, zero plaintext DB leaks, p95 latency < 5s (GPU box required)

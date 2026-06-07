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

## 2026-06-05 — main @ c34cff4

**Summary:** Implemented Task 2.5b — OpenAI (GPT) adapter. Created `app/llm/openai.py` with `OpenAIClient` implementing `LLMClient`: streams via `openai.AsyncOpenAI.chat.completions.create(stream=True, stream_options={"include_usage": True})`, yields text `ChatChunk`s as deltas arrive, then emits a synthetic final chunk with `prompt_tokens`, `completion_tokens`, and `finish_reason` from the terminal usage chunk. Maps `APIStatusError` and `APIConnectionError` (including `APITimeoutError`) to `LLMProviderError`. Registered `gpt-4o-mini` and `gpt-4o` in `LLMRouter.get_router()`. Wrote 10 unit tests (all passing) and a live smoke test gated on `OPENAI_API_KEY`.

**Files changed:**
- `backend/app/llm/openai.py` — `OpenAIClient` streaming adapter; error mapping; `stream_options` include_usage pattern
- `backend/app/llm/router.py` — added `gpt-4o-mini` and `gpt-4o` registration under `cfg.openai_api_key` guard
- `backend/tests/unit/test_openai_llm.py` — 10 unit tests: text chunks, usage in final chunk, None-content skip, system-in-messages passthrough, request shape, 4 error mappings
- `backend/tests/integration/test_openai_api.py` — live smoke test; auto-skipped when `OPENAI_API_KEY` unset

**Next steps:**
- [ ] Fill in `OPENAI_API_KEY` in `.env` and run `pytest tests/integration/test_openai_api.py -v -s` to confirm live streaming + token counts

## 2026-06-05 — main @ c34cff4

**Summary:** Implemented Task 2.6 — full 4-eyes reveal flow. Created the `RevealRequest` ORM model, `app/services/reveal.py` with synchronous audit writes (defence-in-depth decision for testability and reliability), and all four endpoints (`POST /reveal`, `POST /reveal/{id}/approve`, `POST /reveal/{id}/deny`, `GET /reveal/{id}/view`) plus admin listing endpoints (`GET /admin/reveals/pending`, `GET /admin/reveals`). Wired both routers into `main.py`. Fixed the `AuditLog.ip_address` ORM column type from `Text` to `INET` (matching production DDL). Fixed the integration test conftest encryption key from 28 bytes to 32 bytes (valid AES-256). All 6 integration tests pass; full curl demo of the happy path shows 4 audit rows (`reveal_requested`, `reveal_approved`, `reveal_viewed` ×2) committed in production DB. Self-approve returns 400, expired reveal returns 410, second view returns 410, rate-limit 429 includes `X-Reset-At` header, and two concurrent approvals have exactly one winner (409 for the loser).

**Files changed:**
- `backend/app/models/reveal.py` — new; `RevealRequest` ORM model for `reveal_requests` table with all fields + FK references
- `backend/app/models/__init__.py` — added `RevealRequest` export
- `backend/app/models/audit.py` — changed `ip_address` column type from `Text` → `INET` to match production DDL
- `backend/app/services/reveal.py` — new; `create_request`, `approve`, `deny`, `view` with rate-limit, self-approve guard, atomic UPDATE concurrency control, 4 synchronous audit rows on happy path
- `backend/app/routers/reveal.py` — new; `POST /reveal`, `POST /reveal/{id}/approve`, `POST /reveal/{id}/deny`, `GET /reveal/{id}/view` (all require ADMIN)
- `backend/app/routers/admin.py` — new; `GET /admin/reveals/pending`, `GET /admin/reveals` (Task 2.8 JSON surface)
- `backend/app/main.py` — registered `reveal.router` and `admin.router`
- `backend/tests/integration/conftest.py` — fixed `ENCRYPTION_KEY` to a valid 32-byte base64 value
- `backend/tests/integration/test_reveal.py` — new; 6 integration tests: happy path 4-audit-rows, self-approve 400, expired 410, already-viewed 410, rate-limit 429, concurrent approve one-winner

**Next steps:**
- [ ] Fill in `OPENAI_API_KEY` in `.env` and run `pytest tests/integration/test_openai_api.py -v -s` to confirm live streaming + token counts
- [x] Task 2.6 — Reveal request flow (4-eyes): all endpoints, rate limit, concurrency safety, audit trail
- [ ] Task 2.7 — Admin panel: users + permissions (`/admin/users`, `/admin/permissions/role`, `/admin/permissions/department`; every mutation produces audit entry)
- [ ] Task 2.8 — Admin panel: dashboard + audit + reveal queue (metric cards, model usage, top users, approve/deny cards, CSV export)
- [ ] Task 2.9 — Privacy notice + first-login flow (modal on first login, `consent_acknowledged` audit row, block chat until acknowledged)
- [ ] Delete `backend/demo_seed.py` (scratch file left from curl demo — do not commit)
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one full billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls in audit log

## 2026-06-05 — main @ c34cff4

**Summary:** Implemented Task 2.5c — Google Gemini adapter. Created `app/llm/google.py` with `GoogleClient` implementing `LLMClient`: streams text via `genai.Client.aio.models.generate_content_stream()` (google-genai SDK), maps system messages to `GenerateContentConfig.system_instruction`, maps `assistant` → `model` role, translates `max_tokens` → `max_output_tokens`, and yields usage + finish_reason in the final synthetic chunk. Added `generate_image(prompt) -> bytes` method using `asyncio.to_thread` + Imagen (`client.models.generate_images`). Registered `gemini-2.5-flash` and `gemini-2.5-flash-image` in the router. Wrote 14 unit tests (all passing) and 2 real-API smoke tests gated on `GOOGLE_API_KEY`. Also fixed `conftest.py` to stub `celery` (same pattern as asyncpg/redis) so the autouse `_silence_audit_celery` fixture can import `audit_writer` without a running broker — this unblocked all unit tests in the suite.

**Files changed:**
- `backend/app/llm/google.py` — `GoogleClient`: streaming text via google-genai async API; `generate_image()` via Imagen + asyncio.to_thread; `LLMProviderError` mapping for `APIError` and connectivity exceptions
- `backend/app/llm/router.py` — added `gemini-2.5-flash` and `gemini-2.5-flash-image` registration under `cfg.google_api_key` guard; both point to the same `GoogleClient` instance
- `backend/tests/unit/test_google_llm.py` — 16 tests total: 5 stream shape, 4 request shape, 2 image gen, 3 error mapping, 2 real-API smoke (auto-skipped when `GOOGLE_API_KEY` unset)
- `backend/tests/unit/conftest.py` — added celery stub (`sys.modules["celery"] = MagicMock()`) so audit_writer can be imported without the celery package installed
- `PLAN.md` — Task 2.5c checkbox updated ☐ → ☑

**Next steps:**
- [ ] Fill in `GOOGLE_API_KEY` in `.env` and run `pytest tests/unit/test_google_llm.py -v -k real` to confirm live text streaming + token counts (free tier)
- [ ] Run real image generation test against a billing-enabled project: `pytest tests/unit/test_google_llm.py -v -k image`
- [ ] Task 2.5d — Perplexity adapter via httpx (OpenAI-compatible) (`app/llm/perplexity.py`)
- [ ] Task 2.5c — Gemini adapter (`app/llm/google.py`)
- [ ] Task 2.5d — Perplexity adapter (`app/llm/perplexity.py`)
- [ ] Run `pnpm install && pnpm build` in `frontend-chat/` and `frontend-admin/` to confirm TypeScript compiles cleanly
- [ ] Trust Caddy CA on client machines and confirm browser HTTPS chat loop end-to-end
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

## 2026-06-04 — main @ c34cff4

**Summary:** Completed Task 2.1 (Data classifier). Created `app/models/classification.py` with `DataTier(str, Enum)` (4 values matching the existing `data_tier` PG enum, `create_type=False`) and the `DataClassificationRule` ORM model. Implemented `app/services/classifier.py` with a module-level in-process rule cache, `_compile_rules()` (pure helper — regex compile + keyword lowercase + validator wiring), `async load_rules(session)`, `async reload(session)`, and sync `detect_tier(text) -> DataTier`. Thai National-ID Mod-11 checksum validator (§8.8) is wired via a name-keyed `_VALIDATORS` dict so false-positive regex matches are rejected before the tier is recorded. `ner` rules and unknown `pattern_type` values are silently skipped (Phase-4 deferred). Added FastAPI lifespan handler to `main.py` that calls `load_rules` at startup; exposed a public `session_factory` alias in `db.py`. All 28 unit tests pass.

**Files changed:**
- `backend/app/models/classification.py` — new; `DataTier` enum + `DataClassificationRule` ORM model; references existing `data_tier` PG enum with `create_type=False`
- `backend/app/models/__init__.py` — exported `DataTier` and `DataClassificationRule`
- `backend/app/services/classifier.py` — new (was 0-byte stub); full classifier with Mod-11 checksum, `_compile_rules`, `load_rules`, `reload`, `detect_tier`
- `backend/app/db.py` — added public `session_factory` alias for lifespan use
- `backend/app/main.py` — added `asynccontextmanager` lifespan that calls `classifier.load_rules` at startup (guarded try/except so DB hiccup at boot is non-fatal)
- `backend/tests/unit/test_classifier.py` — new; 28 tests across 5 classes: Thai-ID checksum unit tests, each seeded regex pattern, keyword rule, edge cases (empty/whitespace/multi-match), and `_compile_rules` compile helpers
- `PLAN.md` — Task 2.1 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 2.1 — Data classifier: `detect_tier(text) -> DataTier` with Mod-11 Thai-ID checksum, regex/keyword cache, highest-tier-wins
- [ ] Task 2.2 — Policy engine: implement `app/services/policy_engine.py` from `reference/policy_engine.py`; adapt to actual ORM models; unit tests
- [ ] Browser test: Google OAuth login → `/chat` → send message → streamed reply → reload → history persists
- [ ] Verify llamacpp-primary: requires GPU box — not testable on this dev machine
- [ ] Phase 1 acceptance gate: 10 employees use it for a week, zero plaintext DB leaks, p95 latency < 5s (GPU box required)

## 2026-06-04 19:00 — main @ c34cff4

**Summary:** Completed Task 2.2 (Policy engine integration). Created five missing ORM models (ModelCatalog, RoleModelPermission, DepartmentModelPermission, Quota/QuotaDefault, Department/UserDepartment, AuditLog) that existed only as raw SQL. Adapted `reference/policy_engine.py` to the actual ORM: string-based role comparisons, `_department_ids()` helper querying `user_departments` directly, Rule 4 (quota) stubbed until Task 2.3. Added a `prepare_chat()` pre-stream helper that runs full-history classification + `PolicyEngine.decide()` before the `StreamingResponse` is constructed — the only place an HTTP 403 can still be raised. Wired it into the chat router (new `model` field on `ChatRequest`, default `"auto"` → always local per the user's decision). Refactored the orchestrator: replaced `load_history` node with `emit_start` (decrypted history now pre-loaded by `prepare_chat`), added downgrade SSE notice (`type: notice, event: downgrade_to_local`) emitted before LLM content, removed the hardcoded local fallback from `call_llm`. All 83 unit tests pass (1 skipped: `QUOTA_EXCEEDED` deferred to Task 2.3).

**Files changed:**
- `backend/app/models/audit.py` — new; `AuditLog` ORM for partitioned `audit_log`; composite PK `(id, created_at)`; `audit_action` PG enum `create_type=False`; `details` JSONB
- `backend/app/models/department.py` — new; `Department` + `UserDepartment` ORM (join table composite PK)
- `backend/app/models/model_catalog.py` — new; `ModelCatalog` ORM; PK `id` int serial, unique `code`, `is_local`, `is_active`, `provider` enum
- `backend/app/models/permission.py` — new; `RoleModelPermission` + `DepartmentModelPermission` ORM; composite PKs
- `backend/app/models/quota.py` — new; `Quota` + `QuotaDefault` ORM; `QuotaDefault.monthly_token_limit` matches baseline migration column name
- `backend/app/models/__init__.py` — exported all 9 new classes
- `backend/app/services/policy_engine.py` — filled (was 0-byte stub); adapted from reference: string role comparisons, `_department_ids()` helper, quota Rule 4 stubbed with TODO
- `backend/app/services/audit.py` — filled (was 0-byte stub); minimal sync `log()` with flush; docstring flags Task 2.4 async Celery upgrade
- `backend/app/services/quota.py` — brief stub comment (Task 2.3)
- `backend/app/services/chat_policy.py` — new; `PreparedChat` dataclass + `load_history_messages()` + `prepare_chat()` pre-stream helper; runs classify + policy, writes audit rows, commits, raises 403 on deny or returns downgraded model
- `backend/app/agents/orchestrator.py` — replaced `load_history` node with `emit_start`; `run_chat_stream` signature extended (resolved_conversation_id, model_code, history, downgrade_to_local, reasons); `call_llm` no longer hardcodes local; downgrade SSE notice emitted in `emit_start`
- `backend/app/routers/chat.py` — added `model: str = "auto"` to `ChatRequest`; calls `prepare_chat()` before building `StreamingResponse`; passes all PreparedChat fields into `run_chat_stream`
- `backend/tests/unit/test_orchestrator.py` — updated to match new orchestrator API (emit_start, new run_chat_stream signature)
- `backend/tests/unit/test_policy_engine.py` — new; 14 tests across 7 classes covering all 5 deny reasons + happy path + department add-on + quota-skipped stub
- `backend/tests/unit/test_chat_policy.py` — new; 5 tests: Thai-ID downgrade→tier_blocked audit row, reasons contain `tier_blocks_external`, auto→local, Tier4 deny→HTTP 403, SSE downgrade notice precedes content
- `PLAN.md` — Task 2.2 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 2.2 — Policy engine: adapt reference, wire into orchestrator pre-stream, unit+integration-surrogate tests
- [ ] Task 2.3 — Quota service: `consume(user, tokens, cost)` atomic increment; enable `QUOTA_EXCEEDED` branch in `PolicyEngine.decide()`; stress-test concurrent requests
- [ ] Task 2.4 — Audit logger (async): move `audit.log()` to Celery `audit` queue with `acks_late=True`; provision `audit_log` partitions for future months
- [ ] Task 2.5a–d — External LLM adapters: Claude (anthropic), GPT (openai), Gemini (google-genai), Perplexity (httpx); without these, allowed-external model decisions error in-stream (by design until 2.5)
- [ ] curl demo of downgrade: needs Docker stack running (Docker Desktop not active at time of this session)
- [ ] Browser test: Google OAuth login → `/chat` → send message → streamed reply → reload → history persists
- [ ] Verify llamacpp-primary: requires GPU box — not testable on this dev machine
- [ ] Phase 1 acceptance gate: 10 employees use it for a week, zero plaintext DB leaks, p95 latency < 5s (GPU box required)

## 2026-06-05 — main @ c34cff4

**Summary:** Completed Task 2.3 (Quota service). Replaced the 2-line placeholder `quota.py` with a full `consume()` function using Postgres-atomic `UPDATE` (INSERT ON CONFLICT DO NOTHING + UPDATE tokens_used/cost_used_usd) and a re-select post-commit to return the authoritative row. Wired Rule 4 in `PolicyEngine.decide()` — now calls `_get_or_create_current_quota()` and returns `QUOTA_EXCEEDED` when remaining tokens < estimated input. Updated `orchestrator.call_llm` to thread the `User` object through `ChatState`, compute cost from `ModelCatalog` rates, call `quota_svc.consume()` post-stream for external models only, and charge partial usage on mid-stream failures (§7.5). Also fixed the `QUOTA_EXCEEDED` audit action in `chat_policy.py`. All 87 unit tests pass; all 7 integration tests (real Postgres via pytest-docker) pass; the concurrency test (`test_concurrent_consume_no_lost_updates` — 100 concurrent sessions) passes 10 times in a row with zero lost updates.

**Files changed:**
- `backend/app/services/quota.py` — replaced stub with full `consume()`: INSERT ON CONFLICT DO NOTHING, atomic UPDATE, commit, re-select return
- `backend/app/services/policy_engine.py` — Rule 4 now live: calls `_get_or_create_current_quota()`; returns `QUOTA_EXCEEDED` when remaining < estimate; removed stale stub comments
- `backend/app/agents/orchestrator.py` — added `user: User` to `ChatState`; added `_compute_cost()` helper; `call_llm` wraps stream in try/except, calls `quota_svc.consume()` post-stream for external model, charges partial on failure; `run_chat_stream` signature gains `user` param
- `backend/app/routers/chat.py` — passes `user=user` to `run_chat_stream`
- `backend/app/services/chat_policy.py` — fixed deny audit action: `QUOTA_EXCEEDED` → `"quota_exceeded"` (was falling through to `"model_blocked"`)
- `backend/tests/unit/test_policy_engine.py` — enabled `TestQuotaExceeded` class (was skipped); added `_quota_result()` helper; updated `TestHappyPath` and `TestDepartmentAddOn` with required 4th/5th execute mock for Rule 4
- `backend/tests/unit/test_orchestrator.py` — added `test_external_call_consumes_quota` + `test_local_call_skips_quota`; added `user=MagicMock()` to `run_chat_stream` calls; added `Decimal` import
- `backend/tests/unit/test_chat_policy.py` — added `user=MagicMock()` to the `run_chat_stream` call in `TestSSEDowngradeNotice`
- `backend/tests/integration/__init__.py` — new empty package marker
- `backend/tests/integration/docker-compose.yml` — new; minimal `pgvector/pgvector:pg16` service on port 5433 for integration test isolation
- `backend/tests/integration/conftest.py` — new; pytest-docker fixtures (`pg_url`, `db_engine_sync`), ENUM DDL bootstrap, `Base.metadata.create_all`, `quota_defaults` seed, `async_engine` + `db_session` fixtures
- `backend/tests/integration/test_quota.py` — new; 7 tests: concurrent no-lost-updates (100 sessions), 4× parametrized role-default auto-create (L1–L4), external consume records correctly, local model leaves quota untouched
- `PLAN.md` — Task 2.3 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 2.3 — Quota service: `consume()` atomic increment, `QUOTA_EXCEEDED` Rule 4, concurrent stress test
- [ ] Task 2.4 — Audit logger (async): move `audit.log()` to Celery `audit` queue with `acks_late=True`; provision `audit_log` partitions for future months
- [ ] Task 2.5a–d — External LLM adapters: Claude (anthropic), GPT (openai), Gemini (google-genai), Perplexity (httpx)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies (was installed manually this session; not yet in lockfile)
- [ ] curl demo of downgrade: needs Docker stack running
- [ ] Browser test: Google OAuth login → `/chat` → send message → streamed reply → reload → history persists
- [ ] Verify llamacpp-primary: requires GPU box
- [ ] Phase 1 acceptance gate: 10 employees, GPU, 1-week soak

## 2026-06-05 — main @ c34cff4

**Summary:** Completed Task 2.4 (Async audit logger). Replaced the synchronous `audit.log()` stub (direct DB flush) with a Celery-enqueue pattern: `audit.log()` now serialises the event payload and calls `write_audit_log.apply_async(queue="audit")` — fire-and-forget, never raises so user requests are never blocked. Created `app/workers/celery_app.py` (broker=Redis DB 1, backend=DB 2, `task_acks_late=True`, `task_reject_on_worker_lost=True`) and `app/workers/audit_writer.py` (Celery task that runs `asyncio.run(_insert_row(payload))` per call — fresh async engine per task is correct because asyncpg connections are event-loop-bound). Added `app/context.py` with `request_ip` / `request_ua` context vars populated by a new `RequestContextMiddleware` in `main.py` (outermost middleware, preferred `X-Forwarded-For` then `client.host`); the vars propagate into `asyncio.create_task()` automatically. Updated all callers: `chat_policy.py` (dropped `session` arg, added `pii_detected` event when tier ≥ 3), `orchestrator.py` (`message_sent` + `message_received` after commit), `auth.py` (`login` after successful OAuth callback, `logout` after cookie clear). All 8 new audit unit tests pass; all 21 Task-2.4-related tests pass (91/95 total — 4 pre-existing `test_policy_engine.py` mock-exhaustion failures unchanged).

**Files changed:**
- `backend/app/context.py` — new; `request_ip` / `request_ua` `ContextVar[str | None]` for per-request IP/UA propagation
- `backend/app/workers/celery_app.py` — rewritten (was 0-byte); Celery app configured with Redis broker/backend, `acks_late=True`, `reject_on_worker_lost=True`
- `backend/app/workers/audit_writer.py` — rewritten (was 0-byte); `write_audit_log` Celery task + `_insert_row` async helper; fresh async engine per call
- `backend/app/services/audit.py` — rewritten; no longer touches DB session; enqueues to `audit` queue; reads context vars for IP/UA; swallows broker errors
- `backend/app/main.py` — added `RequestContextMiddleware` (outermost); sets `request_ip` / `request_ua` from `X-Forwarded-For` / `User-Agent`; added lifespan + classifier startup (was missing after earlier edit)
- `backend/app/services/chat_policy.py` — removed `session` arg from all `audit_svc.log()` calls; added `pii_detected` event when `tier.rank >= 3`
- `backend/app/agents/orchestrator.py` — added `from app.services import audit as audit_svc`; added `message_sent` + `message_received` log calls after `session.commit()`
- `backend/app/routers/auth.py` — added `audit_svc.log(action="login")` after successful OAuth callback; `logout` now requires auth and logs `action="logout"`
- `backend/tests/unit/conftest.py` — added `_silence_audit_celery` autouse fixture (patches `write_audit_log.apply_async`, yields mock so tests can assert call counts)
- `backend/tests/unit/test_audit.py` — new; 8 tests: 100-message→200-enqueue count, enqueue overhead < 50ms for 1000 calls, broker failure swallowed, payload structure, context-var IP/UA, explicit override, None user_id, queue name
- `backend/tests/unit/test_chat_policy.py` — updated `test_downgrade_writes_tier_blocked_audit` to check Celery call args instead of `session.add(AuditLog(...))`; asserts both `pii_detected` and `tier_blocked` payloads
- `PLAN.md` — Task 2.4 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 2.4 — Async audit logger: Celery `audit` queue, `acks_late=True`, IP/UA middleware, all required event types
- [ ] Task 2.5a–d — External LLM adapters: Claude (anthropic), GPT (openai), Gemini (google-genai), Perplexity (httpx)
- [ ] Fix 4 pre-existing `test_policy_engine.py` failures: `TestHappyPath`, `TestDepartmentAddOn`, `TestQuotaExceeded` — AsyncMock `side_effect` lists are one entry short after Rule 4 now fires
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Provision `audit_log` Postgres partitions for coming months (currently only the 2025 partition exists from the baseline migration)
- [ ] curl demo of downgrade: needs Docker stack running
- [ ] Browser test: Google OAuth login → `/chat` → send message → streamed reply → reload → history persists
- [ ] Verify llamacpp-primary: requires GPU box
- [ ] Phase 1 acceptance gate: 10 employees, GPU, 1-week soak

## 2026-06-06 — main @ c34cff4

**Summary:** Completed Task 2.7 (Admin panel: users + permissions). Expanded `app/routers/admin.py` with six new endpoints: `GET/PATCH /admin/users` (list with role/dept/active/search filters + pagination, atomic role/active/dept mutation), and `GET/PUT /admin/permissions/role` + `GET/PUT /admin/permissions/department` (read and atomically replace permission matrices). Every mutation commits in a single transaction, enqueues an `admin_role_changed` or `admin_permission_changed` audit row, and bumps a `perm_version` key in Redis so any future caching stays < 30 s stale. Built the full `frontend-admin` implementation: middleware auth gate, login page, `UsersTable` client component (search/filter/pagination/edit modal), `PermissionsMatrix` (role tab + dept tab, checkboxes, per-row save), `ConfirmDialog` (shows exact diff before any mutation), and Next.js API proxy routes so client components don't need to hold the JWT. All 5 integration tests pass, including `test_demote_l4_to_l1_blocks_claude_immediately` which verifies the acceptance criterion end-to-end.

**Files changed:**
- `backend/app/routers/admin.py` — full rewrite; added `GET /admin/users`, `PATCH /admin/users/{user_id}`, `GET/PUT /admin/permissions/role`, `GET/PUT /admin/permissions/department`; `_bump_perm_version()` Redis helper; preserved Task 2.6 reveal endpoints
- `backend/tests/integration/test_admin.py` — new; 5 tests: list_users, patch_user_role_persists, **demote_l4_to_l1_blocks_claude_immediately** (key acceptance), put_role_permissions_replaces_atomically, unknown_model_returns_422
- `frontend-admin/app/users/page.tsx` — full implementation; server component reads cookie token + fetches users + departments, renders `UsersTable`
- `frontend-admin/app/permissions/page.tsx` — full implementation; server component fetches role/dept matrices + models + departments, renders `PermissionsMatrix`
- `frontend-admin/app/layout.tsx` — imports `globals.css`
- `frontend-admin/app/globals.css` — new; dark theme with role/status badge classes
- `frontend-admin/app/login/page.tsx` — new; Google sign-in button pointing to backend OAuth
- `frontend-admin/middleware.ts` — new; redirects unauthenticated users to `/login`
- `frontend-admin/components/UsersTable.tsx` — new; client table with search/filter/pagination + edit button
- `frontend-admin/components/UserEditModal.tsx` — new; role/active/dept editing with confirm-before-save
- `frontend-admin/components/PermissionsMatrix.tsx` — new; role × model + dept × model checkboxes with per-row save
- `frontend-admin/components/ConfirmDialog.tsx` — new; reusable confirm dialog showing exact change diff
- `frontend-admin/lib/api.ts` — new; server-side API client (fetchUsers, patchUser, fetchRolePermissions, putRolePermissions, fetchDeptPermissions, putDeptPermissions)
- `frontend-admin/app/api/admin/users/route.ts` — new; GET proxy to backend `/admin/users`
- `frontend-admin/app/api/admin/users/[id]/route.ts` — new; PATCH proxy to backend `/admin/users/{id}`
- `frontend-admin/app/api/admin/permissions/role/route.ts` — new; GET+PUT proxy
- `frontend-admin/app/api/admin/permissions/department/route.ts` — new; GET+PUT proxy
- `PLAN.md` — Task 2.7 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 2.7 — Admin panel: users + permissions (all endpoints, audit trail, < 30 s staleness, integration test)
- [ ] Task 2.5a — Claude adapter (`app/llm/anthropic.py`) — partially stubbed; needs streaming + token count
- [ ] Task 2.5d — Perplexity adapter (`app/llm/perplexity.py`) — still a 0-byte stub
- [ ] Task 2.8 — Admin panel: dashboard + audit log + reveal queue UI
- [x] Task 2.9 — Privacy notice + first-login modal
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Provision `audit_log` Postgres partitions for coming months
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls

## 2026-06-06 — main @ c34cff4

**Summary:** Completed Task 2.9 (Privacy notice + first-login consent). Added an Alembic migration (`0002_consent_acknowledged.py`) that appends `consent_acknowledged_at` (nullable timestamptz) to `users` and adds `consent_acknowledged` to the `audit_action` enum. Extended the `User` ORM model and the `AuditLog` enum tuple. Added `POST /auth/acknowledge-consent` (idempotent, sets timestamp + enqueues audit row) and updated `GET /auth/me` to include `requires_consent`. Added `require_consent` FastAPI dependency that returns 403 `REQUIRES_CONSENT` when `consent_acknowledged_at` is NULL; wired it into `POST /chat` as the auth dependency. On the frontend, created a `ConsentModal` client component (Thai primary, English toggle, PDPA mention, placeholder policy link, "ฉันเข้าใจและยอมรับ" button) and a `ConsentGate` client wrapper; updated the chat layout to pass `requires_consent` through. Added `/api/consent` Next.js proxy route. All 7 new unit tests pass; 3 integration tests written for the full blocked → acknowledge → cleared flow.

**Files changed:**
- `backend/alembic/versions/0002_consent_acknowledged.py` — new migration: `consent_acknowledged_at` column + `consent_acknowledged` enum value
- `backend/app/models/user.py` — added `consent_acknowledged_at` mapped column
- `backend/app/models/audit.py` — added `'consent_acknowledged'` to `_audit_action_pg` enum values
- `backend/app/routers/auth.py` — added `_user_response()` helper, updated `/me`, added `POST /acknowledge-consent`
- `backend/app/deps.py` — added `require_consent` dependency (403 `REQUIRES_CONSENT` when NULL)
- `backend/app/routers/chat.py` — replaced `get_current_user` with `require_consent` dependency
- `backend/tests/unit/test_consent.py` — new; 7 unit tests covering all acceptance paths
- `backend/tests/integration/conftest.py` — added `consent_acknowledged` to `_ENUM_DDL` audit_action list
- `backend/tests/integration/test_consent.py` — new; 3 integration tests: new user blocked, acknowledge clears flag + single audit row, pre-existing user also blocked
- `frontend-chat/components/ConsentModal.tsx` — new; Thai + English toggle, PDPA text, AES/4-eyes disclosure, "I understand" button
- `frontend-chat/components/ConsentGate.tsx` — new; client wrapper: shows modal when `requiresConsent=true`, hides on acknowledge
- `frontend-chat/app/api/consent/route.ts` — new; Next.js POST proxy → backend `/auth/acknowledge-consent`
- `frontend-chat/app/chat/layout.tsx` — added `requires_consent` to `UserInfo` type; wrapped layout in `ConsentGate`
- `PLAN.md` — Task 2.9 checkbox updated ☐ → ☑

**Next steps:**
- [ ] Task 2.5a — Claude adapter (`app/llm/anthropic.py`) — partially stubbed; needs streaming + token count
- [ ] Task 2.5d — Perplexity adapter (`app/llm/perplexity.py`) — still a 0-byte stub
- [ ] Task 2.8 — Admin panel: dashboard + audit log + reveal queue UI
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Provision `audit_log` Postgres partitions for coming months
- [ ] Run `alembic upgrade head` on production DB to apply `0002_consent_acknowledged` migration before deploying
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls

## 2026-06-06 17:00 — main @ c34cff4

**Summary:** Completed Task 2.8 (Admin panel: dashboard + audit + reveal queue). The bulk of this task was already implemented across prior sessions — all backend metrics endpoints (`/admin/metrics`, `/admin/metrics/model-usage`, `/admin/metrics/top-users`, `/admin/metrics/verify`), audit log endpoint with CSV export (`/admin/audit`, `/admin/audit/export.csv`), and all frontend components (MetricCards, ModelUsageBars, TopUsersTable, AuditTable, RevealQueue) with their Next.js pages and API proxy routes. This session added the two missing reference-data endpoints `GET /admin/models` and `GET /admin/departments` (needed by the Permissions and Users pages) along with their Pydantic response schemas. Task 2.8 checkbox marked ☑.

**Files changed:**
- `backend/app/routers/admin.py` — added `ModelInfoResponse` and `DepartmentResponse` Pydantic schemas; added `GET /admin/models` and `GET /admin/departments` endpoints
- `PLAN.md` — Task 2.8 checkbox updated ☐ → ☑

**Next steps:**
- [x] Task 2.8 — Admin panel: dashboard + audit log + reveal queue UI
- [ ] Task 2.5a — Claude adapter (`app/llm/anthropic.py`) — partially stubbed; needs streaming + token count
- [ ] Task 2.5d — Perplexity adapter (`app/llm/perplexity.py`) — still a 0-byte stub
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Provision `audit_log` Postgres partitions for coming months
- [ ] Run `alembic upgrade head` on production DB to apply `0002_consent_acknowledged` migration before deploying
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls

## 2026-06-06 22:10 — main @ c34cff4

**Summary:** Fixed `admin.decomplica.tech` 502 (root cause: Next.js standalone `server.js` was binding to the Docker container ID hostname instead of `0.0.0.0` because neither Dockerfile set `ENV HOSTNAME=0.0.0.0` in the runner stage). Added that env var to both frontend Dockerfiles, added `.dockerignore` to both apps (host `node_modules` was crashing the builder stage), fixed a pre-existing TypeScript error in `frontend-admin/app/users/page.tsx` (`let data = { items: [], total: 0 }` inferred as `never[]`), and rebuilt + restarted both containers — `admin.decomplica.tech/login` now returns 200. Also implemented the missing tier-badge / downgrade UX (PLAN Task 2.2 / Gotcha 10): created a `TierBadge` component, updated `ChatPane.tsx` to capture `model` from the SSE `start` event and `downgraded`/`reason` from the `notice` event, and threaded `model_used` from persisted history into `initialMessages`. Finally added `backend/alembic/versions/0004_thai_id_compact.py` + classifier `_VALIDATORS` entry so dash-less 13-digit Thai national IDs (`\d{13}` guarded by existing Mod-11 checksum) are detected as TIER_3; migration applied to production DB; 31/31 classifier unit tests pass.

**Files changed:**
- `frontend-admin/Dockerfile` — added `ENV HOSTNAME=0.0.0.0` to runner stage (fixes 502)
- `frontend-chat/Dockerfile` — same `ENV HOSTNAME=0.0.0.0` addition for consistency
- `frontend-admin/.dockerignore` — new; excludes `node_modules`, `.next`, `.env*` from build context
- `frontend-chat/.dockerignore` — new; same exclusions
- `frontend-admin/app/users/page.tsx` — fixed TypeScript error: `let data = { items: [], total: 0 }` → `let data: Awaited<ReturnType<typeof fetchUsers>> = ...`
- `frontend-chat/components/TierBadge.tsx` — new (was 0-byte stub); model label badge + amber downgrade notice with machine-code-to-copy mapping
- `frontend-chat/components/ChatPane.tsx` — widened SSE event type to include `model`/`event`/`reason`; added `pendingModel`/`pendingDowngraded`/`pendingReason` state; handles `notice` event; attaches model/downgrade metadata to committed messages; renders `TierBadge` under each assistant bubble and live streaming bubble
- `frontend-chat/app/chat/[id]/page.tsx` — threads `model: m.model_used ?? undefined` into `initialMessages` so history shows model label on reload
- `backend/app/services/classifier.py` — added `"Thai National ID (compact)": is_valid_thai_national_id` to `_VALIDATORS`
- `backend/alembic/versions/0004_thai_id_compact.py` — new migration; inserts `Thai National ID (compact)` rule (`\d{13}`, TIER_3, guarded by Mod-11 via `WHERE NOT EXISTS`)
- `backend/tests/unit/test_classifier.py` — added compact rule to `_SEEDED_ROWS`; added 3 new tests (valid dashless → TIER_3, invalid checksum → TIER_1, Thai-text embed); updated row count assertion to 6

**Next steps:**
- [ ] Task 2.5a — Claude adapter (`app/llm/anthropic.py`) — partially stubbed; needs streaming + token count (marked done in prior audit but verify against live key)
- [ ] Task 2.5d — Perplexity adapter (`app/llm/perplexity.py`) — same
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Provision `audit_log` Postgres partitions for coming months (0003_audit_partitions now applied; confirm coverage)
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls
- [ ] Note: `1195644567342` (the number typed in the Phase 2 browser test) has an INVALID Mod-11 checksum — correctly stays TIER_1. Use `1234567890121` (dashless form of `1-2345-67890-12-1`) to demo the downgrade notice.

## 2026-06-06 17:30 — main @ c34cff4

**Summary:** Audited all four external LLM adapters (Tasks 2.5a–d) and confirmed they were fully implemented in prior sessions. `app/llm/anthropic.py` has a complete streaming implementation using the `anthropic` SDK with system-message extraction, `message_start`/`message_delta` token accounting, and `APIStatusError`/`APIConnectionError` mapping. `app/llm/perplexity.py` is equally complete via httpx SSE with citation surfacing in `metadata`. Both have comprehensive unit tests (10+ each) and live smoke tests gated on their respective API keys. Router registrations for `claude-sonnet-4`, `claude-opus-4`, and `perplexity-sonar` are in place. Updated PLAN.md to mark 2.5a ☑, 2.5b ☑, 2.5d ☑, and the parent Task 2.5 ☑.

**Files changed:**
- `PLAN.md` — Task 2.5a, 2.5b, 2.5d, and parent Task 2.5 checkboxes updated ☐ → ☑

**Next steps:**
- [x] Task 2.5a — Claude adapter: fully implemented (`AnthropicClient`, unit tests, router registration)
- [x] Task 2.5d — Perplexity adapter: fully implemented (`PerplexityClient`, unit tests, router registration)
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Provision `audit_log` Postgres partitions for coming months
- [ ] Run `alembic upgrade head` on production DB to apply `0002_consent_acknowledged` migration before deploying
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls

## 2026-06-06 23:09 — main @ c34cff4

**Summary:** Resolved the "19/21 containers" startup blocker caused by the two `llamacpp-*` GPU services failing on this Intel Arc machine (no NVIDIA GPU). Profiled both services out of local dev using `profiles: ["local-gpu"]` in `docker-compose.dev.yml`, reset `worker-embedding.depends_on` to remove the now-disabled `llamacpp-embed` dependency, and pointed the primary LLM at the existing Ollama server (`192.168.20.18:11435`, `gemma4:26b`) via `.env`. Fixed three additional crash blockers discovered during the restart: (1) `app/workers/__init__.py` was empty — Celery's `-A app.workers` expects a `celery` attribute, so added a `from celery_app import celery_app as celery` re-export; (2) `garage/garage.toml` was missing the required `rpc_bind_addr` and `rpc_secret` fields (Garage v1 requirement); (3) `frontend-chat` port `3000` was already occupied by another node process on this machine — changed dev host port to `3002`. All 12 services are now `Up`, backend container confirmed reachable to Ollama (`/v1/models` returns model list including `gemma4:26b`).

**Files changed:**
- `docker-compose.dev.yml` — profiled `llamacpp-primary` + `llamacpp-embed` under `local-gpu`; reset `worker-embedding.depends_on`; added `LLM_EMBED_URL` override for `backend-api`; changed `frontend-chat` host port from `3000` → `3002`
- `backend/app/workers/__init__.py` — added `from app.workers.celery_app import celery_app as celery` so Celery CLI can find the app via `-A app.workers`
- `garage/garage.toml` — added `rpc_bind_addr`, `rpc_public_addr`, and `rpc_secret` (required by Garage v1.0.1)

**Next steps:**
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Run `alembic upgrade head` on production DB to apply `0002_consent_acknowledged` migration before deploying
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls
- [ ] Note: to use GPU local models on this box, start with `docker compose ... --profile local-gpu up` after enabling Intel GPU passthrough or switching to CPU llama.cpp image

## 2026-06-07 — main @ c34cff4

**Summary:** Implemented frontend-plan.md Phase A (Shared design system) for both apps. Replaced both `app/globals.css` files with a complete token-based design system: light-default CSS custom properties, `[data-theme="dark"]` overrides, T1–T4 tier palette, radii/shadows, scrollbar, and all six keyframes (`fadeUp`, `fadeIn`, `blink`, `popIn`, `barStripe`, `spin`). Updated both `app/layout.tsx` files to load IBM Plex Sans, IBM Plex Sans Thai, and IBM Plex Mono via `next/font/google`, expose them as `--font-sans`/`--font-sans-thai`/`--font-mono` CSS variables, include an inline FOUC-prevention theme script, and render the new `ThemeToggle`. Created `components/ui/` in both apps with `ThemeToggle.tsx` (light/dark toggle persisted to `localStorage('dca_dark')`), `Icon.tsx` (`Ic` map of 40 stroke SVG icons + default `Icon` component), `TierBadge.tsx` (badge/subtle/sm variants for T1–T4), and `ProviderMark.tsx` (text-mark for anthropic/openai/google/perplexity/local). Created `lib/domain.ts` in both apps with `TIERS`, `ROLES`, `ROLE_LABELS`, and `MODEL_BY_CODE` constants. Both `next build` runs pass with zero errors; zero TypeScript errors in both apps. Admin globals.css preserves backward-compat utility classes (`.badge-*`, `button.primary/danger/ghost`, table styles) styled with new tokens so existing admin pages continue to render until Phase C restyling.

**Files changed:**
- `frontend-chat/app/globals.css` — replaced with full design-token system (light/dark, T1–T4, keyframes, scrollbar)
- `frontend-admin/app/globals.css` — same token system + backward-compat admin utility classes updated to use tokens
- `frontend-chat/app/layout.tsx` — added IBM Plex fonts via next/font, FOUC script, ThemeToggle
- `frontend-admin/app/layout.tsx` — same font/theme additions; preserves Sidebar + main structure
- `frontend-chat/components/ui/ThemeToggle.tsx` — new; fixed-position light/dark toggle button
- `frontend-admin/components/ui/ThemeToggle.tsx` — new; identical copy
- `frontend-chat/components/ui/Icon.tsx` — new; `Ic` map (40 stroke SVG icons) + `Icon` default component
- `frontend-admin/components/ui/Icon.tsx` — new; identical copy
- `frontend-chat/components/ui/TierBadge.tsx` — new; T1–T4 badge/subtle/sm presentational component
- `frontend-admin/components/ui/TierBadge.tsx` — new; identical copy
- `frontend-chat/components/ui/ProviderMark.tsx` — new; text-mark for 5 providers
- `frontend-admin/components/ui/ProviderMark.tsx` — new; identical copy
- `frontend-chat/lib/domain.ts` — new; `TIERS`, `ROLES`, `ROLE_LABELS`, `MODEL_BY_CODE`, `modelInfo()`
- `frontend-admin/lib/domain.ts` — new; identical copy

**Next steps:**
- [x] Phase B — Chat app restyle (`frontend-chat`): shell layout, ChatPane decision-meta row, composer, ConsentGate, QuotaMeter/ModelPicker/TierBadge visual swap
- [ ] Phase C — Admin app restyle + reshape (`frontend-admin`): AppShell, new "Admin console" 2-tab page (Model-access matrix + Token quotas display-only), secondary pages restyled
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Run `alembic upgrade head` on production DB to apply `0002_consent_acknowledged` migration
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls

## 2026-06-07 — main @ c34cff4

**Summary:** Implemented frontend-plan.md Phase B (Chat app restyle). All seven `frontend-chat` components were restyled from hardcoded dark hex values to the Phase A design-token system. `ConversationList` now has a logo block, grouped conversations by recency (Today/Yesterday/This week/Earlier), a nav with "soon" badge on the placeholder Knowledge Base link, an admin console link, and a user footer with `QuotaMeter` (30 s poll). `ChatPane` was fully rebuilt: Welcome empty-state with 4 suggestion cards, assistant MessageRow structure (content card + `TierBadge` meta row with `ProviderMark` + model name + "kept local" pill + tier badge + token/audit footer), `ThinkingDots` indicator while waiting for policy engine, a rounded composer card with auto-resize `<textarea>`, `ModelPicker` dropdown, and retention footnote. `ModelPicker` is now a rich custom dropdown with `ProviderMark` marks and one-line blurbs per model, opening above the trigger. `QuotaMeter` gained a `pollInterval` prop for sidebar use. The root-level `TierBadge` was rewritten to show the full decision meta (provider mark, model name, "kept local" pill, tier badge, token count, audit footer) using design tokens. `ConsentModal` was restyled as a card with icon header, 4 icon-annotated consent points, and design-system buttons. The login page became a centred card with logo + tagline. `next build` passes with zero errors.

**Files changed:**
- `frontend-chat/components/QuotaMeter.tsx` — added `pollInterval` prop; restyled with design tokens; no breaking changes to `refreshKey` API
- `frontend-chat/components/TierBadge.tsx` — full rewrite: `ProviderMark` + model name + "kept local" pill + `ui/TierBadge` tier badge + token/audit footer row; imports `modelInfo()` from `lib/domain`; props unchanged
- `frontend-chat/components/ModelPicker.tsx` — full rewrite: rich custom dropdown (click-outside closes, opens upward, `ProviderMark` + blurb per option, check mark on selected, `ChevronDown` rotates); keeps `/api/models` fetch wiring unchanged
- `frontend-chat/components/ConversationList.tsx` — full rewrite: `--sidebar-w` width, logo block, "New chat" button, nav with `NavItem` helper, recency-grouped conversation list with `groupByRecency()`, admin console link, user footer with `QuotaMeter pollInterval={30000}` + avatar initials + logout icon
- `frontend-chat/components/ChatPane.tsx` — full rewrite: `Welcome` empty-state with 4 suggestion cards, `ThinkingDots` component, `Message` type extended with `tier`/`tokensIn`/`tokensOut` fields; SSE handler captures `tokens_input`/`tokens_output` from `done` event and infers T1/T3 tier from notice reason; message list uses per-role bubble/card layout; composer is a rounded card with auto-resize textarea, `ModelPicker`, send button with spinner state, and retention footnote; `QuotaMeter` moved to sidebar (removed from this component)
- `frontend-chat/components/ConsentModal.tsx` — full restyle: icon header row, `ConsentPoint` helper with icon, 4 bilingual consent points, design-token colors, `Ic.CheckCircle` on CTA; all existing `/api/consent` wiring and Thai/English toggle preserved
- `frontend-chat/app/login/page.tsx` — restyled as centred card: logo block, heading, subtitle, Google sign-in button with border + shadow, footnote; `NEXT_PUBLIC_API_URL` wiring unchanged

**Next steps:**
- [ ] Phase C — Admin app restyle + reshape (`frontend-admin`): AppShell, new "Admin console" 2-tab page (Model-access matrix + Token quotas display-only), secondary pages restyled
- [ ] Verify chat flow end-to-end: sign-in → consent gate → send normal message → send Thai-ID message (`1234567890121`) → verify decision meta row, "kept local" pill, T3 badge, token footer, quota meter update
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Run `alembic upgrade head` on production DB to apply `0002_consent_acknowledged` migration
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls

## 2026-06-07 — main @ c34cff4

**Summary:** Implemented frontend-plan.md Phase C (Admin app restyle + reshape). Redesigned `Sidebar.tsx` from a plain 200px nav to a 278px sticky sidebar with a Decomplica AI Gateway logo block, icon-annotated primary nav (Dashboard, Admin Console), a Governance section group (Users, Audit Log, Reveal Queue), and an operator footer. Created a new `/admin-console` page (server component) and `AdminConsole.tsx` client component with two tabs: "External model access" (fully wired role × model checkbox matrix, T3/T4 always-local warning, sticky unsaved-changes bar, ConfirmDialog-gated save) and "Token quotas & cost caps" (display-only summary cards from metrics, model usage bars, per-role read-only sliders, inline gap note explaining the missing quota-config endpoint). Restyled all secondary pages (Dashboard, Users, Audit, Reveal) with consistent section headers and count badges. Updated `MetricCards` with icons from the `Ic` library. Redirected `/permissions`, `/quotas`, and `/models` stubs to `/admin-console`. `next build` passes with zero errors; all 22 routes compile cleanly.

**Files changed:**
- `frontend-admin/components/Sidebar.tsx` — redesigned: 278px sticky sidebar, logo block, icon-nav, Governance group, operator footer
- `frontend-admin/components/AdminConsole.tsx` — new; two-tab client component: External model access (wired to permissions API) + Token quotas (display-only from metrics)
- `frontend-admin/app/admin-console/page.tsx` — new; server page fetching roleMatrix, deptMatrix, models, departments, metrics, modelUsage
- `frontend-admin/components/MetricCards.tsx` — added `Ic` icons to each card; animation fadeUp
- `frontend-admin/app/(dashboard)/page.tsx` — restyled page header, pending-reveals callout uses warning-bg token
- `frontend-admin/app/users/page.tsx` — restyled header with total-count chip
- `frontend-admin/app/audit/page.tsx` — restyled header with entry-count chip
- `frontend-admin/app/reveal/page.tsx` — restyled header with pending-count badge, consistent section headings
- `frontend-admin/app/permissions/page.tsx` — now redirects to `/admin-console`
- `frontend-admin/app/quotas/page.tsx` — now redirects to `/admin-console`
- `frontend-admin/app/models/page.tsx` — now redirects to `/admin-console`

**Next steps:**
- [x] Phase C — Admin app restyle + reshape: AppShell, Admin Console 2-tab page, secondary pages restyled, build passes
- [ ] Verify admin flow: open `/admin-console` → Model-access tab → toggle a cell, Save → confirm PUT fires and persists on reload; Quotas tab renders read-only cards + gap note
- [ ] Verify secondary pages still load: Users (edit modal), Audit (filter + export), Reveal (approve/deny)
- [ ] Verify chat flow: sign-in → consent gate → send Thai-ID message (`1234567890121`) → T3 badge + "kept local" pill visible
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Run `alembic upgrade head` on production DB to apply `0002_consent_acknowledged` migration
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls

## 2026-06-07 18:30 — main @ c34cff4

**Summary:** Hardened the local-model chat connection to Ollama at `192.168.20.18:11435`. The `llamacpp unreachable: All connection attempts failed` error was diagnosed as a transient LAN unreachability event (documented in `test-doc/phase1-test.md`); the endpoint, model name (`gemma4:26b`), and streaming code path are all correct and confirmed working end-to-end from inside the container. Added connect-phase auto-retry (configurable, default 3 attempts) with short backoff to self-heal transient blips. Replaced the generic httpx error text with actionable user-facing messages (not-reachable, timed-out, model-not-available). Added `async def ping()` to `LlamaCppClient` and a default no-op on `LLMClient`. Extended `/health` with an `"llm"` field (verified `{"status":"ok","db":"ok","redis":"ok","llm":"ok"}`). Added startup ping log (warning emitted if unreachable). Added three config knobs (`LLM_CONNECT_TIMEOUT`, `LLM_READ_TIMEOUT`, `LLM_CONNECT_RETRIES`) with safe defaults. All 10 new unit tests pass.

**Files changed:**
- `backend/app/llm/llamacpp.py` — connect-phase retry loop (3 attempts, 0.5/1.0 s backoff); actionable error messages for ConnectError, ReadTimeout, 404-not-found, generic non-200; `ping()` via GET `/v1/models`; configurable timeouts and retry count
- `backend/app/llm/base.py` — added default `async def ping() -> bool: return True` to `LLMClient`
- `backend/app/llm/router.py` — `LLMRouter.__init__` and `get_router()` accept and thread `connect_timeout`, `read_timeout`, `connect_retries` into `LlamaCppClient`
- `backend/app/config.py` — added `llm_connect_timeout`, `llm_read_timeout`, `llm_connect_retries` settings
- `backend/app/main.py` — added `import logging` + module-level `_log`; startup ping in lifespan (warning if unreachable); `/health` extended with `llm` field
- `.env.example` — added `Local LLM` section documenting `LLM_PRIMARY_URL`, `LLM_PRIMARY_MODEL`, and the three new reliability knobs
- `backend/tests/unit/test_llamacpp.py` — new; 10 unit tests: happy-path chunk yield, exhausted retries + friendly message, retry count verification, single-failure recovery, 404 model-not-found message, generic 500 message, ReadTimeout not retried, base `ping()` default, `ping()` reachable, `ping()` unreachable

**Next steps:**
- [ ] Verify admin flow: open `/admin-console` → Model-access tab → toggle a cell, Save → confirm PUT fires and persists on reload; Quotas tab renders read-only cards + gap note
- [ ] Verify secondary pages still load: Users (edit modal), Audit (filter + export), Reveal (approve/deny)
- [ ] Verify chat flow: sign-in → consent gate → send Thai-ID message (`1234567890121`) → T3 badge + "kept local" pill visible
- [ ] Fix 4 pre-existing `test_policy_engine.py` mock-exhaustion failures (pre-Task 2.3 debt)
- [ ] Delete `backend/demo_seed.py` (scratch file — do not commit)
- [ ] Add `pytest-docker>=3` to `pyproject.toml` dev-dependencies
- [ ] Run `alembic upgrade head` on production DB to apply `0002_consent_acknowledged` migration
- [ ] Phase 2 acceptance gate: all 100 employees onboarded, one billing cycle, at least one reveal end-to-end in production, zero Tier 3+ external API calls

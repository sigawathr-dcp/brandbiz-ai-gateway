FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@9 --activate

# dev stage: install deps so node_modules is available when source is bind-mounted
FROM base AS dev
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install 2>/dev/null || pnpm install
EXPOSE 3000
CMD ["pnpm", "dev"]

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile 2>/dev/null || pnpm install

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG BACKEND_URL=http://backend-api:8000
ENV BACKEND_URL=$BACKEND_URL
RUN pnpm build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
ENV PORT=3000
# Bind to all interfaces so Caddy (and docker-exec health checks) can reach the server.
# Without this Next.js standalone binds to process.env.HOSTNAME which Docker sets to
# the container ID — unreachable from outside the container → 502.
ENV HOSTNAME=0.0.0.0
CMD ["node", "server.js"]

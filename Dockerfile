# Multi-stage build: full Node for building, distroless (no shell, no package manager) for running.
# Final image runs as non-root on port 8080; the laptop also runs it read-only with all capabilities dropped.

FROM node:22-trixie-slim AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
# pnpm version comes from "packageManager" in package.json (corepack verifies its signature)
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM base AS prod-deps
RUN pnpm install --frozen-lockfile --prod

FROM gcr.io/distroless/nodejs22-debian13:nonroot
WORKDIR /app
# Set by selfhost-ci (sha-<commit>); shown on the page and in logs
ARG APP_VERSION=dev
ENV NODE_ENV=production PORT=8080 APP_VERSION=$APP_VERSION
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY migrations ./migrations
COPY package.json ./
USER nonroot
EXPOSE 8080
CMD ["dist/server/index.js"]

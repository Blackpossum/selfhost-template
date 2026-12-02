# selfhost-template

Starter for apps on the consyclestudio.site laptop platform: Hono API + React (Vite) in one container,
Postgres + Redis, deployed by [selfhost-ci](https://github.com/Blackpossum/selfhost-ci).

## Start a new app from this template

```bash
gh repo create Blackpossum/<app> --public --template Blackpossum/selfhost-template --clone
cd <app>
# rename "name" in package.json, edit the code, then:
git switch -c develop && git push -u origin develop   # CI builds, signs, tags :staging
selfhost-app add <app>                                 # on the laptop: keys, DB, routes, staging unit
# test https://<app>-staging.consyclestudio.site (user erwin, password printed by selfhost-app)
git tag v0.1.0 && git push origin v0.1.0               # CI promotes the same image to :prod
selfhost-app add <app>                                 # creates the prod unit
```

Run `selfhost-app add <app>` before the first push to `develop` if you want the first CI run to sign:
it sets the `COSIGN_PRIVATE_KEY` / `COSIGN_PASSWORD` secrets. Without them the publish step fails with a clear message.

## The platform contract

| The app must | Here |
|---|---|
| Listen on `PORT` (8080) | `src/server/config.ts` |
| Answer `GET /healthz` with 200, no dependencies | `src/server/index.ts` |
| Read `DATABASE_URL`, `REDIS_URL`, `REDIS_PREFIX`, `APP_ENV` from the environment | `src/server/config.ts` |
| Prefix every Redis key with `REDIS_PREFIX` (Redis is shared between apps) | `/api/hello` |
| Exit cleanly on SIGTERM within 10 s | `shutdown()` |
| Run read-only as non-root (write only to `/tmp`) | `Dockerfile` |
| Build a single-platform image | `selfhost-ci` handles it |

## Database rules

- Migrations are plain SQL in `migrations/`, applied in name order on start, each once, under an advisory lock.
- **Expand, then contract**: every migration must keep the previous release working, because the laptop rolls
  back to the previous image automatically if a new one fails to start. Add a column, ship, and only drop the
  old one in a later release.
- Staging (`APP_ENV=staging`) reloads `src/server/seed.ts` on every start: fake data only, never a copy of prod.

## Local development

```bash
cp .env.example .env      # point it at a local Postgres and Redis
pnpm install
pnpm dev                  # API on :8080, Vite on :5173 (proxies /api)
pnpm typecheck && pnpm build
```

Dependencies: `pnpm-workspace.yaml` ignores package versions younger than 14 days and runs no install scripts;
Dependabot uses the same 14-day cooldown.

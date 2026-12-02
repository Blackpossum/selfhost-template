import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { Redis } from "ioredis";
import { config, isStaging } from "./config.ts";
import { migrate, sql } from "./db.ts";
import { seed } from "./seed.ts";

const redis = new Redis(config.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 2 });
const app = new Hono();

// Liveness: the process is up. Used by Caddy, Podman and the heartbeat. No dependencies.
app.get("/healthz", (c) => c.text("ok"));

// Readiness: can we reach Postgres and Redis?
app.get("/readyz", async (c) => {
  try {
    await sql`select 1`;
    await redis.ping();
    return c.text("ready");
  } catch {
    return c.text("not ready", 503);
  }
});

app.get("/api/hello", async (c) => {
  const [row] = await sql<{ message: string }[]>`select message from greetings order by id limit 1`;
  const visits = await redis.incr(`${config.redisPrefix}visits`);
  return c.json({
    message: row?.message ?? "No greeting in the database yet.",
    visits,
    env: config.appEnv,
    version: config.version,
  });
});

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal error" }, 500);
});

// The React build. Unknown paths fall back to index.html for client-side routing.
app.use("/*", serveStatic({ root: "./dist/client" }));
app.get("*", serveStatic({ path: "./dist/client/index.html" }));

async function main() {
  const applied = await migrate();
  if (applied.length) console.log(`migrations applied: ${applied.join(", ")}`);
  if (isStaging) {
    await seed();
    console.log("staging seed data loaded");
  }
  await redis.connect();

  const server = serve({ fetch: app.fetch, port: config.port }, (info) => {
    console.log(`listening on :${info.port} (${config.appEnv}, ${config.version})`);
  });

  // Podman stops containers with SIGTERM: finish requests, close connections, exit.
  let stopping = false;
  const shutdown = (signal: string) => {
    if (stopping) return;
    stopping = true;
    console.log(`${signal}: shutting down`);
    server.close(async () => {
      await Promise.allSettled([sql.end({ timeout: 5 }), redis.quit()]);
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("startup failed:", err);
  process.exit(1);
});

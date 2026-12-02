import postgres from "postgres";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { config } from "./config.ts";

export const sql = postgres(config.databaseUrl, {
  max: 5, // staging users are limited to 5 connections
  idle_timeout: 30,
  connect_timeout: 10,
  onnotice: () => {},
});

const MIGRATIONS_DIR = fileURLToPath(new URL("../../migrations/", import.meta.url));
const LOCK_ID = 727_001; // advisory lock: only one instance migrates at a time

// Plain-SQL migrations, applied in file-name order, each once, each in its own transaction.
// Rule (expand, then contract): a migration must keep the PREVIOUS release working,
// because auto-update can roll the app back while the database stays migrated.
export async function migrate(): Promise<string[]> {
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
  const applied: string[] = [];
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(${LOCK_ID})`;
    await tx`create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )`;
    const done = new Set((await tx<{ name: string }[]>`select name from schema_migrations`).map((r) => r.name));
    for (const f of files) {
      if (done.has(f)) continue;
      await tx.unsafe(await readFile(MIGRATIONS_DIR + f, "utf8"));
      await tx`insert into schema_migrations (name) values (${f})`;
      applied.push(f);
    }
  });
  return applied;
}

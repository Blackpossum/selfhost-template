// All configuration comes from the environment. On the laptop these are set by the Quadlet unit
// (Podman secrets for DATABASE_URL / REDIS_URL); locally from .env (see .env.example).
function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

export const config = {
  port: Number(process.env.PORT ?? 8080),
  appEnv: process.env.APP_ENV ?? "development",
  databaseUrl: required("DATABASE_URL"),
  redisUrl: required("REDIS_URL"),
  redisPrefix: process.env.REDIS_PREFIX ?? "app:",
  version: process.env.APP_VERSION ?? "dev",
} as const;

export const isStaging = config.appEnv === "staging";

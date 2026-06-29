/**
 * Environment-driven configuration for the API service. No secrets are
 * hard-coded; everything comes from the process environment (ADR-002).
 */

export interface Config {
  port: number;
  /** Secret used to verify Supabase-issued JWTs (HS256). */
  supabaseJwtSecret: string;
  /** Postgres connection string (Supabase). Required at server bootstrap. */
  databaseUrl?: string;
  /** Browser origins allowed by CORS. Empty = same-origin only. */
  allowedOrigins: string[];
}

/** Parse a comma-separated origin list, trimming blanks. */
export function parseOrigins(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((o) => o.trim())
    .filter((o) => o.length > 0);
}

/** Load and validate configuration. Throws if a required variable is absent. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const supabaseJwtSecret = env.SUPABASE_JWT_SECRET;
  if (!supabaseJwtSecret || supabaseJwtSecret.length === 0) {
    throw new Error("SUPABASE_JWT_SECRET is required");
  }
  const config: Config = {
    port: Number(env.PORT ?? 3000),
    supabaseJwtSecret,
    allowedOrigins: parseOrigins(env.ALLOWED_ORIGINS),
  };
  if (env.DATABASE_URL) config.databaseUrl = env.DATABASE_URL;
  return config;
}

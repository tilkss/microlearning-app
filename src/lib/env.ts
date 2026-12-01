import { z } from "zod";

/**
 * Environment config, validated lazily (so `next build` works without secrets).
 * Shared by the Next.js app, the worker and scripts — do not import "server-only" here.
 */
const schema = z.object({
  APP_PASSWORD: z.string().min(8, "APP_PASSWORD must be at least 8 characters"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must be at least 32 characters"),
  APP_URL: z.url().default("http://localhost:3000"),
  DATABASE_PATH: z.string().default("./data/app.db"),
  MIGRATIONS_DIR: z.string().default("./drizzle"),
  APP_TIMEZONE: z.string().default("Europe/Ljubljana"),
  ANTHROPIC_API_KEY: z.string().optional(),
  CLAUDE_MODEL: z.string().default("claude-haiku-5-5"),
  NASA_API_KEY: z.string().default("DEMO_KEY"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function getEnv(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(
        "Invalid environment:\n" +
          parsed.error.issues
            .map((i) => `  ${i.path.join(".")}: ${i.message}`)
            .join("\n"),
      );
    }
    cached = parsed.data;
  }
  return cached;
}

/** DB-only config that doesn't require auth secrets (used by scripts/worker). */
export function getDbConfig() {
  return {
    databasePath: process.env.DATABASE_PATH ?? "./data/app.db",
    migrationsDir: process.env.MIGRATIONS_DIR ?? "./drizzle",
  };
}

export function getTimezone() {
  return process.env.APP_TIMEZONE ?? "Europe/Ljubljana";
}

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

/**
 * Walk up from cwd to find the monorepo root (`pnpm-workspace.yaml`).
 * `tsx` / `tsx watch` can make `import.meta.url` point at a temp path, so we
 * must not rely on file-relative paths for `.env` resolution alone.
 */
function findMonorepoRoot(): string | null {
  let dir = resolve(process.cwd());
  for (let i = 0; i < 10; i++) {
    if (existsSync(resolve(dir, "pnpm-workspace.yaml"))) return dir;
    const parent = resolve(dir, "..");
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function loadDotenvFiles(): string[] {
  const loaded: string[] = [];
  const root = findMonorepoRoot();

  /** Later entries override earlier when `override` is true (dotenv default is no override). */
  const candidates: { path: string; override: boolean }[] = [];

  if (root) {
    candidates.push({ path: resolve(root, ".env"), override: false });
    candidates.push({ path: resolve(root, "apps", "api", ".env"), override: true });
  }

  candidates.push({ path: resolve(process.cwd(), ".env"), override: true });

  const seen = new Set<string>();
  for (const { path: filePath, override } of candidates) {
    if (seen.has(filePath)) continue;
    seen.add(filePath);
    if (!existsSync(filePath)) continue;
    const result = dotenv.config({ path: filePath, override });
    if (!result.error) loaded.push(filePath);
  }

  return loaded;
}

const loadedEnvPaths = loadDotenvFiles();

/** `.env.example` and similar templates must not be used verbatim in development. */
function looksLikeEnvPlaceholder(s: string): boolean {
  return (
    /YOUR_|REPLACE_ME|CHANGEME|\bxxx\b/i.test(s) ||
    /your_project_id/i.test(s) ||
    s === "https://YOUR_PROJECT_ID.supabase.co"
  );
}

const trim = (v: unknown): unknown => {
  if (v === undefined || v === null || v === "") return undefined;
  return typeof v === "string" ? v.trim() : v;
};

/** Optional secret / connection string: empty or whitespace → unset. */
const optionalNonEmptyString = z.preprocess(trim, z.string().min(1).optional());

const optionalUrl = z.preprocess(trim, z.string().url().optional());

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),

  SUPABASE_URL: z.preprocess(
    trim,
    z
      .string()
      .min(1, "Set SUPABASE_URL in .env")
      .refine((s) => !looksLikeEnvPlaceholder(s), {
        message: "Replace template placeholders with your real Supabase Project URL"
      })
      .pipe(z.string().url())
  ),

  SUPABASE_ANON_KEY: z.preprocess(
    trim,
    z
      .string()
      .min(1, "Set SUPABASE_ANON_KEY in .env")
      .refine((s) => !looksLikeEnvPlaceholder(s), {
        message: "Replace with the anon public key from Supabase (Project Settings → API)"
      })
  ),

  SUPABASE_SERVICE_ROLE_KEY: z.preprocess(
    trim,
    z
      .string()
      .min(1, "Set SUPABASE_SERVICE_ROLE_KEY in .env")
      .refine((s) => !looksLikeEnvPlaceholder(s), {
        message: "Replace with the service_role key from Supabase (server only; never in clients)"
      })
  ),

  OPENAI_API_KEY: optionalNonEmptyString,
  OPENAI_MODEL: z.string().default("gpt-4.1-mini"),

  ANTHROPIC_API_KEY: optionalNonEmptyString,
  ANTHROPIC_MODEL: z.string().default("claude-3-7-sonnet-latest"),

  /** Required for `apps/worker`, optional for API-only dev */
  REDIS_URL: optionalNonEmptyString,

  N8N_WEBHOOK_URL: optionalUrl,
  SLACK_WEBHOOK_URL: optionalUrl
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const fields = parsed.error.flatten().fieldErrors;
  const root = findMonorepoRoot();
  console.error("[@crm/api] Invalid or missing environment variables:\n");
  for (const [key, msgs] of Object.entries(fields)) {
    if (msgs?.length) console.error(`  • ${key}: ${msgs.join("; ")}`);
  }
  if (loadedEnvPaths.length) {
    console.error("\nLoaded .env from:", loadedEnvPaths.join(", "));
  } else {
    console.error("\nNo `.env` file was found. Checked (existing files only):");
    const checkPaths = [
      root && resolve(root, ".env"),
      root && resolve(root, "apps", "api", ".env"),
      resolve(process.cwd(), ".env")
    ].filter(Boolean) as string[];
    for (const p of checkPaths) {
      console.error(`  • ${p} — ${existsSync(p) ? "exists" : "missing"}`);
    }
  }
  console.error(
    "\nCopy `.env.example` to `.env` at the monorepo root and set real Supabase values " +
      `(Project Settings → API). Required: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.\n`
  );
  process.exit(1);
}

export const env = parsed.data;

export const isOpenAIConfigured = (): boolean => Boolean(env.OPENAI_API_KEY);
export const isAnthropicConfigured = (): boolean => Boolean(env.ANTHROPIC_API_KEY);

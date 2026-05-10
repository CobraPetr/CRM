import "dotenv/config";
import { z } from "zod";

const optionalUrl = z.preprocess(
  (v) => (v === "" || v === undefined ? undefined : v),
  z.string().url().optional()
);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),

  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_MODEL: z.string().default("gpt-4.1-mini"),

  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_MODEL: z.string().default("claude-3-7-sonnet-latest"),

  /** Required for `apps/worker`, optional for API-only dev */
  REDIS_URL: z.string().min(1).optional(),

  N8N_WEBHOOK_URL: optionalUrl,
  SLACK_WEBHOOK_URL: optionalUrl
});

export const env = envSchema.parse(process.env);

export const isOpenAIConfigured = (): boolean => Boolean(env.OPENAI_API_KEY);
export const isAnthropicConfigured = (): boolean => Boolean(env.ANTHROPIC_API_KEY);

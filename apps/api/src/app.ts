import Fastify from "fastify";
import { env, isAnthropicConfigured, isOpenAIConfigured } from "./config/env.js";
import { checkSupabaseConnection } from "./integrations/supabase.js";
import { checkOpenAIConnection } from "./integrations/openai.js";
import { checkAnthropicConnection } from "./integrations/anthropic.js";
import { sendN8nEvent } from "./integrations/external-tools.js";
import { v1Routes } from "./routes/v1/index.js";

export async function buildServer(opts?: { logger?: boolean }) {
  const app = Fastify({ logger: opts?.logger ?? false });

  await app.register(v1Routes, { prefix: "/v1" });

  app.get("/health", async () => ({ ok: true, service: "api", env: env.NODE_ENV }));

  app.get("/health/integrations", async () => {
    const supabaseOk = await checkSupabaseConnection();

    const openaiConfigured = isOpenAIConfigured();
    const openaiOk = openaiConfigured ? await checkOpenAIConnection() : null;

    const anthropicConfigured = isAnthropicConfigured();
    const anthropicOk = anthropicConfigured ? await checkAnthropicConnection() : null;

    const ok =
      supabaseOk &&
      (openaiOk === null || openaiOk === true) &&
      (anthropicOk === null || anthropicOk === true);

    return {
      ok,
      integrations: {
        supabase: { configured: true, ok: supabaseOk },
        openai: { configured: openaiConfigured, ok: openaiOk },
        anthropic: { configured: anthropicConfigured, ok: anthropicOk }
      }
    };
  });

  app.post("/events/test", async () => {
    const sent = await sendN8nEvent("crm.test", { source: "api", status: "ready" });
    return { ok: true, n8nSent: sent };
  });

  return app;
}

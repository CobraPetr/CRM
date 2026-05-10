import Fastify from "fastify";
import { env, isAnthropicConfigured, isOpenAIConfigured } from "./config/env.js";
import { checkSupabaseConnection } from "./integrations/supabase.js";
import { checkOpenAIConnection } from "./integrations/openai.js";
import { checkAnthropicConnection } from "./integrations/anthropic.js";
import { sendN8nEvent } from "./integrations/external-tools.js";

const app = Fastify({ logger: true });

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

app
  .listen({ port: env.PORT, host: "0.0.0.0" })
  .then(() => app.log.info(`API running on port ${env.PORT}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });

import { env } from "../config/env.js";

async function postJson(url: string, payload: unknown): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendN8nEvent(event: string, data: Record<string, unknown>): Promise<boolean> {
  if (!env.N8N_WEBHOOK_URL) return false;
  return postJson(env.N8N_WEBHOOK_URL, { event, data, sent_at: new Date().toISOString() });
}

export async function sendSlackAlert(text: string): Promise<boolean> {
  if (!env.SLACK_WEBHOOK_URL) return false;
  return postJson(env.SLACK_WEBHOOK_URL, { text });
}

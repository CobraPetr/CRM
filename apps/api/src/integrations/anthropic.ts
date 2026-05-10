import Anthropic from "@anthropic-ai/sdk";
import { env, isAnthropicConfigured } from "../config/env.js";

let client: Anthropic | null = null;

export function getAnthropic(): Anthropic | null {
  if (!isAnthropicConfigured()) return null;
  if (!client) {
    client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY! });
  }
  return client;
}

/** Minimal request to validate key; incurs small API cost when enabled */
export async function checkAnthropicConnection(): Promise<boolean> {
  const anthropic = getAnthropic();
  if (!anthropic) return false;
  try {
    await anthropic.messages.create({
      model: env.ANTHROPIC_MODEL,
      max_tokens: 16,
      messages: [{ role: "user", content: "reply with ok" }]
    });
    return true;
  } catch {
    return false;
  }
}

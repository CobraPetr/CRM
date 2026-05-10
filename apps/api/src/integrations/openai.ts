import OpenAI from "openai";
import { env, isOpenAIConfigured } from "../config/env.js";

let client: OpenAI | null = null;

export function getOpenAI(): OpenAI | null {
  if (!isOpenAIConfigured()) return null;
  if (!client) {
    client = new OpenAI({ apiKey: env.OPENAI_API_KEY! });
  }
  return client;
}

export async function checkOpenAIConnection(): Promise<boolean> {
  const openai = getOpenAI();
  if (!openai) return false;
  try {
    await openai.models.list();
    return true;
  } catch {
    return false;
  }
}

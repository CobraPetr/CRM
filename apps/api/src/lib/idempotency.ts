import { createHash } from "node:crypto";

type Cached = {
  expiresAt: number;
  statusCode: number;
  payload: unknown;
};

const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 10_000;
const store = new Map<string, Cached>();

function prune(): void {
  const now = Date.now();
  for (const [k, v] of store) {
    if (v.expiresAt <= now) store.delete(k);
  }
  if (store.size <= MAX_ENTRIES) return;
  const sorted = [...store.entries()].sort((a, b) => a[1].expiresAt - b[1].expiresAt);
  const overflow = store.size - MAX_ENTRIES;
  for (let i = 0; i < overflow; i++) store.delete(sorted[i][0]);
}

function normalizeForHash(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(normalizeForHash);
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = normalizeForHash(obj[k]);
  return out;
}

export function stableBodyFingerprint(body: unknown): string {
  const json = JSON.stringify(normalizeForHash(body ?? null));
  return createHash("sha256").update(json).digest("hex");
}

export function idempotencyCacheKey(parts: {
  userId: string;
  key: string;
  method: string;
  path: string;
  bodyFingerprint: string;
}): string {
  return `${parts.userId}:${parts.key}:${parts.method}:${parts.path}:${parts.bodyFingerprint}`;
}

export function getIdempotentResponse(cacheKey: string): Cached | null {
  prune();
  const hit = store.get(cacheKey);
  if (!hit || hit.expiresAt <= Date.now()) {
    if (hit) store.delete(cacheKey);
    return null;
  }
  return hit;
}

export function setIdempotentResponse(
  cacheKey: string,
  statusCode: number,
  payload: unknown
): void {
  prune();
  store.set(cacheKey, {
    expiresAt: Date.now() + TTL_MS,
    statusCode,
    payload
  });
}

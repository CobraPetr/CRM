import { describe, expect, it } from "vitest";
import {
  getIdempotentResponse,
  idempotencyCacheKey,
  setIdempotentResponse,
  stableBodyFingerprint
} from "./idempotency.js";

describe("idempotency", () => {
  it("stableBodyFingerprint ignores key order", () => {
    const a = stableBodyFingerprint({ z: 1, a: 2 });
    const b = stableBodyFingerprint({ a: 2, z: 1 });
    expect(a).toBe(b);
  });

  it("replays cached successful responses", () => {
    const key = idempotencyCacheKey({
      userId: "user-1",
      key: "idem-key",
      method: "POST",
      path: "/v1/workspaces/ws/accounts",
      bodyFingerprint: stableBodyFingerprint({ name: "Acme" })
    });

    expect(getIdempotentResponse(key)).toBeNull();
    setIdempotentResponse(key, 201, { data: { id: "acc" } });
    const hit = getIdempotentResponse(key);
    expect(hit?.statusCode).toBe(201);
    expect(hit?.payload).toEqual({ data: { id: "acc" } });
  });
});

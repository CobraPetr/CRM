import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildServer } from "../../app.js";

vi.mock("../../config/env.js", () => ({
  env: {
    NODE_ENV: "test",
    PORT: 4000,
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_ANON_KEY: "anon-test-key",
    SUPABASE_SERVICE_ROLE_KEY: "service-test-key",
    OPENAI_MODEL: "gpt-4.1-mini",
    ANTHROPIC_MODEL: "claude-3-7-sonnet-latest"
  },
  isOpenAIConfigured: (): boolean => false,
  isAnthropicConfigured: (): boolean => false
}));

const getUser = vi.fn();
const workspaceSelect = vi.fn();

vi.mock("../../integrations/supabase.js", () => ({
  supabaseAdmin: {
    auth: {
      getUser: (...args: unknown[]) => getUser(...args)
    }
  },
  createUserSupabase: () => ({
    from: (table: string) => {
      if (table !== "workspaces") {
        throw new Error(`unexpected table ${table}`);
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => workspaceSelect()
          })
        })
      };
    }
  }),
  checkSupabaseConnection: async () => true
}));

describe("v1 tenant boundary", () => {
  beforeEach(() => {
    getUser.mockReset();
    workspaceSelect.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when Authorization is missing", async () => {
    const app = await buildServer();
    const res = await app.inject({
      method: "GET",
      url: "/v1/workspaces/00000000-0000-4000-8000-000000000001/accounts"
    });
    expect(res.statusCode).toBe(401);
  });

  it("returns 403 when the user cannot see the workspace (RLS-empty result)", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "11111111-1111-4111-8111-111111111111" } },
      error: null
    });
    workspaceSelect.mockResolvedValue({ data: null, error: null });

    const app = await buildServer();
    const res = await app.inject({
      method: "GET",
      url: "/v1/workspaces/00000000-0000-4000-8000-000000000001/accounts",
      headers: { authorization: "Bearer fake.jwt.token" }
    });

    expect(res.statusCode).toBe(403);
    const body = res.json() as { error: { code: string } };
    expect(body.error.code).toBe("forbidden");
  });

  it("returns 400 for a non-UUID workspace id", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "11111111-1111-4111-8111-111111111111" } },
      error: null
    });

    const app = await buildServer();
    const res = await app.inject({
      method: "GET",
      url: "/v1/workspaces/not-a-uuid/accounts",
      headers: { authorization: "Bearer fake.jwt.token" }
    });

    expect(res.statusCode).toBe(400);
  });
});

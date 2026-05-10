# Integration Setup: Supabase, ChatGPT, Claude, External Tools

This project is wired to connect these services:

- Supabase (database, auth, realtime)
- OpenAI ChatGPT models
- Anthropic Claude models
- Redis queueing
- External automation tools (n8n, Slack webhook)

## 1) Create and fill environment variables

Copy:

```bash
cp .env.example .env
```

Then set real credentials:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- optional for early milestones: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`
- optional for API-only: `REDIS_URL` (required for `apps/worker`)
- optional: `N8N_WEBHOOK_URL`, `SLACK_WEBHOOK_URL`

## 2) Start external infrastructure

```bash
docker compose -f docker-compose.tools.yml up -d
```

This starts:

- Redis on `localhost:6379`
- n8n on `localhost:5678`

## 3) Install dependencies

```bash
pnpm install
```

## 4) Run API and worker

```bash
pnpm --filter @crm/api dev
pnpm --filter @crm/worker dev
```

## 5) Verify connections

API health:

- `GET /health`
- `GET /health/integrations`

Expected integration response shape (OpenAI/Anthropic may be omitted until configured):

```json
{
  "ok": true,
  "integrations": {
    "supabase": { "configured": true, "ok": true },
    "openai": { "configured": false, "ok": null },
    "anthropic": { "configured": false, "ok": null }
  }
}
```

## 6) Test external tool webhook

Use:

- `POST /events/test`

If `N8N_WEBHOOK_URL` is configured, the API sends a test event payload to n8n.

## Security notes

- Never expose `SUPABASE_SERVICE_ROLE_KEY` to frontend code.
- Restrict model/API keys by environment.
- Store production secrets in your deployment provider secret manager, not in git.

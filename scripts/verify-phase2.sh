#!/usr/bin/env bash
# Run from repo root after copying .env.example → .env with real Supabase values.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Prefer a temp directory we control (macOS / Cursor sometimes restrict default TMP paths).
export TMPDIR="${TMPDIR:-$ROOT/.pnpm-tmp}"
if ! mkdir -p "$TMPDIR" 2>/dev/null; then
  echo "warn: could not create $TMPDIR; using /tmp for TMPDIR" >&2
  export TMPDIR="/tmp"
fi
export npm_config_tmp="$TMPDIR"

on_fail() {
  echo "" >&2
  echo "verify-phase2 failed. Common fixes:" >&2
  echo "  • pnpm EPERM: clone or copy the repo to a normal folder (e.g. ~/code/CRM), not a read-only sync path." >&2
  echo "  • macOS: grant Terminal/iTerm “Full Disk Access” if installs fail under Library/Application Support." >&2
  echo "  • Still stuck: rm -rf node_modules apps/*/node_modules .pnpm-tmp && pnpm store prune && pnpm install" >&2
}
trap on_fail ERR

corepack prepare pnpm@10.6.5 --activate
pnpm install
pnpm --filter @crm/api typecheck
pnpm --filter @crm/api test
pnpm --filter @crm/api lint
pnpm --filter @crm/worker lint

trap - ERR
echo ""
echo "verify-phase2: all checks passed."
echo "Next: start API (pnpm --filter @crm/api dev), hit /health and /health/integrations,"
echo "      exercise /v1 with a real JWT (see docs/execution/PHASE2_REPORT.md)."

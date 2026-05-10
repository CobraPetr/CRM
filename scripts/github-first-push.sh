#!/usr/bin/env bash
# Run from repo root in Terminal (not Cursor agent): connect origin (SSH), safe stage, commit, push.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ORIGIN_SSH="git@github.com:CobraPetr/CRM.git"
COMMIT_MSG="${1:-chore: connect CRM workspace to GitHub and Phase 2 API kernel}"

if [[ -f .env ]]; then
  echo "ok: .env present locally (must stay gitignored)"
fi

git rev-parse --git-dir >/dev/null

current_branch="$(git branch --show-current)"
if [[ "$current_branch" != "main" ]]; then
  echo "warn: current branch is '$current_branch', expected main" >&2
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$ORIGIN_SSH"
else
  git remote add origin "$ORIGIN_SSH"
fi

echo "Remote:"
git remote -v

git add .

if git diff --cached --name-only | grep -E '^\.env$|\.pem$|id_rsa|\.key$'; then
  echo "refusing to commit: secrets or .env in staged files" >&2
  exit 1
fi

if git diff --cached --quiet; then
  echo "Nothing to commit; working tree clean after staging."
  git push -u origin main
  exit 0
fi

git commit -m "$COMMIT_MSG"
git push -u origin main

echo ""
echo "Done. git log -1 --oneline:"
git log -1 --oneline

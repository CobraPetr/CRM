#!/usr/bin/env bash
# Run this from your machine (Terminal.app / iTerm), not from a restricted agent sandbox.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -d .git ]]; then
  git init -b main
fi

git add -A
git status

if ! git diff --cached --quiet; then
  git commit -m "chore: initial CRM platform monorepo (docs, API, worker)"
else
  echo "Nothing to commit."
fi

if ! git remote get-url origin >/dev/null 2>&1; then
  echo ""
  echo "No 'origin' remote yet. Create a repo on GitHub, then run ONE of:"
  echo "  git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git"
  echo "  git remote add origin git@github.com:YOUR_USER/YOUR_REPO.git"
  echo ""
  echo "Or with GitHub CLI (if logged in):"
  echo "  gh repo create YOUR_REPO --public --source=. --remote=origin --push"
  exit 0
fi

git push -u origin main

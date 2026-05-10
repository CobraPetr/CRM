# Push this project to GitHub

Git operations cannot run inside some Cursor project folders (`.cursor/projects/...`) due to OS permissions. Run these commands **in your local terminal** from the project root.

## One-time setup

```bash
cd /Users/cobrapetr/.cursor/projects/empty-window
chmod +x scripts/init-and-push.sh
./scripts/init-and-push.sh
```

If the script stops because there is no `origin` remote:

### Option A — GitHub website

1. Create a new empty repository on GitHub (no README if you already have commits locally).
2. Then:

```bash
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git push -u origin main
```

### Option B — GitHub CLI

```bash
gh auth login
gh repo create YOUR_REPO_NAME --public --source=. --remote=origin --push
```

## What is excluded from git

See `.gitignore`: `node_modules`, `.env`, build outputs, and local Cursor folders (`mcps/`, `terminals/`, `agent-tools/`, etc.).

**Never commit** `.env` or live API keys. Use `.env.example` only.

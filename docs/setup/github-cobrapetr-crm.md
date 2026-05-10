# Push to GitHub: CobraPetr/CRM

Repository: [https://github.com/CobraPetr/CRM](https://github.com/CobraPetr/CRM)

Cursor may block `git init` inside `.cursor/projects/...`. Run these commands in **Terminal.app** (or iTerm), not inside a restricted agent shell.

## First push (new local copy)

```bash
cd /Users/cobrapetr/.cursor/projects/empty-window

git init -b main
git remote add origin https://github.com/CobraPetr/CRM.git

git add -A
git commit -m "chore: CRM platform monorepo (docs, API, worker, scripts)"

git push -u origin main
```

### If GitHub already has commits (README / license)

```bash
git pull origin main --rebase
git push -u origin main
```

### SSH remote (optional)

```bash
git remote set-url origin git@github.com:CobraPetr/CRM.git
git push -u origin main
```

## After that

- **Never push** `.env` (it is in `.gitignore`).
- Use **GitHub Secrets** or your server’s env file for production keys.

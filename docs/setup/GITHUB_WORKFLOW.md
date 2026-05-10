# GitHub workflow

## Project

- **Local path:** `/Users/cobrapetr/.cursor/projects/empty-window`
- **Owner / repo:** `CobraPetr` / `CRM`
- **Remote (preferred):** `git@github.com:CobraPetr/CRM.git`
- **Remote (HTTPS):** `https://github.com/CobraPetr/CRM.git`

## Why use Terminal for git in this folder

Cursor’s agent sandbox often **cannot write** to `.git/config` or create `.git/index.lock` under `.cursor/projects/...`. Run **commit, remote changes, and push** in **Terminal.app** (or iTerm) from the path above so locks and SSH work normally.

## One-time: connect to GitHub (SSH)

From the project root:

```bash
cd /Users/cobrapetr/.cursor/projects/empty-window

git branch --show-current   # expect: main
git remote -v
```

**Prefer SSH:**

```bash
git remote remove origin 2>/dev/null || true
git remote add origin git@github.com:CobraPetr/CRM.git
# or, if origin already exists:
git remote set-url origin git@github.com:CobraPetr/CRM.git

git remote -v
```

**GitHub CLI (optional, for API operations):**

```bash
gh auth status
# If the token is invalid:
gh auth login -h github.com
# Choose: GitHub.com → SSH → Login with a web browser → authenticate as CobraPetr
```

**SSH to GitHub:**

```bash
ssh -T git@github.com
# Expected: Hi CobraPetr! You've successfully authenticated...
```

If SSH is not set up:

```bash
ssh-keygen -t ed25519 -C "CobraPetr GitHub key" -f ~/.ssh/id_ed25519 -N ""
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
pbcopy < ~/.ssh/id_ed25519.pub
```

Add the copied key at [GitHub SSH keys](https://github.com/settings/keys), then test again with `ssh -T git@github.com`.

## When you say “commit and push” (standard sequence)

1. `cd /Users/cobrapetr/.cursor/projects/empty-window`
2. `git status`
3. Review changes; **never** stage `.env` or secrets (see `.gitignore`).
4. Optionally run checks: `pnpm --filter @crm/api typecheck && pnpm --filter @crm/api test` (and `pnpm run verify:phase2` when dependencies install cleanly).
5. `git add .` (or stage specific paths)
6. **Verify staging:** `git diff --cached --name-only` — must **not** list `.env` or key files.
7. `git commit -m "<clear conventional message>"`
8. `git push -u origin main` (subsequent pushes: `git push`)

### If push is rejected (remote has commits you lack)

**Do not force push.** Prefer:

```bash
git fetch origin
git pull --rebase origin main
# resolve any conflicts, then:
git push -u origin main
```

## Forbidden

- **No** `git push --force` to shared branches
- **No** deleting remote branches unless explicitly agreed
- **No** history rewrite (`rebase` of shared main, etc.) without maintainer approval
- **No** committing `.env`, tokens, or `SUPABASE_SERVICE_ROLE_KEY`
- **No** destructive commands without confirming with the repo owner

## After push (sanity)

```bash
git status
git log --oneline -5
git remote -v
```

Expect: branch `main`, clean working tree, `origin` → `git@github.com:CobraPetr/CRM.git`, push succeeded.

## Related docs

- `docs/setup/push-to-github.md` — environment notes
- `docs/setup/github-cobrapetr-crm.md` — first-push variants

## Scripted first push (optional)

From the repo root in Terminal:

```bash
bash scripts/github-first-push.sh
```

Review what the script will do; it refuses to run if `.env` appears in the staged file list.

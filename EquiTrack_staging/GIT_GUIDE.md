# Git & GitHub Guide: EquiTrack

How to pull, branch, commit, push and merge in this project without losing work or leaking data.

**Repo:** `https://github.com/Equicom-Services/EquiTrack2` (remote name: `origin`)
**Local folder:** `/var/www/html/EquiTrack`
**Main branch:** `main`. Staging runs straight from this folder, so whichever branch is checked out here is what staging serves after a rebuild.
**Work branches so far:** `pre-leave-sprint` (merged into `main` through PR #1)

> This file is git-ignored (`*_GUIDE.*`), so it stays on this machine. Share it directly with the team.

---

## 0. Before anything: the three rules

1. **Never commit secrets or applicant data.** That means `.env*` (except `.env.example`), API keys, CVs, `backend/storage/`, `uploads/`, CSV/Excel imports and SQL dumps. Run `git status` before every commit and read the list.
2. **Never `git push --force` to `main`.** It deletes whatever is on GitHub that you don't have.
3. **Pull before you push.** If someone merged a PR or edited a file on GitHub, your push will be rejected until you pull.

---

## 1. Check where you are

Run these any time you're unsure:

```bash
cd /var/www/html/EquiTrack
```
```bash
git status -sb
```
```bash
git branch -vv
```
```bash
git log --oneline -5
```

What `git status -sb` tells you:

| First line | Meaning |
|---|---|
| `## main...origin/main` | Same as GitHub, nothing to do |
| `[ahead 2]` | You have 2 commits that aren't on GitHub yet, so push |
| `[behind 3]` | GitHub has 3 commits you don't have, so pull |
| `[ahead 2, behind 3]` | Both. Pull with rebase first, then push |

Lines below it: `M` = modified, `??` = new and untracked, `A` = staged.

---

## 2. Get the latest code (pull)

```bash
git fetch origin
```
See what's new on GitHub before taking it:
```bash
git log --oneline main..origin/main
```
Take it, keeping your own commits on top:
```bash
git pull --rebase origin main
```

- **"Successfully rebased"**: done.
- **"Already up to date"**: nothing new.
- **CONFLICT**: see [section 7](#7-fixing-conflicts).
- **"cannot pull with rebase: You have unstaged changes"**: commit your work first (section 4), then pull again.

After pulling, rebuild or restart only what changed:

| What changed | Do this |
|---|---|
| `backend/` code | `sudo -u webadmin pm2 restart equitrack-api` |
| `backend/src/migrations/` | Run the migration (see README), then restart the API |
| `backend/package.json` | `cd backend && npm install`, then restart the API |
| `frontend/` code | `unset VITE_API_URL`, `cd frontend && npm run build:staging`, `sudo -u webadmin pm2 restart equitrack-web`, hard refresh |
| `frontend/package.json` | `cd frontend && npm install`, then the frontend steps above |

---

## 3. Work on a branch (checkout)

Do new work on its own branch, not directly on `main`. Then it goes in through a Pull Request.

Start from an up-to-date `main`:
```bash
git checkout main
```
```bash
git pull --rebase origin main
```
Create the branch and switch to it:
```bash
git checkout -b feature/kanban-card-actions
```

Branch names: `feature/…` for new things, `fix/…` for bugs, `chore/…` for setup and cleanup. Short, lowercase, with dashes. For example `feature/interview-verdicts` (Task 20) or `fix/modal-overlay`.

Switch between existing branches:
```bash
git checkout main
```
```bash
git checkout pre-leave-sprint
```

Get a branch someone else pushed:
```bash
git fetch origin
```
```bash
git checkout -b their-branch origin/their-branch
```

> **Uncommitted changes travel with you when you switch branches.** Commit them first. If git refuses to switch ("would be overwritten"), that's why.

---

## 4. Save your work (commit)

1. Look at what changed:
   ```bash
   git status
   ```
   ```bash
   git diff
   ```
2. Stage the files. Naming them is safer than `git add .`:
   ```bash
   git add frontend/src/pages/KanbanPage.tsx frontend/src/components/WithdrawModal.tsx
   ```
   If you do use `git add .`, run `git status` right after and make sure nothing from rule 1 is in the list.
3. Commit with a clear message:
   ```bash
   git commit -m "feat: add View and Withdraw buttons on Kanban cards (Task 18)"
   ```

Message prefixes: `feat:` new feature · `fix:` bug fix · `chore:` setup, config, cleanup · `docs:` README · `refactor:` same behaviour, cleaner code. Mention the task ID when there is one.

---

## 5. Send it to GitHub (push)

First push of a new branch (`-u` links it to GitHub):
```bash
git push -u origin feature/kanban-card-actions
```
After that:
```bash
git push
```

**"rejected … (fetch first)"** means GitHub has commits you don't. Do this, then push again:
```bash
git pull --rebase origin feature/kanban-card-actions
```
For `main`, use `git pull --rebase origin main`. This happened on Dec 10: PR #1 had been merged on GitHub, so the local `main` was behind.

The first push may ask for your GitHub username and password. The password is a **Personal Access Token**, not your GitHub password. Create one at GitHub → Settings → Developer settings → Personal access tokens, with `repo` access.

---

## 6. Merge into `main` (Pull Request)

Use a PR so changes are reviewable and `main` stays clean.

1. Push your branch (section 5).
2. On GitHub, open `Equicom-Services/EquiTrack2`. Click **Compare & pull request**, or go to **Pull requests → New**, with base `main` and compare set to your branch.
3. Title it like a commit message. In the description, list what changed, the task IDs, and how to test.
4. Review **Files changed**. Look for `.env`, CVs and debug code.
5. Click **Merge pull request**.
6. Back on the server, update `main` and deploy:
   ```bash
   git checkout main
   ```
   ```bash
   git pull --rebase origin main
   ```
   Then rebuild or restart (table in section 2).
7. Delete the finished branch:
   ```bash
   git branch -d feature/kanban-card-actions
   ```
   ```bash
   git push origin --delete feature/kanban-card-actions
   ```

**Merging locally (without a PR)**, only when you're sure:
```bash
git checkout main
```
```bash
git pull --rebase origin main
```
```bash
git merge feature/kanban-card-actions
```
```bash
git push origin main
```

**Bringing `main`'s new changes into your branch** while you're still working on it:
```bash
git checkout feature/kanban-card-actions
```
```bash
git fetch origin
```
```bash
git rebase origin/main
```
If the branch was already pushed, the next push needs `git push --force-with-lease`. That's fine on **your own** branch only, never on `main`. Use `git merge origin/main` instead if you'd rather not rewrite it.

---

## 7. Fixing conflicts

A conflict happens when you and someone else changed the same lines.

1. See which files:
   ```bash
   git status
   ```
   They show as `both modified`.
2. Open each file and find the markers:
   ```
   <<<<<<< HEAD
   (one version)
   =======
   (the other version)
   >>>>>>> your commit
   ```
   Keep what should stay. Often that's both versions, combined. Delete the three marker lines.
3. Mark it fixed:
   ```bash
   git add path/to/file
   ```
4. Continue:
   - During a rebase: `git rebase --continue`
   - During a merge: `git commit`
5. To give up and return to where you started:
   ```bash
   git rebase --abort
   ```
   During a merge, use `git merge --abort`.

Check the result still builds before pushing (`cd frontend && npx tsc -b`).

> **Line endings:** many files here use Windows line endings (CRLF), and `core.autocrlf=input` is set. The warning `CRLF will be replaced by LF` is normal. Don't reformat whole files just to change line endings: it turns every line into a conflict for everyone else.

---

## 8. Undo mistakes

| Situation | Command |
|---|---|
| Throw away changes to a file (not committed) | `git restore path/to/file` |
| Unstage a file (keep the changes) | `git restore --staged path/to/file` |
| Fix the last commit's message, or add a forgotten file (**not pushed yet**) | `git add file` then `git commit --amend` |
| Undo the last commit, keep the changes (**not pushed yet**) | `git reset --soft HEAD~1` |
| Undo a commit that's **already pushed** | `git revert <commit-id>`, then `git push` |
| A file is committed but should be ignored | Add it to `.gitignore`, then `git rm --cached path/to/file` and commit |
| Committed a folder of CVs (**not pushed yet**) | `git reset --soft HEAD~1`, then `git rm -r --cached backend/storage`, then commit again |

> ⚠️ If a **secret** (API key, password) was ever pushed, removing it in a new commit isn't enough. It's still in the history. **Rotate the key** (get a new one) and tell the team.

> ⚠️ If **applicant data** (a CV) was pushed, tell the team lead. It's personal information under the Data Privacy Act. Cleaning it from history needs a force push to `main`, so agree on it first.

---

## 9. Daily routine (copy this)

**Start of day**
```bash
cd /var/www/html/EquiTrack
```
```bash
git checkout main
```
```bash
git pull --rebase origin main
```
```bash
git checkout -b feature/what-im-doing-today
```

**During the day**: commit small and often:
```bash
git status
```
```bash
git add <files>
```
```bash
git commit -m "feat: …"
```

**End of day**
```bash
git status
```
```bash
git push -u origin feature/what-im-doing-today
```
Then open a PR on GitHub, or leave it as a draft if it's not finished.

---

## 10. Quick reference

| I want to… | Command |
|---|---|
| See where I am | `git status -sb` |
| See recent commits | `git log --oneline -10` |
| Get the latest `main` | `git pull --rebase origin main` |
| Make a new branch | `git checkout -b feature/name` |
| Switch branch | `git checkout name` |
| List branches | `git branch -a` |
| Stage files | `git add file1 file2` |
| Commit | `git commit -m "type: message"` |
| Push a new branch | `git push -u origin feature/name` |
| Push again | `git push` |
| See what's on GitHub but not here | `git fetch origin` then `git log --oneline main..origin/main` |
| See what's here but not on GitHub | `git log --oneline origin/main..main` |
| Abort a stuck rebase | `git rebase --abort` |
| Is this file ignored? | `git check-ignore -v path/to/file` |

# 04 · Git Fundamentals

> **You already use Git daily** — this note isn't teaching you `git commit`. It's about the **data model**,
> because almost everyone learns Git as a list of memorised incantations and stays permanently anxious about
> it. **Learn the model and the commands become obvious** — including the ones you currently avoid.
>
> That's the whole pitch: **stop memorising commands, understand the graph.**

---

## 1. The data model (this is the note)

⭐ **Git is not a diff tool. It's a content-addressed store plus a DAG.**

**Everything is one of four objects, each named by the SHA-1 hash of its contents:**

| Object | What it is |
|---|---|
| **blob** | file *contents* (no name, no path — just bytes) |
| **tree** | a directory: a list of names → blobs/trees |
| **commit** | a **snapshot** (one tree) + parent(s) + author + message |
| **tag** | a named pointer to a commit |

⭐ **Two consequences that fix most confusion:**

**1. A commit is a *snapshot*, not a diff.** Git stores the whole tree each time (deduplicated by hash —
unchanged files are literally the same blob, reused). **The diffs you see are computed on demand by
comparing two snapshots.** Most people believe the opposite, and it makes rebase/cherry-pick feel like
magic instead of mechanics.

**2. Commits are immutable.** A commit's hash is derived from its contents *including its parent's hash*. So
you can never "change" a commit — you can only **create a new one**. ⭐ **This is why `rebase` and `amend`
produce new hashes**, and why force-pushing a shared branch is antisocial: you didn't edit history, you
**replaced** it, and everyone else still points at the old objects.

**The commit graph:**
```
   A ──► B ──► C ──► D  (main)
               │
               └──► E ──► F  (feature)
```
Each commit points at its **parent** (backwards!). A **branch is just a movable pointer to one commit** —
a 41-byte file in `.git/refs/heads/`. **That's it.** Creating a branch is free because it's writing one
line.

**Refs — also just pointers:**
- **`HEAD`** — where you are now (usually points at a branch, which points at a commit).
- ⭐ **"Detached HEAD"** — HEAD points straight at a *commit* instead of a branch. Not an error, not scary:
  you're just standing somewhere with no branch name. Commit here and nothing points at your work — which is
  why it warns you (and why `reflog` saves you — topic 05).

---

## 2. The three areas

⭐ **The thing that makes `add` make sense:**

```
   working directory  ──git add──►  staging area (index)  ──git commit──►  repository
   (your actual files)              (the NEXT commit,                       (the DAG)
                                     being composed)
```

**The staging area is a draft of your next commit**, not bureaucracy. It exists so you can commit *part* of
your work — `git add -p` (patch mode) lets you stage **individual hunks**, so a session that fixed a bug
*and* renamed a variable becomes two clean commits.

⭐ **`git add -p` is the single most underused command in Git** and the one that most improves your commit
quality.

**Undoing, by area** — this table resolves the confusion:

| I want to... | Command |
|---|---|
| discard working-dir changes to a file | `git restore file` (old: `checkout -- file`) |
| unstage (keep the changes) | `git restore --staged file` (old: `reset HEAD file`) |
| fix the last commit's message/content | `git commit --amend` |
| undo the last commit, **keep changes staged** | `git reset --soft HEAD~1` |
| undo the last commit, **keep changes in working dir** | `git reset HEAD~1` (mixed, the default) |
| ⚠️ undo the last commit, **destroy the changes** | `git reset --hard HEAD~1` |
| undo a **pushed** commit safely | ⭐ `git revert <sha>` — makes a *new* commit that inverts it |

⭐ **`reset` vs `revert`:** `reset` **moves the branch pointer backwards** (rewrites history — fine locally,
antisocial if pushed). `revert` **adds a new commit** that undoes the change (history preserved — the only
safe option on a shared branch).

⚠️ **`--hard` is the only genuinely destructive one** — it throws away uncommitted work, and *that* is the
one thing Git can't get back (reflog only tracks commits).

---

## 3. Branching & merging

**Merge** — creates a **merge commit** with two parents. History shows what really happened, warts and all.
**Rebase** — ⭐ **replays your commits on top of another branch** — creating **new commits with new hashes**
(§1: you can't move a commit, only copy it). History becomes linear and readable.

**The trade-off, honestly:**
- **Merge:** truthful, preserves context, but a busy repo's graph becomes spaghetti.
- **Rebase:** clean linear history, easy `git log`, easier `bisect` (topic 05) — but it **rewrites history**.

⭐ **The golden rule: never rebase anything you've pushed and others have pulled.** Rebase your *local*
feature branch onto `main` before opening a PR — that's the good use, and it's genuinely worth doing.
Rebasing shared `main` is how you ruin an afternoon for the whole team.

**The common workflow:**
```bash
git switch -c feature/thing        # branch (modern verb; `checkout -b` still works)
# ...work, commit, commit...
git fetch origin                   # ⭐ update refs WITHOUT touching your files
git rebase origin/main             # replay your work on top of current main → linear, clean PR
git push -u origin feature/thing
# ...PR, review, merge...
```
⭐ **`fetch` vs `pull`:** `fetch` downloads and updates remote refs, **changing nothing in your working
directory** — always safe. **`pull` = `fetch` + `merge` (or `rebase`)** — it changes your files.
**Prefer `fetch`, look at what arrived, then decide.**

⚠️ **`git push --force`** overwrites the remote. **Use `--force-with-lease` instead** — it refuses if
someone else pushed since you last fetched. **It's the seatbelt version, and there's no reason not to use
it.**

**Conflicts** — Git stops and marks the file. It's not an error; it's Git declining to guess. Fix the
markers, `git add`, continue. `git mergetool` if you like. **Conflicts are rarer with small, frequent
commits** — which is itself an argument for `add -p`.

---

## 4. Practical hygiene

**Commit messages** — the real rule: ⭐ **explain *why*, not *what*.** The diff already shows what changed;
it cannot show why. `"fix bug"` is worthless. `"fix race in session refresh: two tabs could both refresh and
one would clobber the other's token"` is worth its bytes in six months.
- Imperative mood ("add x", not "added x") — it matches Git's own generated messages.
- **Conventional Commits** (`feat:`, `fix:`, `docs:`) — cheap convention, real payoff (changelogs, scanning).

**`.gitignore`** — ⚠️ **only affects *untracked* files.** Adding an already-committed file to `.gitignore`
does nothing. You need `git rm --cached file`.

⚠️ ⭐ **Committing a secret is a real incident.** Removing it in a later commit **does not remove it** —
it's still in history, still fetchable, forever. **Rotate the credential immediately** (that's the actual
fix), then scrub with `git filter-repo`/BFG if you must. **Assume anything ever pushed is public.**

**Useful daily:**
```bash
git log --oneline --graph --all    # ⭐ SEE the DAG. Alias this.
git status -sb                     # short status
git diff --staged                  # review what you're about to commit
git stash / git stash pop          # park work quickly
git blame file                     # who wrote this line, and in which commit
git switch -                       # previous branch (like `cd -`)
```

---

## 5. Code

```bash
# ⭐ The alias that teaches you the model — put it in ~/.gitconfig
git config --global alias.lg "log --oneline --graph --decorate --all"
git lg          # SEE the graph. Branches are pointers. It'll click.

# ⭐ Stage selectively — turn one messy session into clean commits
git add -p                # y/n per hunk; `s` to split further
git commit -m "fix: guard against nil session on refresh"
git add -p                # the unrelated rename
git commit -m "refactor: rename ctx -> requestCtx for clarity"

# The undo table, in practice
git restore file                  # discard working changes
git restore --staged file         # unstage, keep changes
git commit --amend                # fix the last commit (⚠️ new hash!)
git reset --soft HEAD~1           # undo commit, keep it staged
git revert abc123                 # ⭐ the ONLY safe undo for pushed commits

# Clean PR workflow
git fetch origin                  # safe: refs only, files untouched
git rebase origin/main            # linear history
git push --force-with-lease       # ⭐ the seatbelt. Never plain --force.
```

---

## 6. Key Takeaways

- ⭐ **Git is a content-addressed store + a DAG.** Four objects: **blob** (contents), **tree** (directory),
  **commit** (**a snapshot**, not a diff), **tag**.
- ⭐ **Two consequences that fix everything:** commits are **snapshots** (diffs are computed on demand), and
  commits are **immutable** — you can't edit one, only create a new one. **That's why rebase/amend change
  hashes**, and why force-pushing shared branches is antisocial.
- ⭐ **A branch is a movable pointer to a commit** — a 41-byte file. That's why branching is free.
  **Detached HEAD** just means HEAD points at a commit instead of a branch — not an error.
- **The staging area is a draft of your next commit.** ⭐ **`git add -p` is the most underused command in
  Git** and the biggest upgrade to your commit quality.
- ⭐ **`reset` moves the pointer (rewrites history); `revert` adds an inverse commit (safe when pushed).**
  ⚠️ **`--hard` is the one truly destructive command** — reflog can't recover uncommitted work.
- **Merge = truthful but messy; rebase = clean but rewrites.** ⭐ **Never rebase what you've pushed and others
  pulled.** Rebase your local feature branch before a PR — that's the good use.
- ⭐ **`fetch` is always safe** (refs only); `pull` = fetch + merge and touches your files. **Use
  `--force-with-lease`, never plain `--force`.**
- **Messages explain *why*, not *what*.** ⚠️ `.gitignore` doesn't affect tracked files. ⚠️ ⭐ **A committed
  secret is compromised forever — rotate it, don't just delete it.**

---

## 7. Check Your Understanding

1. ⭐ **Is a commit a diff or a snapshot?** What does the answer explain about rebase?
2. Why can't you change a commit? What actually happens when you `--amend`?
3. What *is* a branch, physically? Why is branching free?
4. What does "detached HEAD" mean, and why isn't it an error?
5. What's the staging area *for*? What does `git add -p` let you do that you probably aren't doing?
6. ⭐ **`reset` vs `revert`** — which rewrites history? Which is safe on a pushed branch, and why?
7. Which single Git command can destroy work that reflog can't recover?
8. Merge vs rebase — state both trade-offs. What's the golden rule?
9. ⭐ **`fetch` vs `pull`** — which is always safe, and why?
10. Why `--force-with-lease` over `--force`?
11. You committed an API key and pushed. You delete it in the next commit. Are you safe? What's the actual
    fix?
12. Why doesn't adding a file to `.gitignore` stop it being tracked?

**Do this now:**
- Add the `git lg` alias and run it on tessera. ⭐ **Look at the actual DAG.** Branches-as-pointers stops
  being abstract the moment you see it.
- ⭐ **Use `git add -p` on your next messy working directory.** Split it into two honest commits. It'll feel
  slow once and correct forever.
- Play **[Learn Git Branching](https://learngitbranching.js.org/)** for 20 minutes — it's the fastest way to
  make rebase intuitive.

---

### What's next
→ **05 · Git Internals & Recovery** — the plumbing, and the commands that get your work back when you've
"lost" it. (You haven't.)

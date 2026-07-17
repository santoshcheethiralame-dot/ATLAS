# 05 · Git Internals & Recovery

> **Read top to bottom — this is the note where Git stops being scary.** Topic 04 gave you the model; this
> opens the box to prove it, then hands you the recovery tools.
>
> ⭐ **The thesis: almost nothing in Git is ever lost, and the panic people feel is entirely a knowledge
> gap.** By the end you should be genuinely hard to frighten with a repository.

---

## 1. Opening the box

Topic 04 claimed Git is a content-addressed store. Let's verify it, because seeing it once is worth more
than reading it five times.

```bash
$ git init demo && cd demo
$ echo "hello" > a.txt && git add a.txt && git commit -m "first"

$ git cat-file -t HEAD          # what type is HEAD?
commit
$ git cat-file -p HEAD          # print it
tree 4b825dc642cb6eb9a060e54bf8d69288fbee4904
author Santosh <...> 1721160000 +0530
committer Santosh <...> 1721160000 +0530

first
```
⭐ **Look at what a commit *is*: a tiny text file** naming one tree, its parents, an author, and a message.
That's the whole object. Follow the tree:

```bash
$ git cat-file -p HEAD^{tree}
100644 blob ce013625030ba8dba906f756967f9e9ca394464a    a.txt

$ git cat-file -p ce01362
hello
```
**Three objects: commit → tree → blob.** The blob holds `hello` and **has no name** — the *tree* supplies
the name. That's why Git tracks renames so cheaply: the blob doesn't move, only the tree entry changes.

**Where they live:** `.git/objects/ce/013625...` — the first two hex chars are the directory. **The hash is
the address.** Identical content anywhere in history = **the same object, stored once.**

**`.git/` in one glance:**
```
   .git/
     objects/        every blob, tree, commit, tag (+ packfiles once compressed)
     refs/heads/     branches — each a file containing ONE 40-char hash
     refs/tags/      tags
     HEAD            a file containing "ref: refs/heads/main"
     index           the staging area (a binary file)
     logs/           ⭐ the reflog — your safety net (§2)
```
```bash
$ cat .git/refs/heads/main
a3f9c1e8b2d4...          # ⭐ a branch really is one line. Nothing more.
$ cat .git/HEAD
ref: refs/heads/main     # HEAD points at a branch, which points at a commit
```

⭐ **Plumbing vs porcelain:** the friendly commands (`add`, `commit`) are *porcelain*; the low-level ones
(`cat-file`, `hash-object`, `rev-parse`) are *plumbing*. You'll rarely use plumbing — but knowing it's there,
and that porcelain is a thin shell over an honest data structure, is what kills the fear.

---

## 2. `reflog` — the thing that saves you ⭐

**The most important command in this note.**

**What it is:** every time `HEAD` moves — commit, checkout, reset, rebase, merge — **Git logs where it was.**
That log is `git reflog`, and it lives locally in `.git/logs/`.

```bash
$ git reflog
a3f9c1e HEAD@{0}: reset: moving to HEAD~3     ← the disaster
7b2e4d1 HEAD@{1}: commit: add the parser      ← the work I "lost"
9c8a1f2 HEAD@{2}: commit: wire up the CLI
```
⭐ **The insight: `git reset --hard HEAD~3` didn't delete those commits. It moved a pointer.** The commits
are still sitting in `.git/objects`, perfectly intact — they're just **unreachable** because no ref points
at them. Reflog remembers where they were.

**Recovery is one line:**
```bash
git reset --hard 7b2e4d1        # go back to before the disaster
# or, more safely:
git branch recovered 7b2e4d1    # ⭐ just point a NEW branch at the lost work
```

**This recovers:** a bad `reset --hard`, a botched rebase, a deleted branch, an amended commit you wanted
back, commits made on a detached HEAD.

⚠️ **The one thing it does NOT recover: uncommitted work.** Reflog only tracks *commits*. If you
`git reset --hard` with unstaged changes, those changes were never an object and **are genuinely gone.**
⭐ **This is the entire argument for committing early and often** — a commit makes it recoverable forever;
uncommitted work is the only thing Git can't save.

*(Unreachable objects are eventually removed by `git gc` — by default after ~90 days. So you have months,
not minutes. Don't panic.)*

**Also useful:** `git fsck --lost-found` finds dangling commits even without reflog entries.

---

## 3. `bisect` — binary search over history ⭐

**The situation:** it worked in some release, it's broken now, 400 commits in between, and you have no idea
which one did it.

**The manual approach:** check out commits, test, guess. Hours.
**Bisect:** ⭐ **binary search.** 400 commits → **~9 tests.**

```bash
git bisect start
git bisect bad                  # current commit is broken
git bisect good v1.2.0          # this release was fine
# Git checks out the midpoint. You test. Then:
git bisect good     # or: git bisect bad
# ...repeat ~9 times...
# → "abc123 is the first bad commit"
git bisect reset                # back to where you were
```

⭐ **The automated version is the real magic:**
```bash
git bisect start HEAD v1.2.0
git bisect run ./test.sh        # exit 0 = good, non-zero = bad
# Git finds the exact commit ON ITS OWN. Go make tea.
```

**Why it feels like a superpower the first time:** it converts "I have no idea" into a mechanical procedure
with a guaranteed answer in `log₂(n)` steps. **And it's an argument for small commits** — bisect lands you
on a 20-line commit (obvious) or a 2,000-line one (useless). *Your commit hygiene determines how much bisect
can help you.*

---

## 4. The rest of the recovery toolkit

**`git stash`** — park work without committing:
```bash
git stash                  # ⚠️ tracked files only by default
git stash -u               # ⭐ -u includes untracked — the flag people forget and then lose files
git stash list
git stash pop              # apply + remove
git stash apply            # apply, keep it in the list
git stash show -p stash@{0}
```
⚠️ **Stashes are easy to forget and easy to lose.** ⭐ **A throwaway branch is usually better than a stash** —
it's visible, named, and shows up in `git branch`.

**`git cherry-pick <sha>`** — copy one commit onto your branch. **Note it's a *copy*** (new hash — topic 04's
immutability again). Good for hotfixes; overusing it means you've got a branching problem.

**`git rebase -i`** — the history editor: `reword`, `squash`, `fixup`, `drop`, reorder. ⭐ **Squashing "wip",
"fix typo", "actually fix it" into one clean commit before opening a PR is the polite thing to do** — and
reviewers notice.
> *(Note: interactive rebase isn't available in this environment, but you'll use it constantly in your own
> terminal.)*

**`git worktree`** — ⭐ genuinely underused: check out **two branches into two directories** from **one**
repo. Review a PR without stashing your work-in-progress. No re-clone, shared object store.

**`git blame file`** — who last touched each line, and in which commit. `git log -S "someString"` (the
"pickaxe") finds **the commit that added or removed a string** — brilliant for "where did this function go?"

---

## 5. The panic table ⭐

Bookmark this section. (And [ohshitgit.com](https://ohshitgit.com/).)

| "Oh no, I..." | Fix |
|---|---|
| ...committed to the wrong branch | `git reset --soft HEAD~1`, switch, re-commit |
| ...`reset --hard`'d away commits | ⭐ `git reflog` → `git branch recovered <sha>` |
| ...deleted a branch | `git reflog` → `git branch <name> <sha>` |
| ...need to undo a **pushed** commit | ⭐ `git revert <sha>` (never reset a shared branch) |
| ...want to fix the last commit message | `git commit --amend` |
| ...botched a rebase mid-flight | `git rebase --abort` |
| ...want to un-add a file | `git restore --staged file` |
| ...committed a **secret** | ⚠️ **rotate the credential first.** Then `git filter-repo`. Assume it's public. |
| ...`reset --hard`'d **uncommitted** work | ⚠️ **Gone.** The one unrecoverable case. Commit more often. |

⭐ **The mindset: before doing anything drastic, `git branch backup-$(date +%s)`.** It costs 41 bytes and
removes all the fear.

---

## 6. Key Takeaways

- ⭐ **Open the box once** (`git cat-file -p HEAD`): a commit is a tiny text file naming a tree, parents, and
  a message. Blobs hold contents and **have no name** — trees supply names. **The hash is the address;
  identical content is stored once.** A branch is genuinely **one line in a file**.
- ⭐ **`reflog` is the safety net: `reset --hard` moves a pointer, it doesn't delete commits.** They sit
  unreachable in `.git/objects` for ~90 days. Recovery = `git reflog` → `git branch recovered <sha>`.
- ⚠️ ⭐ **The one unrecoverable thing is uncommitted work** — reflog only tracks commits. **That's the whole
  argument for committing early and often.**
- ⭐ **`bisect` = binary search over history**: 400 commits → ~9 tests, or **zero** with `git bisect run
  ./test.sh`. **Your commit size determines how useful it is.**
- **Toolkit:** `stash` (⭐ **`-u` for untracked** — the forgotten flag; a branch is usually better),
  `cherry-pick` (a *copy*), `rebase -i` (⭐ squash your wips before a PR), ⭐ **`worktree`** (two branches, two
  dirs, one repo), `log -S` (the pickaxe).
- ⭐ **Before anything drastic: `git branch backup-$(date +%s)`.** 41 bytes, zero fear.

---

## 7. Check Your Understanding

1. What are the three objects involved in one file's first commit, and what does each hold?
2. Why does a blob have no filename? What supplies it, and why does that make renames cheap?
3. What's physically inside `.git/refs/heads/main`?
4. ⭐ **When you `git reset --hard HEAD~3`, what actually happens to those commits?** Where are they?
5. How do you get them back? Give both the reset and the safer branch version.
6. ⭐ **What is the one thing reflog cannot recover?** What habit does that argue for?
7. Roughly how long do you have before `gc` removes unreachable objects?
8. Explain bisect. How many tests for 1,000 commits? What does `bisect run` add?
9. Why does commit size determine how much bisect helps you?
10. What does `git stash -u` do that `git stash` doesn't? Why might a branch be better?
11. What does `git worktree` let you avoid?
12. You pushed a secret and deleted it in the next commit. What's the *actual* first step?

**Do this now (10 minutes, high payoff):**
- ⭐ **Run the `cat-file` walk** on tessera: `git cat-file -p HEAD`, then follow the tree, then a blob.
  **Seeing that a commit is a 6-line text file is the moment Git stops being magic.**
- ⭐ **Deliberately break a scratch repo:** commit twice, `git reset --hard HEAD~2`, panic for one second,
  then `git reflog` and recover it. **Do this once and you will never fear Git again.**
- `cat .git/refs/heads/main`. One line. That's a branch.

---

### What's next
→ **06 · Networking Layers** — how bytes actually get from one machine to another, and the model that makes
"it's a networking problem" a solvable sentence.

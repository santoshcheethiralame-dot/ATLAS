# 02 · The Shell & Text Processing

> **Read as reference.** This is where Linux stops being a filesystem and becomes a power tool. The core
> idea (§1) is genuinely beautiful and takes two minutes to grasp; the rest is vocabulary you look up
> forever and that's fine.
>
> ⭐ **Bookmark [explainshell.com](https://explainshell.com/) right now.** Paste any command you don't
> understand and it annotates every flag. It turns "scary incantation" into "oh, that's all it does."

---

## 1. The big idea: composition through pipes

Unix philosophy: **small programs that each do one thing well, and a way to connect them.** That connector
is the **pipe** (`|`) — it takes one program's output and makes it the next program's input.

```
   cat access.log | grep 500 | awk '{print $1}' | sort | uniq -c | sort -rn | head
   └─ read ──────┘ └─ errors ┘ └─ get the IP ──┘ └── count each ──┘ └─ top ones ┘
```
⭐ **In one line you just built an ad-hoc analytics pipeline** — "which IPs are causing the most 500s?" — out
of five tiny programs that know nothing about each other. **No script, no imports, no data frame.**

**Why it works:** topic 01's "everything is a file." Every program reads a stream of text and writes a
stream of text, so any program's output fits any program's input. **Text is the universal interface.** It's
inefficient and it's why this still works fifty years later.

**The three streams every program has:**
- **stdin** (0) — input
- **stdout** (1) — normal output
- **stderr** (2) — errors *(separate on purpose, so errors don't pollute your pipe)*

**Redirection:**
```bash
cmd > file        # stdout → file (OVERWRITES)
cmd >> file       # stdout → file (appends)
cmd 2> errors.log # stderr → file
cmd &> all.log    # both
cmd < input.txt   # file → stdin
cmd 2>/dev/null   # ⭐ throw errors away — very common with `find`
cmd1 | cmd2       # stdout of cmd1 → stdin of cmd2
```
⚠️ **`>` overwrites instantly and silently.** `sort file > file` **truncates the file to nothing** before
sort reads it. Classic self-own.

---

## 2. The text triad

**`grep` — find lines.** The one you'll use hourly.
```bash
grep -i error app.log          # case-insensitive
grep -r "TODO" src/            # ⭐ recursive through a directory
grep -v debug app.log          # INVERT — lines that DON'T match
grep -c error app.log          # count
grep -n error app.log          # with line numbers
grep -A3 -B3 error app.log     # ⭐ 3 lines of context After/Before — usually what you want
grep -E "error|fatal" app.log  # regex alternation
```
⭐ **`-A`/`-B` is the pro move** — an error line alone is rarely enough; you want what happened around it.

**`sed` — edit streams.** Mostly used for one thing:
```bash
sed 's/foo/bar/g' file         # substitute foo→bar, globally
sed -i 's/foo/bar/g' file      # ⚠️ -i edits the file IN PLACE. No undo.
sed -n '10,20p' file           # print lines 10-20
sed '/^#/d' file               # delete comment lines
```

**`awk` — a whole language, used for columns.**
```bash
awk '{print $1}' file                  # ⭐ first whitespace-separated column
awk -F',' '{print $2}' data.csv        # comma-separated → 2nd column
awk '$3 > 100 {print $1, $3}' file     # filter on a column, print two
awk '{sum+=$1} END {print sum}' file   # ⭐ sum a column
```
⭐ **`awk '{print $N}'` is 90% of real awk usage.** Don't learn the language; learn that one idiom.

**The supporting cast:** `sort` (`-n` numeric, `-r` reverse, `-u` unique, `-k2` by column 2) · `uniq -c`
(⚠️ **only collapses *adjacent* duplicates — you must `sort` first**) · `cut -d',' -f2` · `tr` · `wc -l` ·
`head`/`tail` · `xargs` (turn stdin into arguments) · `jq` (⭐ **grep for JSON** — indispensable now).

⭐ **The canonical idiom, worth memorising:** `... | sort | uniq -c | sort -rn | head` = **"count things and
show me the top ones."** You'll use it forever.

---

## 3. `find` — the other workhorse

```bash
find . -name "*.log"                       # by name
find . -type f -size +100M                 # ⭐ files over 100MB (the disk detective)
find . -mtime -1                           # modified in the last day
find . -name "*.pyc" -delete               # find and destroy
find . -name "*.log" -exec gzip {} \;      # run a command on each
find . -name "*.log" | xargs grep error    # ⭐ faster: batch them into one grep
find . -type d -name node_modules -prune -o -name "*.js" -print   # skip node_modules
```
⚠️ **`find`'s syntax is genuinely awful** and nobody remembers it. That's normal. Keep the five above.

---

## 4. Shell mechanics worth knowing

**Quoting** — ⭐ the thing that bites everyone:
- `"double"` — variables expand: `"$HOME"` → `/home/you`
- `'single'` — **literal**, nothing expands: `'$HOME'` → `$HOME`
- ⚠️ **Always quote your variables: `"$file"` not `$file`.** Unquoted, a filename with a space becomes *two
  arguments* and your script does something insane. **This is the #1 bash bug.**

**Command substitution:** `$(command)` — put the output inline. `echo "today: $(date +%F)"`.

**History & shortcuts** (the real productivity):
- `Ctrl-R` ⭐ — **search your history.** The single best shell shortcut.
- `!!` — the last command. `sudo !!` = "run that again as root" (you'll use this a lot).
- `Ctrl-A`/`Ctrl-E` — line start/end. `Ctrl-C` kill. `Ctrl-D` EOF. `Ctrl-L` clear.
- `cd -` — the previous directory.

**Chaining:** `a && b` (b only if a succeeded) · `a || b` (b only if a failed) · `a ; b` (both regardless).
**Exit code `0` = success** — the shell's inverted truthiness that confuses everyone once.

**Job control:** `cmd &` (background) · `Ctrl-Z` (suspend) · `bg`/`fg` · `jobs` · ⭐ **`nohup`/`tmux`** (so
your long job survives the SSH connection dropping — learn `tmux` the day you lose a 4-hour job).

**Globs:** `*` (anything) · `?` (one char) · `{a,b}` (braces expand: `file.{js,ts}`).

---

## 5. Scripting, briefly

```bash
#!/usr/bin/env bash
set -euo pipefail        # ⭐ THE most important line in any bash script. See below.

readonly LOG_DIR="${1:-/var/log}"      # $1, defaulting to /var/log

for f in "$LOG_DIR"/*.log; do          # ⭐ QUOTED — handles spaces
    [[ -f "$f" ]] || continue          # skip if not a real file
    count=$(grep -c ERROR "$f" || true)   # || true: grep exits 1 on no match, which -e would kill
    if (( count > 0 )); then
        echo "$f: $count errors"
    fi
done
```

⭐ **`set -euo pipefail` decoded** — bash's defaults are dangerous, and this fixes them:
- **`-e`** — **exit on any error.** By default bash *keeps going* after a failed command, which is how
  scripts cheerfully `rm -rf` an unset path.
- **`-u`** — **error on undefined variables.** By default `$TYPO` is silently empty — the cause of the
  legendary `rm -rf "$PREFIX/"` → `rm -rf /`.
- **`-o pipefail`** — a pipeline fails if *any* stage fails, not just the last. By default
  `false | true` "succeeds."

**Write this line first, every time.** And run **[ShellCheck](https://www.shellcheck.net/)** — bash has an
enormous number of footguns and it catches most of them.

> ⭐ **The honest boundary: if your bash script exceeds ~50 lines or grows a data structure, rewrite it in
> Python.** Bash is a magnificent glue language and a miserable programming language.

---

## 6. Key Takeaways

- ⭐ **Pipes are the big idea:** small programs + **text as the universal interface** = compose an analytics
  pipeline in one line, with no code.
- **Three streams: stdin/stdout/stderr** (errors are separate so they don't pollute pipes). ⚠️ **`>`
  overwrites silently** — `sort f > f` destroys `f`.
- **The triad:** **`grep`** (find lines — ⭐ **`-A`/`-B` for context**, `-v` to invert, `-r` recursive) ·
  **`sed`** (⭐ mostly just `s/a/b/g`; ⚠️ `-i` has no undo) · **`awk`** (⭐ just `'{print $1}'`).
  **`uniq -c` needs a `sort` first.** ⭐ **Memorise `sort | uniq -c | sort -rn | head`.**
- **`find`** for files by attribute — syntax is awful, keep five recipes, use **`jq`** for JSON.
- ⭐ **Quote your variables** (`"$file"`) — unquoted spaces are the #1 bash bug. **`Ctrl-R`** is the best
  shortcut you'll learn. **`tmux`** so a dropped SSH doesn't kill your job.
- ⭐ **Start every script with `set -euo pipefail`** — bash's defaults (continue after errors, empty
  undefined vars, pipelines that lie about failing) are genuinely dangerous. **ShellCheck** it.
- ⭐ **Past ~50 lines, use Python.** Bash is glue, not a language.

---

## 7. Check Your Understanding

1. Explain the pipe idea. Why does "text as the universal interface" make it work?
2. What are the three streams, and why is stderr separate from stdout?
3. Why does `sort file > file` destroy the file?
4. Which grep flags give you context around a match, and why do you almost always want them?
5. Why must `sort` come before `uniq -c`?
6. What does `sort | uniq -c | sort -rn | head` do? Say it in English.
7. What's the difference between `"$VAR"` and `'$VAR'`? Why is quoting the #1 bash bug?
8. ⭐ **Decode `set -euo pipefail`** — what does each flag fix, and why is bash's default dangerous?
9. What does `Ctrl-R` do? What does `sudo !!` do?
10. When should you stop writing bash?

**Do this now:**
- Find a log file (any). Build the pipeline: **which error appears most often?**
  `grep -i error file.log | sort | uniq -c | sort -rn | head`. **That's a real skill and it took one line.**
- Paste a command you've copy-pasted before into **explainshell.com** and read what it actually does.
- Write a 10-line script, run **ShellCheck** on it, and be humbled.

---

### What's next
→ **03 · Processes, Signals & Resources** — what the machine is actually doing right now, and why your
process won't die.

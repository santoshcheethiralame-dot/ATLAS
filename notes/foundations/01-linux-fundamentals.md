# 01 · Linux Fundamentals

> **Read this as reference, not as a course.** Here's the honest framing up front: **you will not learn
> Linux by reading this note.** You'll learn it by using it, hitting a wall, and looking something up.
> That's what this is for — the mental model plus the things worth knowing *exist*, so you know what to
> reach for.
>
> ⭐ **The one action that matters:** you're on Windows. **Install WSL today** (`wsl --install`). Ten minutes
> of using a real shell beats ten hours of reading about one.

---

## 1. Why this is worth your time

Almost everything you'll deploy runs on Linux. Every container image, every cloud VM, every CI runner. When
production breaks at 3am, you get an SSH session and a prompt — not an IDE.

⭐ **And the specific thing it buys you: the ability to answer "what is this machine actually doing?"**
That's the skill. Not memorising flags.

---

## 2. The one idea: everything is a file

⭐ **The organising principle of Unix.** Not a slogan — a design decision with real consequences:

- Your documents are files. Obviously.
- **Directories** are files (listing their contents).
- **Devices** are files — `/dev/sda` is your disk, `/dev/null` is the void, `/dev/random` is entropy.
- **Processes** are files — `/proc/1234/` exposes everything about PID 1234 (topic 03).
- **Kernel settings** are files — `/proc/sys/net/...` is live network config you can `cat` and `echo` into.
- **Network sockets and pipes** are file descriptors.

**Why it matters practically:** one small set of tools (`cat`, `ls`, `grep`, `>`) works on *everything*. You
don't need a special API to read process memory stats or change a kernel parameter — you read and write
files. **That uniformity is why the shell is so powerful**, and it's the thing that makes topic 02's pipes
work on anything.

---

## 3. The filesystem — where things actually live

Stop guessing. The map:

| Path | What's there |
|---|---|
| `/` | the root of everything (no drive letters — one tree) |
| `/home/you` | your stuff (`~`) |
| `/etc` | ⭐ **system configuration.** Text files. When something's misconfigured, it's here |
| `/var` | **var**iable data — **`/var/log` is where the logs are** (you'll live here) |
| `/tmp` | scratch; wiped on reboot |
| `/usr/bin`, `/bin` | installed programs |
| `/usr/local` | stuff you installed yourself, outside the package manager |
| `/opt` | large self-contained third-party apps |
| `/dev` | devices (§2) |
| `/proc`, `/sys` | ⭐ the kernel's live state, as files (topic 03) |

**Absolute vs relative:** `/etc/hosts` (from root) vs `etc/hosts` (from here). `.` = here, `..` = up,
`~` = home, `-` = the previous directory (`cd -` is a genuinely useful reflex).

---

## 4. Permissions

`ls -l` shows `-rwxr-xr--`. Decode it:

```
   -  rwx  r-x  r--
   │   │    │    └── OTHER: read only
   │   │    └─────── GROUP: read + execute
   │   └──────────── OWNER: read + write + execute
   └──────────────── type: - file, d directory, l symlink
```

**Octal:** `r=4, w=2, x=1`, summed per triad.
- `755` = `rwxr-xr-x` — the default for scripts and directories.
- `644` = `rw-r--r--` — the default for regular files.
- `600` = `rw-------` — ⭐ **private.** SSH keys **must** be this or SSH refuses to use them.
- ⚠️ **`777` = "I've given up."** It's almost never the right answer and it's a security smell. If you're
  typing `chmod 777`, the actual problem is ownership.

⭐ **The gotcha that catches everyone:** on a **directory**, the bits mean different things — `x` means
"can traverse into it", and `r` means "can list it". So a directory can be enterable but not listable
(`--x`), which is how `/home` on shared boxes works.

**Ownership:** `chown user:group file`. **`sudo`** = run as root; **root can do anything**, including
destroy the machine, which is why you don't live there.

---

## 5. The commands that are the actual vocabulary

You don't need to memorise flags — you need to know **what exists**:

**Navigating & looking:** `ls -lah` · `cd` · `pwd` · `tree`
**Reading:** `cat` (whole file) · `less` (⭐ page through it — `/` to search, `q` to quit) · `head`/`tail` ·
⭐ **`tail -f`** (follow a log live — you'll use this constantly)
**Finding:** ⭐ **`find . -name "*.log"`** (by attributes) · `which` (where's this binary) · `locate`
**Manipulating:** `cp` · `mv` · `rm` (⚠️ **no undo, no trash — `rm -rf` is instant and permanent**) ·
`mkdir -p` · `ln -s`
**Inspecting:** `file` (what *is* this?) · `du -sh *` (⭐ what's eating my disk) · `df -h` (disk free) ·
`wc -l`
**Archives:** `tar -xzf` (extract) / `tar -czf` (create). Nobody remembers these; that's what history is for.
**Text:** `grep`, `sed`, `awk`, `sort`, `uniq`, `cut` — **topic 02, where the real power is.**

⚠️ **The `rm -rf` warning is not a joke.** There is no recycle bin. `rm -rf /` with a stray space
(`rm -rf / tmp/foo`) has ended careers. Modern `rm` guards the literal root, but not your home directory.
**Type it slowly.**

---

## 6. The things worth knowing exist

- **Package managers** — `apt` (Debian/Ubuntu), `dnf` (Fedora), `apk` (Alpine — what your containers use).
- **Environment variables** — `export VAR=value`, `echo $PATH`, `env`. ⭐ **`$PATH` is where the shell looks
  for commands** — "command not found" for something you definitely installed is almost always a `$PATH`
  problem.
- **`man` and `--help`** — ⭐ **the answer to most questions is already on the machine.** `man grep` beats a
  web search. (And `apropos` searches the man pages when you don't know the command's name.)
- **Text editors** — you *will* end up in `vi` on a remote box with no other option. **Learn exactly this
  much: `i` to insert, `Esc`, `:wq` to save and quit, `:q!` to quit without saving.** That's enough to escape.
- **SSH** — `ssh user@host`, keys in `~/.ssh` (⭐ `600`!), `~/.ssh/config` for aliases. `scp`/`rsync` to move
  files.

---

## 7. Code

```bash
# The mental model, demonstrated: everything really is a file.
cat /proc/cpuinfo                  # your CPU — as a file
cat /proc/meminfo                  # your RAM — as a file
cat /proc/1/cmdline                # what PID 1 was started with
echo "hello" > /dev/null           # write to the void

# The daily loop
cd /var/log && ls -lah             # where the logs live
tail -f syslog                     # ⭐ watch it live (Ctrl-C to stop)
grep -i error syslog | less        # find the problem, page through it
du -sh /var/* | sort -rh | head    # ⭐ "the disk is full" — what's eating it?

# Permissions
chmod 600 ~/.ssh/id_ed25519        # ⭐ SSH refuses to use a key that others can read
chmod +x deploy.sh                 # make it runnable
ls -l deploy.sh                    # -rwxr-xr-x

# "command not found" for something you installed?
echo $PATH                         # ⭐ 90% of the time, this is why
which python3                      # where is it actually?
```

---

## 8. Key Takeaways

- ⭐ **You cannot learn Linux by reading. Install WSL and use it.** This note is a map, not a course.
- ⭐ **Everything is a file** — devices, processes, kernel settings. That's why one small toolset works on
  everything, and why the shell composes so well.
- **Know the map:** ⭐ **`/etc` = config, `/var/log` = logs** (you'll live there), `/proc` = live kernel
  state, `/tmp` = scratch.
- **Permissions:** `rwx` × owner/group/other. **`644` files, `755` scripts, ⭐ `600` for SSH keys.**
  ⚠️ **`777` means you've given up** — the real problem is ownership. On *directories*, `x` = traverse and
  `r` = list.
- **Vocabulary over flags:** ⭐ **`tail -f`** (follow logs), **`less`** (page + `/` search), **`find`**,
  **`du -sh`** (what's eating the disk), `grep`. ⚠️ **`rm -rf` has no undo.**
- **`$PATH`** explains most "command not found". ⭐ **`man` beats a web search.** Learn `:wq` before you need
  it.

---

## 9. Check Your Understanding

1. What does "everything is a file" actually mean, and why does it make the shell powerful?
2. Where do config files live? Where do logs live? What's in `/proc`?
3. Decode `-rwxr-xr--`. What's the octal? What should an SSH private key be, and why does SSH care?
4. What does `x` mean on a **directory** vs a file?
5. Why is `chmod 777` a smell? What's the underlying problem you're probably papering over?
6. Which command follows a log file live? Which pages through a big file with search?
7. "The disk is full." What's your first command?
8. `python3: command not found`, but you definitely installed it. What do you check first?
9. How do you escape `vi` without saving?

**Do this now (10 minutes, and it's the whole point):**
- Run `wsl --install`. Open the shell. `cd /var/log`, `ls -lah`, `tail -f` something, `cat /proc/cpuinfo`.
- Then: `du -sh /* 2>/dev/null | sort -rh | head` — find what's biggest on the box. **You've just done real
  ops work.**

---

### What's next
→ **02 · The Shell & Text Processing** — where Linux stops being a filesystem and becomes a power tool.

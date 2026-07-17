# 03 · Processes, Signals & Resources

> **Read as reference.** This is the note that answers *"what is this machine actually doing right now, and
> why won't this thing die?"* It's the single most useful Linux knowledge for debugging production, and it
> connects directly to System Design topic 08 (graceful shutdown, timeouts, resource exhaustion).

---

## 1. What a process is

A **process** is a running program plus its state: memory, open file descriptors, environment, working
directory, and a **PID**.

**Key facts that explain a lot of behaviour:**
- **Every process has a parent.** Processes form a tree, rooted at **PID 1** (`init`/`systemd`).
- **Processes are created by `fork()` then `exec()`** — copy yourself, then become a different program.
  (Odd, historical, and it explains why the parent/child relationship matters so much.)
- ⭐ **When a child exits, the parent must "reap" it** with `wait()`. Until then the child is a **zombie** —
  dead but still occupying a PID slot. **A zombie isn't consuming memory; it's a bookkeeping leak.** Lots of
  zombies = a parent that isn't reaping = a bug in the parent.
- **Orphans** (parent died first) get re-parented to PID 1, which reaps them properly.
- ⭐ **In containers, your app is often PID 1** — and PID 1 has special duties (reaping orphans, handling
  signals). **This is why `tini` / `--init` exists**: a bare app as PID 1 often ignores `SIGTERM` and leaks
  zombies. Genuinely useful to know when a container won't stop.

**Process states** (the `S` column in `ps`): `R` running · `S` sleeping (normal — waiting on I/O) ·
⚠️ **`D` uninterruptible sleep** (stuck in a kernel I/O call — **you cannot kill it, not even with -9**;
usually a sign of dying disk or hung NFS) · `Z` zombie · `T` stopped.

---

## 2. Signals — how you talk to a process

A **signal** is a tiny message to a process. The ones that matter:

| Signal | Num | What it means | Catchable? |
|---|---|---|---|
| **SIGTERM** | 15 | ⭐ "please shut down" — the **default** for `kill` | ✅ **yes** |
| **SIGKILL** | 9 | ⚠️ "die now" — the **kernel** removes it | ❌ **never** |
| **SIGINT** | 2 | Ctrl-C | ✅ yes |
| **SIGHUP** | 1 | terminal closed; often repurposed as "reload config" | ✅ yes |
| **SIGSTOP/SIGCONT** | 19/18 | Ctrl-Z / resume | ❌ / ✅ |

⭐ **The distinction that actually matters: SIGTERM vs SIGKILL.**
- **SIGTERM is a request.** The process can catch it and clean up: finish the in-flight request, flush
  buffers, close DB connections, deregister from the load balancer. **This is graceful shutdown.**
- **SIGKILL is not a request.** The process gets no say and no chance to clean up. **In-flight requests die.
  Buffers are lost.**

> ⭐ **The production consequence:** Kubernetes sends **SIGTERM**, waits `terminationGracePeriodSeconds`
> (default 30), then **SIGKILL**s. **If your app ignores SIGTERM, every single deploy kills live requests.**
> Handling SIGTERM properly is the difference between zero-downtime deploys and quietly dropping traffic on
> every release. Most people never notice they're doing this.
>
> ⚠️ **And `kill -9` is not "kill harder" — it's "abandon all cleanup."** Reaching for it first is a bad
> habit; it hides the actual bug (the process ignoring SIGTERM) and can corrupt state.

---

## 3. Watching what's happening

**`ps aux`** — snapshot of all processes. `ps aux | grep nginx` is the reflex.
**`top` / ⭐ `htop`** — live view. htop is what you want (colours, tree view, scrollable, kill from the UI).
**`pstree`** — the process tree; instantly shows who spawned what.

**Reading `top`, properly:**
- **load average** — ⭐ **not CPU percent.** It's the number of processes *running or waiting* (and on Linux,
  **including uninterruptible I/O waits**). Rule of thumb: compare to your core count — load 4 on 4 cores is
  saturated; load 4 on 32 cores is idle. ⚠️ **A high load average with low CPU means you're I/O bound**, and
  that's a genuinely useful diagnosis.
- **`%CPU`** can exceed 100% (it's per-core; 400% = 4 cores busy).
- ⭐ **RES vs VIRT** — **RES (resident) is the real memory in RAM.** VIRT includes everything mapped and is
  usually a scary meaningless number. **Look at RES.**
- **`wa`** (I/O wait) — high means the CPU is idling while the disk struggles.

**`lsof`** — what files/sockets does this process have open?
```bash
lsof -i :8080          # ⭐ "what's using port 8080?" — the question you ask weekly
lsof -p 1234           # everything PID 1234 has open
lsof | wc -l           # are we near the fd limit?
```

**`/proc`** — topic 01's "everything is a file", cashed in:
```bash
cat /proc/1234/cmdline    # the exact command line
cat /proc/1234/status     # memory, threads, state
ls /proc/1234/fd          # every open file descriptor
cat /proc/1234/limits     # this process's actual limits
```

---

## 4. Resource limits (why "it works locally")

⚠️ **`ulimit -n` — the open-file-descriptor limit.** Often **1024** by default. **Every socket is a file
descriptor.** A server handling 5,000 concurrent connections needs 5,000+ fds — so it dies with
**"Too many open files"** at exactly 1024 connections.

⭐ **This is one of the most common and most confusing production failures**, because it looks like a
networking bug and is actually a config default from the 1980s. `ulimit -n 65535` (or set it in systemd /
the container runtime).

**Others:** `ulimit -u` (max processes — fork bombs), `ulimit -v` (virtual memory).

⚠️ **The OOM killer.** When Linux runs out of memory, the kernel **picks a process and kills it** (SIGKILL —
no cleanup). Check `dmesg | grep -i oom`. **Your app didn't crash; the kernel executed it.** The classic
symptom: a container "randomly restarts" and the app logs show nothing at all — because it never got to log
anything. **If a process vanishes with no trace, check the OOM killer first.**

---

## 5. Services & background work

**systemd** manages long-running services: `systemctl status/start/stop/restart nginx`,
⭐ **`journalctl -u nginx -f`** (follow that service's logs — the modern `tail -f`).

**Keeping things alive across an SSH drop:**
- `cmd &` — background, but **dies when the shell exits**.
- `nohup cmd &` — survives logout.
- ⭐ **`tmux`** — the real answer. Detach (`Ctrl-B d`), reconnect later (`tmux attach`), your session is
  exactly as you left it. **Learn tmux the first time you lose a long job to a dropped connection.**

**`cron`** — scheduled jobs (`crontab -e`). ⚠️ **The eternal cron gotcha: cron runs with a nearly-empty
environment and a different `$PATH`.** Your script works in the shell and fails in cron. **Always use
absolute paths in cron jobs**, and redirect output somewhere you'll see it.

---

## 6. Code

```bash
# "What's using port 8080?" — the weekly question
sudo lsof -i :8080
# or
ss -tlnp | grep 8080          # ss is the modern netstat

# "Why is the box slow?"
htop                           # load vs cores; check RES, not VIRT
uptime                         # load average: 1min, 5min, 15min
vmstat 1 5                     # is it CPU, I/O ('wa'), or swap?

# "The process won't die"
kill 1234                      # ⭐ SIGTERM first — let it clean up
kill -9 1234                   # ⚠️ only after it's clearly ignoring you
ps -o stat= -p 1234            # 'D'? → stuck in the kernel; -9 won't help either

# "It randomly restarted with no logs"
dmesg | grep -i -E "oom|killed process"    # ⭐ the kernel killed it. Check this FIRST.

# "Too many open files"
ulimit -n                      # probably 1024
cat /proc/1234/limits | grep -i "open files"
ls /proc/1234/fd | wc -l       # how many are actually open right now
```

```python
# Graceful shutdown — the thing that makes deploys not drop traffic
import signal, sys

shutting_down = False

def handle_sigterm(signum, frame):
    global shutting_down
    shutting_down = True
    log.info("SIGTERM received — draining")
    server.stop_accepting_new_connections()   # deregister from the LB
    server.finish_inflight_requests()          # let current work complete
    db.close()
    sys.exit(0)

signal.signal(signal.SIGTERM, handle_sigterm)   # ⭐ without this, k8s SIGKILLs you
                                                #    after 30s and kills live requests
```

---

## 7. Key Takeaways

- Processes form a **tree** rooted at **PID 1**. ⭐ **Zombies** = a parent not reaping (a bookkeeping leak,
  not memory). ⭐ **In containers your app is often PID 1** — hence `tini`/`--init`, or it ignores signals
  and leaks zombies. ⚠️ **State `D` (uninterruptible sleep) cannot be killed at all**, not even with -9.
- ⭐ **SIGTERM is a request (catchable — this is graceful shutdown); SIGKILL is not (no cleanup, ever).**
  **Kubernetes sends SIGTERM then SIGKILLs after ~30s — if your app ignores SIGTERM, every deploy drops live
  requests.** ⚠️ `kill -9` isn't "harder", it's "abandon cleanup" — it hides the real bug.
- **Watching:** `htop` · `pstree` · ⭐ **`lsof -i :8080`** ("what's on this port?"). ⭐ **Load average ≠ CPU%**
  — compare to core count, and **high load + low CPU = I/O bound**. ⭐ **Read RES, not VIRT.**
- ⚠️ ⭐ **`ulimit -n` is often 1024, and every socket is an fd** → "Too many open files" at exactly 1024
  connections. A 1980s default that looks like a networking bug.
- ⚠️ ⭐ **The OOM killer SIGKILLs your process with no trace.** If something vanished and logged nothing,
  `dmesg | grep -i oom` **first**.
- **`journalctl -u svc -f`** for service logs · ⭐ **`tmux`** so a dropped SSH doesn't kill your job ·
  ⚠️ **cron has a different `$PATH`** — use absolute paths.

---

## 8. Check Your Understanding

1. What's a zombie process, and what does a pile of them tell you? Do they consume memory?
2. Why does PID 1 matter specially in a container? What does `tini` solve?
3. A process is in state `D`. Why won't `kill -9` work, and what does it usually indicate?
4. ⭐ **SIGTERM vs SIGKILL** — which is catchable, and what does that enable?
5. ⭐ **Walk through what Kubernetes does on a deploy.** What breaks if your app ignores SIGTERM?
6. Why is reaching for `kill -9` first a bad habit?
7. Load average is 8. Is that bad? What else do you need to know? What does high load + low CPU mean?
8. Why look at RES rather than VIRT?
9. Your server fails at exactly ~1000 concurrent connections. What's your first hypothesis?
10. A container restarts with no error in the logs. What's the first thing you check, and why are there no
    logs?
11. Why does your script work in the shell but fail in cron?

**Do this now:**
- `htop`. Look at your own machine: load vs cores, RES vs VIRT, what's actually running.
- `lsof -i :3000` (or whatever port your dev server uses). **That's the command you'll reach for constantly.**
- ⭐ **Check your own code**: does any server you've written handle SIGTERM? Almost certainly not. **That's a
  real bug** — add the handler.

---

### What's next
→ **04 · Git Fundamentals** — you use it daily; this is the part where the mental model clicks.

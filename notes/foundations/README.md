# Engineering Foundations — Detailed Notes

The unglamorous bedrock: Linux, the shell, Git, networking, SQL, and debugging. Feeds directly into
**System Design** (these are the primitives every distributed system is made of).

> ⭐ **Read these as reference, not as a course — and be honest about the limit.** You will not learn Linux
> by reading about Linux, or SQL by reading about SQL. These notes are a **map**: the mental model, the
> gotchas, and enough vocabulary to know what to reach for. **The territory is a terminal.**
>
> **Two actions worth more than the whole track:** `wsl --install`, and [SQLBolt](https://sqlbolt.com/) in
> one afternoon.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [Linux Fundamentals](01-linux-fundamentals.md) | ⭐ **Everything is a file**, the filesystem map (`/etc`, `/var/log`, `/proc`), permissions (600 for SSH keys, why 777 is a smell), `$PATH` |
| 02 | [The Shell & Text Processing](02-the-shell-and-text-processing.md) | ⭐ **Pipes & text as the universal interface**, grep/sed/awk, `sort \| uniq -c \| sort -rn`, quoting bugs, ⭐ **`set -euo pipefail`** |
| 03 | [Processes, Signals & Resources](03-processes-signals-and-resources.md) | Zombies & PID 1 in containers, ⭐ **SIGTERM vs SIGKILL and graceful shutdown**, load average ≠ CPU, ⭐ **`ulimit -n`**, ⭐ **the OOM killer** |
| 04 | [Git Fundamentals](04-git-fundamentals.md) | ⭐ **The data model** — commits are snapshots, branches are pointers, ⭐ **`add -p`**, `reset` vs `revert`, `fetch` vs `pull`, `--force-with-lease` |
| 05 | [Git Internals & Recovery](05-git-internals-and-recovery.md) | Opening the box (`cat-file`), ⭐ **`reflog` — nothing is lost**, ⭐ **`bisect`**, worktrees, **the panic table** |
| 06 | [Networking Layers](06-networking-layers.md) | ⭐ **The layer model as a debugging map**, CIDR, TCP handshake & head-of-line blocking, UDP, ⭐ **TIME_WAIT / CLOSE_WAIT** |
| 07 | [HTTP, DNS & TLS](07-http-dns-and-tls.md) | ⭐ **What happens when you type google.com**, DNS TTL traps, ⭐ **idempotency as the retry contract**, 401≠403, 502≠504, HTTP/2 vs /3, TLS |
| 08 | [SQL Fundamentals](08-sql-fundamentals.md) | Execution order (`WHERE` vs `HAVING`), ⭐ **the LEFT JOIN trap**, ⭐ **NULL is unknown**, ⭐ **window functions**, CTEs |
| 09 | [SQL Performance & Data Modelling](09-sql-performance-and-data-modelling.md) | ⭐ **Read the plan** (`EXPLAIN ANALYZE`), why your index is ignored, ⭐ **N+1**, keyset pagination, constraints are free correctness |
| 10 | [Debugging & Observability](10-debugging-and-observability.md) | ⭐ **Debugging is science**, **bisection everywhere**, reproductions, `strace`/`py-spy`, ⭐ **the bug taxonomy shortcuts** |

**Recurring threads:** ⭐ **understand the model, not the commands** (memorised incantations fail off the
happy path) · ⭐ **layers give you bisection — "which half?" is engineering's most powerful question** ·
⭐ **measure, don't guess** (`EXPLAIN ANALYZE`, profilers, `strace`, `curl -w`) · **the answer is usually
already on the machine** (`man`, `--help`, the error, the plan) · ⭐ **none of it sticks from reading.**

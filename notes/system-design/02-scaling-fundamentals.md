# 02 · Scaling Fundamentals

> **Read top to bottom.** One box works fine until it doesn't. This note is the standard set of moves for
> what to do next — and, more importantly, **the assumptions that break** the moment you have more than one
> machine. The fallacies in §5 are the ones that bite everyone who forgets the network exists.

---

## 1. The two directions

**Vertical (scale up)** — buy a bigger machine. More RAM, more cores.
- ✅ **Zero complexity.** No distributed anything. Your code doesn't change.
- ❌ Hard ceiling (there is a biggest machine), costs go superlinear, and it's **still one machine** — a
  single point of failure.

**Horizontal (scale out)** — buy more machines.
- ✅ Effectively unbounded, cheap commodity hardware, and **redundancy comes free**.
- ❌ **You just became a distributed system.** Everything hard in this track starts here.

> ⭐ **The advice nobody gives in interviews and everybody gives in practice: scale vertically first.** A
> single modern box handles far more than people assume — tens of thousands of QPS, hundreds of GB of RAM.
> "We'd start with one big Postgres and shard when we actually need to" is a *strong* answer. Distributing
> is a cost you pay for a reason, not a badge.

---

## 2. The prerequisite for scaling out: statelessness

⭐ **This is the most important idea in the note.**

If your app server keeps a user's session in local memory, then every request from that user **must** hit
the same box. That's a **sticky session**, and it poisons everything: you can't load balance freely, you
can't scale down, and losing a box loses its users' state.

**The fix: push state out of the app server.**
```
   BEFORE                          AFTER
   [app + session in RAM]          [app (stateless)] ──► [Redis: sessions]
   ← must return to this box       ← ANY box can serve ANY request
```
Now app servers are **cattle, not pets** — identical, disposable, replaceable. You can add ten, kill three,
and nothing notices.

**The general principle: make the compute tier stateless and push state into systems designed to hold it**
(databases, caches, object storage). Everything after this — load balancing, autoscaling, rolling deploys —
depends on it.

---

## 3. Load balancing

A load balancer sits in front of N identical servers and spreads traffic.

**The algorithms** (know the trade-off, not just the names):
- **Round robin** — next server in turn. Simple; ignores that requests differ in cost.
- **Least connections** — send to the least busy. Better when request durations vary a lot.
- **Random (with two choices)** — ⭐ pick two at random, send to the less loaded. Almost as good as
  "least connections" with none of the coordination. Beautiful result, and a great thing to mention.
- **Consistent hashing** — route by key (needed for caches — topic 03).

**L4 vs L7:** L4 balances on IP/port (fast, dumb). L7 reads the HTTP request (can route `/api` vs `/static`,
terminate TLS, do retries — slower, smarter). **Most web systems want L7.**

**Health checks** are the point: the LB stops sending traffic to a box that fails its `/health`. That's how
"a server died" becomes a non-event.

⚠️ **The LB is now your single point of failure** — so you run at least two, usually with DNS or a floating
IP in front. **Say this before they ask.**

---

## 4. The standard scaling ladder

Roughly the order real systems grow, and a genuinely good narrative to walk in an interview:

```
   1. One box (app + DB together)                    ← start here. Honestly.
   2. Split app and DB onto separate machines
   3. Add a load balancer + N stateless app servers   ← §2 makes this possible
   4. Add a cache (topic 03)                          ← usually the biggest single win
   5. Add read replicas (topic 07)                    ← read-heavy? this is the move
   6. Add a CDN for static assets                     ← free, huge, forgotten
   7. Move slow work to a queue (topic 05)            ← async the non-critical path
   8. Shard the database (topic 07)                   ← last resort. It's a big commitment.
```
⭐ **The order matters and the order is the answer.** *"I'd cache before I'd shard"* is correct almost
always — caching is a config change; sharding is a rewrite of how you query everything.

**Two easy wins people forget:**
- **CDN** — push static assets (and cacheable API responses) to edge nodes near users. Cuts latency
  *and* origin load, for almost no effort.
- **Connection pooling** — databases die from connection exhaustion long before they die from query load.
  200 app servers × 100 connections each = 20,000 connections = a dead Postgres. **PgBouncer exists for
  exactly this**, and mentioning it signals you've run something real.

---

## 5. The Fallacies of Distributed Computing ⭐

The moment you scale out, you start (wrongly) assuming these. Learn them by name — they're a checklist for
"what will bite me":

1. **The network is reliable.** It is not. Packets drop; partitions happen (topic 06).
2. **Latency is zero.** A call across the datacenter is ~0.5ms; across the world ~150ms. **A loop making
   100 sequential calls just cost you 15 seconds.**
3. **Bandwidth is infinite.** It isn't; big payloads cost real time.
4. **The network is secure.** It isn't.
5. **Topology doesn't change.** Boxes come and go constantly.
6. **There is one administrator.** There isn't.
7. **Transport cost is zero.** Serialisation and bytes cost money and CPU.
8. **The network is homogeneous.** It isn't.

> **The two that cause the most real damage: #1 and #2.** #1 is why you need timeouts, retries, and circuit
> breakers (topic 08). #2 is why **chatty** designs die — the fix is batching, parallelism, and not making
> N sequential calls when one will do.
>
> ⭐ **You have felt #1 more concretely than most people ever will** — tessera's simulator *injects* exactly
> those failures (drops, duplicates, reordering, partitions) on purpose. That's the fallacy list, made
> executable.

---

## 6. The things that actually break

- ⚠️ **Hot keys / hot shards.** Load is never uniform. One celebrity, one viral item, one popular tenant
  gets all the traffic and melts one node while the others idle. (Topic 01's celebrity problem, topic 07's
  sharding problem.)
- ⚠️ **The thundering herd.** A popular cache key expires; 10,000 requests miss simultaneously and all
  stampede the database. **Fix:** request coalescing / single-flight (one request fetches, others wait),
  jittered TTLs, or refresh-ahead (topic 03).
- ⚠️ **Cascading failure.** Service A slows → B's threads block waiting → B exhausts its pool → B dies → C
  dies. **A slow dependency is more dangerous than a dead one** (a dead one fails fast). This is what
  circuit breakers exist for (topic 08).
- ⚠️ **Retry storms.** Everything fails, everything retries at once, and the retries keep the system down.
  **Exponential backoff *with jitter*** — the jitter is the part people omit and the part that matters.

---

## 7. Key Takeaways

- **Vertical = simple, capped. Horizontal = unbounded, and you're now a distributed system.** ⭐ **Scale
  vertically first;** distributing is a cost you pay for a reason.
- ⭐ **Statelessness is the prerequisite for everything.** Push session/state out to Redis/DB so app servers
  are **cattle, not pets** — then LBs, autoscaling and rolling deploys all just work.
- **Load balancing:** round robin · least connections · ⭐ **random-of-two-choices** (nearly optimal, no
  coordination) · consistent hashing. **L7 for web.** Health checks make a dead box a non-event. ⚠️ **The LB
  itself is a SPOF — run two.**
- ⭐ **The ladder is the answer: one box → split → LB + stateless app → cache → read replicas → CDN → queue →
  shard.** **Cache before you shard**, always. Don't forget the **CDN** and **connection pooling**
  (PgBouncer — connection exhaustion kills DBs before query load does).
- ⭐ **The 8 fallacies** are your "what will bite me" checklist. **The network is not reliable** (→ timeouts,
  retries, circuit breakers) and **latency is not zero** (→ chatty designs die; batch and parallelise).
- **What actually breaks:** hot keys · **thundering herd** (→ single-flight, jittered TTLs) · **cascading
  failure** (a *slow* dependency is worse than a dead one) · **retry storms** (→ backoff **with jitter**).

---

## 8. Check Your Understanding

1. Vertical vs horizontal — give the trade-off. Why is "scale up first" a strong interview answer?
2. Why does a sticky session poison horizontal scaling? What's the fix, and what does "cattle not pets"
   mean?
3. Explain random-of-two-choices. Why is it such an elegant result?
4. What's the difference between L4 and L7 load balancing? Which do you want for a web app, and why?
5. Recite the scaling ladder in order. **Why cache before shard?**
6. Why does connection pooling matter more than people expect? Give the arithmetic.
7. Name the two fallacies that cause the most damage, and what each one forces you to build.
8. Explain the thundering herd and two fixes.
9. Why is a *slow* dependency more dangerous than a dead one?
10. What does jitter add to exponential backoff, and why is omitting it a real bug?

**Try it hands-on:**
- Take any API you've written and find its state. Could you run **three copies** behind an LB and kill one
  mid-request? If not, **that's your statefulness**, and it's the thing blocking every item on the ladder.
- Estimate your last project's real ceiling: how many QPS before one box dies? Most people have never asked,
  and the answer is usually "far more than I have."

---

### What's next
→ **03 · Caching** — the highest-leverage rung on the ladder, and the one with the most subtle failure modes.

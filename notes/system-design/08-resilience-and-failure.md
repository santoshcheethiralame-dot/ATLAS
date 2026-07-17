# 08 · Resilience & Failure

> **Read top to bottom.** Every previous note assumed things mostly work. This one assumes they don't —
> because at scale, **something is always broken.** The mindset shift here is the difference between a
> design that looks good on a whiteboard and one that survives a Tuesday.
>
> ⭐ **Your angle:** tessera's simulator *injects* these failures deliberately — partitions, drops,
> duplicates, reordering, crashes — and replays them from a seed. You've spent more time thinking about
> failure than most people ever will. This note names what you were doing.

---

## 1. The mindset

At one machine, failure is an event. At a thousand machines, **failure is a constant** — something is dying
right now, and the system must not care.

⭐ **The reframe: stop asking "will it fail?" and start asking "when it fails, what happens?"** A design
isn't a diagram of the happy path; it's a set of answers about the unhappy ones.

**And the counterintuitive law worth internalising:** ⚠️ **a slow dependency is more dangerous than a dead
one.** A dead service fails instantly and you move on. A slow one **holds your threads hostage** — your
pool exhausts, your service stops responding, and *your* callers start failing. **One slow service takes
down the whole chain.** That is how most real outages actually work.

---

## 2. The core toolkit

**Timeouts** ⭐ — the foundation. **Every network call must have one.** No exceptions.
- A call with no timeout waits *forever*, holding a thread, until your service dies (§1).
- ⚠️ Most HTTP clients default to **no timeout or an absurd one.** Check. This is the single most common
  production landmine.
- Set them from **real p99 latency**, not vibes.

**Retries** — for *transient* failures.
- ⚠️ **Never retry naively.** Everything fails → everything retries → the retry storm keeps you down.
- ⭐ **Exponential backoff *with jitter*.** The jitter is not optional — without it, all your clients retry
  in perfect synchrony and hammer the recovering service in waves. **Randomising the delay spreads the
  load**, and it's the part people omit.
- ⚠️ **Only retry idempotent operations** (topic 05). Retrying `charge_card()` without an idempotency key is
  how you double-bill someone.
- **Retry budgets** — cap retries as a fraction of traffic, so retries can't become a majority of your load.

**Circuit breakers** ⭐ — stop calling a service that's clearly down.
```
   CLOSED  ──(failures exceed threshold)──►  OPEN  ──(after a cooldown)──►  HALF-OPEN
     ▲          normal: calls pass            │        fail FAST,             │ let ONE
     │                                        │        don't even try         │ call through
     └────────────(it worked)─────────────────┴───────────────────────────────┘  (fails? → OPEN)
```
**Why:** it converts a slow timeout-on-every-call into an **instant** failure, which frees your threads and
lets you serve a fallback. It also stops you from hammering something that's trying to recover. **This is
the direct fix for §1's cascading failure.**

**Bulkheads** — isolate resources so one failure can't sink the ship. Separate thread/connection pools per
dependency, so a slow recommendation service can't starve the checkout path. *(Named after ship
compartments — a hull breach floods one section, not the vessel.)*

**Graceful degradation** ⭐ — the most product-aware move. **Serve something worse rather than nothing.**
Recommendations down → show popular items. Personalisation down → show the generic page. **The site stays
up; it just gets duller.** Naming this in an interview signals you think about users, not just uptime.

**Load shedding** — under overload, **reject some traffic** to keep the rest healthy. Counterintuitive but
correct: 100% of requests failing slowly is far worse than 10% rejected fast. Shed the low-priority work
first.

**Backpressure** — tell upstream to slow down rather than silently queueing forever. An unbounded queue is
just a slower way to run out of memory.

---

## 3. Redundancy

- **No single points of failure** — ⭐ walk your own diagram and ask "what if *this box* dies?" for every
  box. The answer for the load balancer is usually embarrassing (topic 02).
- **N+1 / N+2** — capacity to lose a node (or two) without degrading.
- **Multi-AZ** — survive a datacenter failure. **Multi-region** — survive a regional one (expensive; forces
  multi-leader questions from topic 07).
- **Active-active vs active-passive** — passive is simpler but the standby is untested until you need it.
  ⚠️ **An untested failover path is not a failover path.**

---

## 4. Testing failure

⭐ **This section is your home turf, and it's the part almost nobody does.**

**Chaos engineering** — break production deliberately, in controlled conditions, so you discover the failure
modes on a Tuesday afternoon rather than at 3am. Kill instances, inject latency, drop packets. Netflix's
Chaos Monkey is the famous one.

**Game days** — rehearse an outage with humans, so the runbook and the people both get tested.

⭐ **Deterministic simulation — the better version, and the thing you built.** Chaos engineering is random
and unreproducible: it finds a bug at 3am and you can never trigger it again. **tessera's approach —
injectable time, network, disk and scheduling, all driven by a seeded RNG, single-threaded — means every
failure interleaving replays *exactly*.** You found a split-brain on seed 99 and could reproduce it on
demand, forever.

> **That's the pitch, and it's a strong one:** *"Chaos engineering finds bugs you can't reproduce.
> Deterministic simulation finds them and hands you the seed."* It's the approach TigerBeetle and FoundationDB
> use, and you can say you've implemented it. **In a resilience conversation, this is the most differentiated
> thing you own.**

**The four golden signals** to watch (topic 09): latency, traffic, errors, saturation.

---

## 5. The failure modes to name

- ⚠️ **Cascading failure** — §1. A slow dep → thread exhaustion → your death → your callers' death. *(→
  timeouts, circuit breakers, bulkheads.)*
- ⚠️ **Retry storms** — synchronized retries keep the system down. *(→ backoff **with jitter**, retry
  budgets.)*
- ⚠️ **Thundering herd** — topics 02/03. *(→ single-flight, jittered TTLs.)*
- ⚠️ **Metastable failure** ⭐ — the nastiest: the system enters a state where **it stays down even after the
  trigger is gone**, because the recovery load (retries + cold caches + full queues) is itself enough to keep
  it down. **You have to shed load to escape.** Restarting doesn't help; the herd just re-arrives. Worth
  knowing the name — it explains outages that "should have recovered on their own."
- ⚠️ **Gray failure** — not down, just *degraded* and lying about it. Health checks pass; users suffer. The
  hardest to detect, because your monitoring says green.
- ⚠️ **Correlated failure** — your three replicas share a rack, a power supply, or an AZ. "3 replicas"
  wasn't 3 independent failures.
- ⚠️ **Poison messages** — topic 05. *(→ DLQ.)*

---

## 6. Code

```python
# The resilience toolkit, applied to one call. This is what "production-grade" means.
import random, asyncio
from circuitbreaker import circuit

def backoff(attempt: int) -> float:
    base = min(2 ** attempt, 30)
    return random.uniform(0, base)        # ⭐ FULL jitter — not base + jitter. Spreads the herd.

@circuit(failure_threshold=5, recovery_timeout=30)   # ⭐ fail FAST when it's clearly down
async def fetch_recommendations(user_id: str):
    for attempt in range(3):                          # bounded retries
        try:
            return await http.get(
                f"/recs/{user_id}",
                timeout=0.2,                          # ⭐ NEVER omit. Set from real p99.
            )
        except TransientError:
            if attempt == 2:
                raise
            await asyncio.sleep(backoff(attempt))

async def homepage(user_id: str):
    try:
        recs = await fetch_recommendations(user_id)
    except (CircuitBreakerError, TransientError):
        recs = await popular_items()      # ⭐ GRACEFUL DEGRADATION: duller, not broken
    return render(recs)
```

---

## 7. Key Takeaways

- ⭐ **Ask "when it fails, what happens?" not "will it fail?"** At scale, something is always broken.
- ⚠️ ⭐ **A slow dependency is more dangerous than a dead one** — it holds your threads and cascades. This is
  how most real outages work.
- **The toolkit:** ⭐ **timeouts on every network call** (most clients default to none — the #1 landmine) ·
  **retries with exponential backoff *and jitter*** (jitter is the part people omit), **only for idempotent
  ops**, with **budgets** · ⭐ **circuit breakers** (CLOSED→OPEN→HALF-OPEN: turn slow failure into fast
  failure) · **bulkheads** (isolate pools) · ⭐ **graceful degradation** (duller, not broken) · **load
  shedding** (reject some to save the rest) · **backpressure**.
- **Redundancy:** interrogate every box for SPOFs, N+1, multi-AZ. ⚠️ **An untested failover path isn't one.**
- ⭐ **Test failure deliberately.** Chaos engineering finds bugs you **can't reproduce**; **deterministic
  simulation finds them and hands you the seed** — the approach you implemented in tessera, and the most
  differentiated thing you can say in this conversation.
- **Name the modes:** cascading · retry storms · thundering herd · ⭐ **metastable** (stays down after the
  trigger is gone — you must shed load to escape) · **gray failure** (degraded but reporting green) ·
  **correlated failure** (your "3 replicas" shared a rack).

---

## 8. Check Your Understanding

1. What's the mindset shift, in one question?
2. ⭐ **Why is a slow dependency worse than a dead one?** Walk the cascade step by step.
3. Why must every network call have a timeout? What's the common default, and why is that a landmine?
4. **Why is jitter not optional** in backoff? What happens without it?
5. Which operations are safe to retry, and what breaks if you retry the others?
6. Draw the circuit breaker states. **What does it convert, and which failure mode does it fix?**
7. What are bulkheads, and where does the name come from?
8. Give an example of graceful degradation. Why does it signal product thinking?
9. Why is load shedding correct rather than defeatist?
10. ⭐ **Chaos engineering vs deterministic simulation** — what does the latter give you that the former
    can't?
11. What is metastable failure, and why doesn't restarting fix it?
12. What's gray failure, and why is it the hardest to catch?

**Try it now:**
- Take any service you've written and **grep for HTTP calls without an explicit timeout.** You will find
  some. That's a real, live cascading-failure risk in your own code.
- ⭐ **Write your DST pitch** in 60 seconds: what deterministic simulation is, why chaos engineering is
  weaker, and the seed-99 split-brain as proof. **This is the strongest resilience answer you own** — most
  candidates have read about Chaos Monkey; you built the better version.

---

### What's next
→ **09 · Observability & Operations** — you can't fix what you can't see, and the difference between
monitoring and observability.

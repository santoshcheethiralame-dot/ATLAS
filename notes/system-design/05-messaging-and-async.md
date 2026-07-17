# 05 · Messaging & Async

> **Read top to bottom.** The single most useful architectural move after caching: **get slow work off the
> request path.** This note covers queues, the log as an abstraction, and the delivery-guarantee question
> that trips up almost everyone (§4 — "exactly once" is mostly a lie).

---

## 1. The core move

A user uploads a video. Synchronously, the request handler would: save the file, transcode to five
resolutions, generate thumbnails, run moderation, notify followers, update search. **That's four minutes.
The HTTP request times out at 30 seconds.**

**The async version:**
```
   POST /upload → save the file → PUSH A JOB onto a queue → return 202 Accepted   (200ms)
                                        │
                                        ▼
                          [ workers ] ── pull jobs, transcode, notify, index...
```
The user gets an instant response and a "processing" state. The work still happens — just not while they
wait.

⭐ **The question to ask of every step in a request handler: "does the user need this to have finished
before I reply?"** Usually: save the data → yes. Everything else → no. **That question is the whole topic.**

**What queues buy you:**
- **Latency** — the request returns immediately.
- **Load levelling** ⭐ — a traffic spike becomes a *longer queue*, not a crashed service. The queue absorbs
  the burst and workers drain it at their own pace. **This is the underrated one.**
- **Decoupling** — the uploader doesn't know or care who consumes the event.
- **Retries** — a failed job goes back on the queue instead of losing the work.
- **Independent scaling** — 3 web servers, 40 transcoding workers. Scale what's actually hot.

**What they cost:** complexity, eventual consistency (the user sees "processing"), harder debugging (the
flow spans services), and a new component to operate.

---

## 2. Queues vs Logs (the distinction people miss)

⭐ **These are different data structures with different semantics, and conflating them is common.**

**A message queue (RabbitMQ, SQS):**
- A message goes to **one** consumer, which **acks** it, and the message is **deleted**.
- The queue is a *work list*. Consumers compete to drain it.
- **Use for: tasks.** "Transcode this video." "Send this email."

**A log (Kafka):**
- ⭐ An **append-only, ordered, replayable** sequence. Consumers track their own **offset**. **Reading does
  not delete.**
- Many independent consumers read the *same* events at their own pace. A new consumer can start from the
  beginning — **replaying history that already happened.**
- **Use for: events.** "UserSignedUp" — and analytics, email, and the recommender all want to know.

> ⭐ **The insight (Kreps' "The Log" essay): the log is the unifying abstraction.** It's the same idea as a
> database's write-ahead log, promoted to a first-class integration point. The log is the **source of
> truth**; every downstream system is a **materialized view** built by replaying it. Databases, caches and
> search indexes all become derived state.
>
> **And you've built this:** tessera's Raft log *is* an append-only, ordered, replicated log, and the KV
> state machine is a materialized view of it. **The "replay the log to rebuild state" idea is your crash
> recovery.** Same concept, different altitude.

**Rule of thumb:** *"Am I dispatching work, or announcing a fact?"* → work = queue, fact = log.

---

## 3. Patterns

- **Fire and forget** — push, don't care. Metrics, logs.
- **Work queue** — N competing workers drain tasks. The default.
- **Pub/Sub** — one publisher, many independent subscribers.
- **Request/reply over a queue** — possible; usually a sign you wanted an RPC.
- **Event sourcing** — ⭐ store the *events*, not the current state. Current state = a fold over the events.
  Gives you a perfect audit log and time travel; costs you query complexity. *(Again: this is tessera's
  Raft-log-plus-state-machine, as an application pattern.)*
- **CQRS** — separate the write model from the read model. Often paired with event sourcing.
- **Outbox pattern** ⭐ — the fix for a real bug (§5).

---

## 4. Delivery guarantees ⭐ ("exactly once" is mostly a lie)

**At most once** — send, don't confirm. Fast; **can lose messages**. Fine for metrics.

**At least once** — retry until acked. ⭐ **The realistic default.** Never loses a message, but **can
deliver duplicates** — because the ack itself can be lost after the work was done. The worker did the job;
you just don't know it.

**Exactly once** — ⚠️ **strictly impossible as a pure delivery guarantee in a distributed system.** A
network can always fail after the work and before the ack, and no protocol can distinguish "it didn't
happen" from "it happened and the confirmation was lost."

> ⭐ **So what do people mean by "exactly once"?** They mean **at-least-once delivery + idempotent
> processing.** The message may arrive five times; processing it five times has the same effect as once.
> **The duplicate is tolerated, not prevented.** (Kafka's "exactly-once semantics" is real but narrower than
> the marketing: it covers atomic read-process-write *within* Kafka, not your side effects.)
>
> **Saying this in an interview is a strong signal** — it's a common misconception, and the correct answer
> is more interesting than the wrong one.

**How to be idempotent** — the practical menu:
- **Idempotency key** — the client sends a unique ID; you record processed IDs and skip repeats. (Stripe's
  model.)
- **Natural idempotence** — `SET status = 'paid'` is safely repeatable. `balance = balance + 10` is not.
- **Upsert** on a unique key rather than insert.
- **Conditional writes** — "update only if version = 7" (compare-and-swap).

**Also essential:**
- **Dead letter queue (DLQ)** — after N failed attempts, park the message somewhere for a human. ⚠️
  **Without a DLQ, one poison message retries forever and blocks the queue.**
- **Ordering** — most queues **don't guarantee it globally.** Kafka guarantees order *within a partition* —
  which is why you partition by `user_id` when a user's events must stay ordered. **This is a design
  decision, not a default.**

---

## 5. The bug everyone hits: dual writes ⭐

You want to save an order **and** publish an `OrderPlaced` event:
```python
db.save(order)          # ✅ succeeds
queue.publish(event)    # ❌ crashes here
# → the order exists, but nothing downstream ever hears about it. Silently inconsistent, forever.
```
**Two systems, no shared transaction.** You cannot make these atomic — that's the dual-write problem, and
it's everywhere.

⭐ **The fix — the Outbox pattern:**
```python
with db.transaction():
    db.save(order)
    db.save_to_outbox(event)      # ← same DB, SAME transaction → atomic ✅
# a separate poller/CDC reads the outbox table and publishes to the queue, then marks it sent.
```
You've reduced two-system atomicity to **one-database atomicity**, which the database already solves. The
publish becomes at-least-once (the poller may double-send) — which is fine, because §4 told you consumers
are idempotent anyway.

**Knowing the outbox pattern by name is a genuine seniority marker.** It's the kind of thing you only learn
by having been burned.

---

## 6. Code

```python
# Producer: outbox pattern — atomic with the business write
def place_order(order):
    with db.transaction():
        db.orders.insert(order)
        db.outbox.insert({                       # same transaction → can't diverge
            "id": uuid4(), "topic": "orders",
            "payload": {"order_id": order.id, "user_id": order.user_id},
        })
    return 202                                    # respond immediately

# A separate poller drains the outbox → queue (at-least-once; duplicates possible, and fine)

# Consumer: at-least-once + idempotent = "effectively exactly once"
def handle(msg):
    if db.processed.exists(msg.id):               # ⭐ idempotency key
        return ack(msg)                           # already did this. Ack and move on.
    try:
        with db.transaction():
            do_the_work(msg.payload)
            db.processed.insert(msg.id)           # mark processed IN THE SAME transaction
        ack(msg)
    except Exception:
        if msg.attempts >= 5:
            dead_letter(msg)                      # ⚠️ or it retries forever and blocks the queue
        else:
            nack(msg, retry_after=backoff_with_jitter(msg.attempts))
```

---

## 7. Key Takeaways

- ⭐ **Ask of every step: "does the user need this finished before I reply?"** Everything else goes async.
- Queues buy **latency**, ⭐ **load levelling** (a spike becomes a longer queue, not an outage),
  **decoupling**, **retries**, and **independent scaling** — at the cost of complexity and eventual
  consistency.
- ⭐ **Queue ≠ log.** A **queue** delivers a task to one consumer and deletes it (*dispatching work*). A
  **log** is append-only, ordered, replayable, with per-consumer offsets (*announcing facts*). **The log is
  the unifying abstraction** — the source of truth, with every downstream store as a materialized view.
  *(This is tessera's Raft log + state machine, one level up.)*
- ⭐ **"Exactly once" delivery is impossible** — the ack can always be lost. What people mean is
  **at-least-once delivery + idempotent processing**: duplicates are *tolerated*, not prevented. Idempotency
  via **idempotency keys**, naturally-idempotent writes, upserts, or conditional writes.
- ⚠️ **Always have a DLQ** — otherwise a poison message blocks the queue forever. **Ordering is per-partition
  (Kafka), not global** — partition by the key whose order matters.
- ⭐ **Dual writes are a real bug**: DB write succeeds, publish crashes → silent permanent inconsistency. The
  **Outbox pattern** fixes it by writing the event to the *same database in the same transaction*, then
  publishing from there — reducing two-system atomicity to one-database atomicity.

---

## 8. Check Your Understanding

1. What's the one question to ask of every step in a request handler?
2. Name five things a queue buys you. Which is the underrated one, and why?
3. **Queue vs log** — what happens to a message after it's read, in each? Give a use case for each.
4. What does "the log is the unifying abstraction" mean? How is it the same idea as a database WAL — and as
   tessera's Raft log?
5. Why is exactly-once delivery impossible? Be precise about *where* the failure occurs.
6. So what do people actually mean by "exactly once"? What's the two-part recipe?
7. Which is idempotent: `SET balance = 90` or `balance = balance - 10`? Why does that distinction matter for
   retries?
8. What happens without a DLQ?
9. Kafka "guarantees ordering" — with what crucial qualifier? What does that imply for how you partition?
10. **Explain the dual-write problem and the outbox pattern.** Why does the outbox actually solve it, and
    what does it trade?

**Try it hands-on:**
- Take a slow endpoint and move the non-essential work to a queue. Measure the response time before/after.
- **Then break it on purpose:** make the consumer crash *after* doing the work but *before* acking. Watch the
  message redeliver and the work happen twice. **Now add an idempotency key and watch it become safe.**
  That's §4, felt in ten minutes.

---

### What's next
→ **06 · Consistency, CAP & Consensus** — the theory half, and the one where you've already built the hard
part.

# 10 · Case Studies

> **The finale — read top to bottom.** Topics 01–09 gave you the pieces. This note assembles them on real
> problems, then does something no other note in ATLAS can: **treats your own project as the worked
> example.** §4 is the most useful section in this track for you specifically.

---

## 1. Case A: URL shortener (the warm-up)

Deceptively simple, and a great demonstration that **estimation dictates design.**

**Requirements:** `POST /shorten` → short code; `GET /{code}` → 301 redirect. 100M new URLs/month.

**Estimate:**
```
   100M writes/month ÷ 2.6M sec  ≈ 40 writes/sec        ← trivially small
   read:write ~100:1              ≈ 4,000 reads/sec      ← still small!
   100M × 500 bytes × 5 years     ≈ 300 GB               ← fits on ONE disk
```
⭐ **Say what the numbers mean:** *"40 writes/sec and 300GB — this fits comfortably on a single Postgres
instance. I don't need to shard, and I'd be suspicious of any design that does."* **Refusing to
over-engineer is the answer here**, and interviewers are watching for it.

**The actual interesting bit — generating the code:**
- ❌ **Hash the URL (MD5, take 7 chars)** — collisions, and you must check the DB every time.
- ❌ **Random 7 chars** — must check for collisions.
- ✅ ⭐ **A counter, base62-encoded.** Monotonic, collision-free *by construction*, 62⁷ ≈ 3.5 trillion codes.
- **But a single counter is a SPOF/bottleneck** → **ranges**: each app server claims a block of 10,000 IDs
  from a coordinator (or use a **Snowflake ID**: timestamp + machine ID + sequence — no coordination at all).
  ⭐ **This is topic 06's "avoid coordination rather than optimise it."**

**Then:** cache-aside on `code → URL` (topic 03) — reads are 100:1 and the data is immutable, so the cache
hit rate approaches 100%. **Immutable data is the easiest thing in the world to cache** — no invalidation
(topic 03's hard half just vanishes).

---

## 2. Case B: Twitter timeline (the classic)

Topic 01 gave the punchline; here's the full walk.

**Estimate:** 100M DAU, ~5K writes/sec peak, ~230K reads/sec. ⭐ **Reads are the problem.**

**Design:**
```
   POST /tweet → append to tweets DB → enqueue fanout job → 202     (fast path)
                                            │
                                            ▼
                                   [ fanout workers ]  push tweet ID into each
                                            │          follower's timeline cache
                                            ▼
                                   Redis: timeline:{user} = list of tweet IDs

   GET /timeline → read the Redis list → hydrate tweets → return    (one cache read!)
```
- **Fan-out on write** (topic 01): do the work on the *rare* operation. Reads become a single list read.
- ⭐ **The celebrity hybrid:** 100M followers = 100M writes = the system stalls. So **don't fan out for
  celebrities** — merge their tweets at read time for the handful of followers who ask. **This is topic 02's
  hot-key problem, and the fix is the same shape: special-case the head of the distribution.**
- **Async** (topic 05): the fanout is a queue job. A spike becomes a longer queue, not an outage.
- **Consistency** (topic 06): eventual is fine. *"A tweet appearing 2 seconds late is invisible to users, and
  that answer buys me the entire async architecture."* **Ask about acceptable staleness — it's usually
  generous, and it's where the design freedom comes from.**
- **Storage** (topic 04): tweets in a sharded store by `user_id`; timelines in Redis; media in S3, never the
  DB.

---

## 3. Case C: Chat (WhatsApp-shaped)

Chosen because it **breaks the request/response mould** — and that's the lesson.

- ⭐ **The realisation: HTTP polling doesn't work.** 100M users polling every 2s = 50M req/sec of mostly
  "nothing new." **You need the server to push** → **WebSockets** (persistent connections).
- **Which changes everything:** connections are **stateful** and **long-lived**. ⚠️ This directly violates
  topic 02's statelessness rule — so you push the state into a **connection registry** (`user → which
  gateway box holds their socket`), keeping the *routing* decision in shared state even though the socket
  itself can't move.
- **Delivery** (topic 05): messages need **at-least-once + idempotent** (dedupe by client-generated message
  ID). That's how you get the "sent / delivered / read" ticks — each is an ack at a different stage.
- **Offline users:** the message goes to a durable queue and is delivered on reconnect. **The queue *is* the
  inbox.**
- **Ordering** (topic 05): per-conversation ordering matters, global doesn't → **partition by
  conversation_id.**
- **Storage:** wide-column (topic 04) — massive writes, and the query pattern is fixed and known
  (`messages by conversation, ordered by time`). **That's exactly what Cassandra is for.**

---

## 4. ⭐ Case D: tessera — the one you built

**This is the section that matters.** You have something almost no candidate has: **a distributed system you
built from scratch, that you can draw from memory and defend to any depth.** The only thing missing is
having *rehearsed* presenting it. Do that.

**The pitch (30 seconds):**
> *"tessera is a distributed, sharded, replicated key-value store on a from-scratch storage engine — pure
> Rust, standard library only, no external crates. LSM storage engine, Raft per shard, a coordinator with a
> routing client on top. Roughly the CockroachDB/TiKV shape, scaled down. The interesting part isn't the
> Raft — it's the deterministic simulation testing."*

**Map it to this track's vocabulary** (topic 01's translation table, completed):

| Component | The concept | Topic |
|---|---|---|
| LSM engine (memtable, WAL, SSTables, bloom filters, compaction) | write-optimised storage; the B-tree/LSM trade | **04** |
| Raft per shard | single-leader replication, consensus, quorum commit | **06, 07** |
| fsync-before-reply, crash recovery | durability, write-ahead logging | **04** |
| Many Raft groups + coordinator + routing client | sharding, directory-based routing | **07** |
| Leader leases | linearizable reads | **06** |
| Joint consensus | membership changes without downtime | **07** |
| Snapshots + log compaction | bounded state, faster recovery | **05, 07** |
| Pipelined replication (~83k writes/s) | batching, throughput vs latency | **02** |
| Wing–Gong linearizability checker, 1,000 seeds | correctness verification | **06** |
| Deterministic simulator (seeded RNG, virtual clock, injected faults) | ⭐ chaos engineering, made **reproducible** | **08** |
| The seed-99 split-brain (duplicate vote → sub-majority win) | ⭐ quorum overlap, and a real war story | **06, 07** |

**The three things to lead with — because they're what's rare:**
1. ⭐ **Deterministic simulation testing.** *"Chaos engineering finds bugs you can't reproduce. My simulator
   finds them and hands you the seed."* Time, network, disk and scheduling are all injectable; the whole
   cluster runs single-threaded in a seeded world, so any failure interleaving replays exactly. **This is
   the TigerBeetle/FoundationDB approach and it is the most differentiated thing you own.**
2. ⭐ **The seed-99 bug.** A duplicated vote reply let a candidate win with a sub-majority → two leaders in
   one term. The fix: count **distinct** granters, not a tally. **This is the perfect "hardest bug" answer**
   — it demonstrates consensus understanding, testing methodology, and debugging discipline in one story,
   and it's *true*.
3. ⭐ **Same code, real network.** The simulator proves correctness; the server crate runs the *unchanged*
   `Raft<LsmKv<RealDisk>>` over real TCP with real threads and OS timers. **The state-machine/driver split
   is what made both possible** — and that's a genuinely good design decision you can defend.

**Rehearse the questions you *will* get:**
- *"Why Raft over Paxos?"* — understandability, and a real reference implementation to check against.
- *"How do you know it's correct?"* — the linearizability checker + 1,000 seeded chaos schedules.
- *"What would you do differently?"* — have an honest answer. (Reshard-while-serving? Multi-region? Read
  scaling beyond leases?) **The willingness to critique your own work reads as senior.**
- *"How would you scale it?"* — you now have topics 02–09 to answer with.

> **The gap was never knowledge. It was rehearsal and vocabulary.** You have both now.

---

## 5. The pitfalls catalogue

- ⚠️ **Over-engineering** — sharding a 300GB dataset. ⭐ **Refusing to over-engineer is a senior signal.**
- ⚠️ **No estimation** — designing before you know if the problem is reads or writes.
- ⚠️ **Ignoring the read/write ratio** — the single most design-determining number (topic 01).
- ⚠️ **Naming components instead of reasoning** — "I'd use Kafka" without why.
- ⚠️ **No SPOF check** — walk your own diagram, box by box (topic 08).
- ⚠️ **Forgetting hot keys** — the celebrity, the viral item, today's timestamp shard.
- ⚠️ **No timeouts** — the #1 production landmine (topic 08).
- ⚠️ **Cache without invalidation strategy** — or without asking if staleness is fine (topic 03).
- ⚠️ **Sharding by timestamp** — every write hits one shard (topic 07).
- ⚠️ **Blobs in the database** — S3 + a URL (topic 04).
- ⚠️ **Silence** — the format is a conversation.

---

## 6. Key Takeaways

- ⭐ **Estimation dictates design.** URL shortener: 40 writes/sec, 300GB → **one Postgres**. *Refusing to
  shard is the correct answer*, and saying so out loud is a senior signal.
- **Counter + base62 beats hashing** (collision-free by construction); **ID ranges or Snowflake IDs** remove
  the counter bottleneck — ⭐ *avoid coordination rather than optimise it.* **Immutable data caches
  perfectly** — invalidation vanishes.
- **Twitter: fan-out on write** (do the work on the rare operation) + ⭐ **the celebrity hybrid** (special-case
  the head of the distribution — same shape as any hot-key fix). **Ask about acceptable staleness — the
  answer is usually generous, and it buys you the whole async design.**
- **Chat breaks the mould:** polling can't work → **WebSockets** → ⚠️ **stateful long-lived connections**,
  handled with a **connection registry**; at-least-once + dedupe gives you the delivery ticks; partition by
  conversation.
- ⭐ **tessera is your worked example.** It *is* LSM storage, consensus, quorums, sharding, durability, and
  reproducible chaos. **Lead with: deterministic simulation testing, the seed-99 split-brain, and the
  state-machine/driver split.** The gap was never knowledge — **it was rehearsal and vocabulary.**
- **Recite the pitfalls**, especially: **over-engineering, no estimation, no timeouts, hot keys, silence.**

---

## 7. Check Your Understanding

1. URL shortener: do the estimate. **What's the correct architectural conclusion, and why is that answer
   brave rather than lazy?**
2. Why is a base62 counter better than hashing? What's the bottleneck, and two ways to remove it?
3. Why is a URL shortener's cache almost perfect? Which hard problem disappears?
4. Twitter: why fan-out on write? State the general principle in one line.
5. What's the celebrity problem, the hybrid fix, and which earlier topic is it the same shape as?
6. Why can't chat use HTTP polling? What does that force, and which rule does it break?
7. How do "sent / delivered / read" ticks map to delivery guarantees?
8. ⭐ **Give your tessera pitch in 30 seconds.** Then map five of its components to this track's vocabulary.
9. ⭐ **Tell the seed-99 story in 90 seconds.** Why is it the best "hardest bug" answer you have?
10. Recite five pitfalls and the topic each comes from.

**Do this now — it's the highest-value exercise in the track:**
- **Draw tessera on a whiteboard from memory**, labelling every component with this track's vocabulary
  (§4's table). Time yourself: 5 minutes.
- **Rehearse the three leads out loud** — DST, seed 99, the state-machine/driver split. Record yourself.
  Listen back. You'll hear the jargon-without-translation and the rambling; fix those.
- Then run `/mock-interview` on tessera and let it grill you. **Reading a story pack is studying; being
  grilled is practice.**

---

## 🎓 System Design & Distributed Systems — Complete!

**the interview → scaling → caching → databases → messaging → consistency/CAP/consensus → replication &
sharding → resilience → observability → case studies.**

The threads that tie it together:
1. ⭐ **Reason from numbers, don't recite patterns.** The estimate tells you whether the problem is reads or
   writes, and *that* tells you the design. 40 writes/sec doesn't need Kafka.
2. ⭐ **Everything is a trade-off, and saying it out loud is the entire rubric.** Cache = speed for
   staleness. Async = latency for complexity. Sharding = scale for joins. Consensus = correctness for
   round-trips.
3. ⭐ **You can't tell slow from dead.** CAP, consensus, failover, timeouts, circuit breakers — all of it
   descends from that one impossibility.
4. ⭐ **Avoid coordination rather than optimise it.** Single-writer partitioning, CRDTs, idempotence,
   Snowflake IDs, immutable data. The cheapest distributed problem is the one you didn't create.
5. ⭐ **Scale up before you scale out; cache before you shard.** Complexity must be *earned*.
6. ⭐ **Design for failure, because at scale something is always broken** — and a **slow** dependency is worse
   than a dead one.

→ **And the meta-point:** you built one of these. The rest of this track was teaching you what to *call* the
things you already made.

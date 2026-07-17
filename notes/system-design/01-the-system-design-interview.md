# 01 · The System Design Interview

> **Start here, read top to bottom.** This is the format that gates senior roles — and per your own
> reading, the most AI-resistant skill going. A model can write a function; it can't sit in a room and
> defend a trade-off against a skeptical staff engineer.
>
> **You have an unfair advantage here and should know it:** you built **tessera** — Raft, an LSM engine,
> deterministic simulation testing, from scratch. Most candidates saying "distributed systems" have used
> Kafka. Everything in this track is naming things you have *already built*. Read it as vocabulary
> acquisition, not education.

---

## 1. What's being tested

The prompt is deliberately enormous — *"design Twitter"* — and there is **no right answer.** What's
actually assessed:

- **Can you scope an open problem?** (Do you ask, or do you start naming databases?)
- **Do you know the components and their trade-offs?** (Not "use Redis" — *why* Redis, and what it costs.)
- **Can you reason from numbers?** (100M users × 10 tweets/day = *what* write QPS? Does that fit on one box?)
- **Do you know what breaks?** (Failure, partitions, hot keys, thundering herds.)
- **Can you communicate?** (Can a peer follow your diagram without you narrating it?)

> **The reframe: it's a design review with a colleague, not an exam.** Silence is failure. A monologue is
> failure. **Thinking out loud and checking in** is the format.

**The #1 mistake:** jumping to components. *"I'd use Kafka and Cassandra and—"* before knowing the read/write
ratio. That reads as someone who has memorized a stack, not designed a system.

---

## 2. The framework (say it out loud at the start)

```
   1. REQUIREMENTS      (5-8 min)  functional + non-functional. DO NOT SKIP.
   2. ESTIMATION        (5 min)    scale the numbers. They dictate the design.
   3. API + DATA MODEL  (5 min)    what are the actual operations and entities?
   4. HIGH-LEVEL DESIGN (10 min)   draw the boxes end to end.
   5. DEEP DIVE         (15 min)   go deep where invited. Trade-offs everywhere.
   6. BOTTLENECKS       (5-8 min)  what breaks, what you'd monitor, what's next.
```
Announcing the structure buys you a map and signals seniority in ten seconds.

### Step 1 — Requirements
**Functional** — what does it *do*? Force scope: *"Twitter is huge. Shall I focus on posting a tweet and
loading a home timeline, and skip DMs and search?"* **Narrowing the scope yourself is a senior move**, not a
dodge.

**Non-functional** — the ones that actually determine the architecture:
- **Scale:** users? DAU? requests/sec?
- ⭐ **Read/write ratio?** *(Twitter is ~100:1 read-heavy. This single number changes everything — §4.)*
- **Latency:** 100ms or 2s?
- **Consistency:** must a tweet appear instantly for everyone, or is a few seconds' lag fine?
  **Almost always "lag is fine"** — and that answer buys you the entire menu of caching and async.
- **Availability:** what's the cost of downtime?

### Step 2 — Estimation (do this out loud)
Not because the number matters — because **the order of magnitude decides the design.**
```
   100M DAU × 2 tweets/day  = 200M writes/day ÷ 86,400 ≈ 2.3K writes/sec  (peak ~5K)
   100:1 read ratio                                     ≈ 230K reads/sec   ← the real problem
   200M tweets × 300 bytes  = 60 GB/day → ~22 TB/year   → sharding is forced
```
**Then say what it means:** *"5K writes/sec is nothing — one Postgres box does that. 230K reads/sec is the
actual problem, so the design is really about read scaling: caching and fanout."* ⭐ **That sentence is
the whole interview in miniature** — you derived the problem instead of guessing it.

**Numbers worth memorising:** 86,400 sec/day · 1M sec/day ≈ 12 days · memory read ~100ns · SSD ~100µs ·
network round-trip within a datacenter ~0.5ms · cross-continent ~150ms. **A disk seek is ~10,000× a memory
read.** That ratio is why caches exist.

### Step 3 — API & data model
A few endpoints (`POST /tweet`, `GET /timeline?cursor=`) and the core entities. Keeps everyone concrete.
**Mention the cursor** — offset pagination breaks on a live feed; cursors don't.

### Step 4 — High-level design
**Draw the boxes.** Client → LB → app servers (stateless!) → cache → DB, plus a queue for async work.
Then: *"Let me go deep on the timeline — that's where the interesting problem is. Where would you like me
to focus?"* and let them steer.

### Step 5 — Deep dive
Topics 02–09. **State the trade-off at every choice.** Every one is a point.

### Step 6 — Bottlenecks
Reserve time. **Single points of failure · hot keys/celebrities · thundering herd · what you'd monitor ·
what you'd build first vs later.** Naming these unprompted is what "senior" sounds like.

---

## 3. The vocabulary you're missing (not the knowledge)

⭐ **Read this section as a translation table for things you already built.**

| You built, in tessera | The interview calls it |
|---|---|
| Raft, leader election, log replication | **consensus**, **leader-based replication** |
| Your LSM engine (memtable → SSTable → compaction) | **LSM-tree storage** (vs B-tree) — the write-optimised family |
| Sharding across many Raft groups + a coordinator | **partitioning/sharding**, **shard routing** |
| fsync-before-reply, crash recovery from disk | **durability**, **write-ahead logging** |
| Deterministic simulation, seeded fault injection | **chaos engineering**, done *reproducibly* |
| The split-brain your fuzz found on seed 99 | **split-brain**, **quorum correctness** |
| Leader leases for local reads | **linearizable reads** |

**When someone asks "have you worked with distributed systems?", the answer is not "yes, I've used
Kafka."** It's: *"I implemented Raft from scratch with a deterministic simulator, and it caught a real
split-brain where a duplicated vote let a candidate win a sub-majority."* **That is a different
conversation.** The rest of this track just makes sure you have the words for everything else.

---

## 4. The one worked example to hold: Twitter's timeline

The canonical problem, because its answer is genuinely non-obvious.

**The naive read (fan-out on read):** when Alice opens her timeline, query every account she follows, merge,
sort. ✅ Cheap writes. ❌ **Brutal reads** — 230K/sec × a merge across hundreds of accounts. Dead.

**Fan-out on write:** when Bob tweets, **push it into the precomputed timeline cache of every follower.**
Reading is then a single cache lookup. ✅ **Reads become trivial** (which is what we established is the real
problem). ❌ Writes get expensive — a tweet costs *N* writes.

**And that's the right trade**, because reads outnumber writes 100:1. *Do the work on the rare operation, not
the common one.*

⭐ **Then the twist that makes it a real answer — the celebrity problem.** Someone with 100M followers
tweets → 100M cache writes → the system stalls. **The fix is a hybrid:** fan-out on write for normal users;
for celebrities, *don't* fan out — merge their tweets in at read time for the few followers who want them.

> **Saying that hybrid unprompted is the single highest-value thing you can produce in a Twitter design.**
> It shows you know the general solution *and* the case where it breaks — which is exactly the difference
> between reciting and designing.

---

## 5. The rubric

| Junior | Senior |
|---|---|
| names components first | clarifies requirements first |
| "I'd use Kafka" | "reads are 100:1, so the problem is read scaling — here's why that means fan-out on write" |
| ignores numbers | derives the bottleneck from the estimate |
| one design | states the trade-off at every choice |
| perfect architecture | **MVP first**, then the scaling roadmap |
| silent | thinks out loud, invites steering |
| no failure talk | names hot keys, SPOFs, thundering herd unprompted |

---

## 6. Key Takeaways

- No right answer — you're tested on **scoping, trade-offs, reasoning from numbers, failure awareness, and
  communication.** It's a **design review, not an exam.**
- **#1 mistake: naming components before knowing the requirements.**
- **Framework: REQUIREMENTS → ESTIMATION → API/DATA → HIGH-LEVEL → DEEP DIVE → BOTTLENECKS.** Announce it.
- ⭐ **The read/write ratio is the single most design-determining number.** Estimate out loud, then *say what
  the number means* — deriving the bottleneck beats guessing the answer.
- ⭐ **You have the knowledge and lack the vocabulary.** tessera *is* consensus, LSM storage, sharding,
  durability, and chaos engineering. Learn the words; you already did the work.
- **Twitter's timeline is the example to hold:** fan-out on write (do the work on the *rare* operation) +
  **the celebrity hybrid.**
- **Say the trade-off, every time.** That is the rubric.

---

## 7. Check Your Understanding

1. Why is there no right answer, and what's actually being graded?
2. Name the six steps and their timings. Why announce the structure?
3. Why is the read/write ratio the most important number you can ask for?
4. 100M DAU, 2 posts/day, 100:1 reads. Compute writes/sec and reads/sec. **Which is the real problem, and
   what does that imply about the design?**
5. Roughly: memory read vs SSD vs same-datacenter round-trip vs cross-continent? Why does the memory/disk
   ratio explain caching?
6. Explain fan-out on read vs fan-out on write. Why is fan-out on write correct for Twitter?
7. What's the celebrity problem, and what's the hybrid fix? Why does naming it score so highly?
8. Translate into interview vocabulary: "I implemented leader election and log replication with a seeded
   fault injector."

**Try it now:**
- Set a 45-minute timer and design a **URL shortener** out loud. Force the first 8 minutes to be
  requirements + estimation only. Notice how the estimate (reads ≫ writes, tiny payloads) hands you the
  design.
- Then write your **tessera elevator pitch** — 30 seconds, using the §3 vocabulary. You will use it in a real
  interview.

---

### What's next
→ **02 · Scaling Fundamentals** — the moves you make when one box isn't enough, and the fallacies that bite
everyone who forgets the network exists.

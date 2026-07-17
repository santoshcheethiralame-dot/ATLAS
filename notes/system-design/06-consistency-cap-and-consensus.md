# 06 · Consistency, CAP & Consensus

> **Read top to bottom.** The theory half of distributed systems — and the note where you have the biggest
> advantage in the room.
>
> ⭐ **You implemented Raft.** Leader election, log replication, snapshots, joint-consensus membership
> changes, leader leases for linearizable reads — and a deterministic simulator that found a real
> split-brain. **This note is almost entirely vocabulary for things you have already built and debugged.**
> The one genuinely new thing is that **CAP is widely misused**, including by interviewers (§2).

---

## 1. Why any of this exists

One machine is easy: there's one copy of the data, one order of events, one truth.

**Replicate it and truth becomes plural.** Two copies can disagree. A network can split them so neither
knows if the other is dead or merely unreachable. **Every idea in this note exists because of that one
problem.**

⭐ **And the root cause is that you cannot distinguish "slow" from "dead."** A node that hasn't replied in
5 seconds might be crashed, or overloaded, or on the far side of a partition happily serving traffic. **No
timeout can tell you which.** That single impossibility generates everything below.

---

## 2. CAP — and why the usual version is wrong ⭐

**The usual telling:** *"Consistency, Availability, Partition tolerance — pick two."*

**This is wrong, and saying the correct version is a strong signal.**

**Why it's wrong: you don't get to pick P.** Partitions are a fact of networks, not a design choice. You
cannot build a distributed system that opts out of packet loss. So "CA" isn't an option — it's just "a
system that hasn't been partitioned yet."

⭐ **The honest statement: *when a partition occurs*, you must choose between consistency and availability.
The rest of the time — which is ~99.9% of the time — you get both.** CAP is a statement about behaviour
*during* a rare failure, not a permanent architectural label.

**So the real choice, during a partition:**
- **CP** — refuse to serve rather than risk returning stale/divergent data. *(Your minority-side Raft nodes
  reject writes. That's CP, and you built it.)*
- **AP** — keep serving, accept divergence, reconcile later. *(Dynamo, Cassandra.)*

**Two more things worth saying:**
- ⚠️ **"MongoDB is CP" / "Cassandra is AP" is meaningless as stated** — most databases are *tunable*
  (Cassandra's quorum settings move it along the spectrum) and many don't cleanly satisfy either.
  Kleppmann's *"Please stop calling databases CP or AP"* is the reference.
- ⭐ **PACELC** is the more useful framing: *if **P**artitioned, choose **A** or **C**; **E**lse, choose
  **L**atency or **C**onsistency.* **The "else" half is the one that actually shapes your daily design** —
  synchronous replication costs latency on *every* request, not just during failures. CAP only talks about
  the rare case; PACELC talks about the normal one.

> **The interview move:** *"CAP is about the partition case specifically — and since you can't avoid
> partitions, the question is really: during one, do I reject writes or accept divergence? For a payment
> system, reject. For a like counter, diverge and reconcile."* That's a *designed* answer, not a recited one.

---

## 3. The consistency spectrum

"Consistency" means at least three different things. Being precise here is most of the skill.

**Strong / linearizable** ⭐ — the system behaves *as if* there were a single copy. Once a write completes,
every subsequent read sees it. **The gold standard, and the expensive one** (it needs coordination, which
needs round-trips).
> *(You built a linearizability checker — Wing–Gong — and ran 1,000 randomized failure schedules against it.
> "I wrote a linearizability checker" is a sentence approximately nobody else in that interview can say.)*

**Sequential / causal** — operations are seen in a consistent order; causally-related events don't appear
out of order. **Causal consistency is often the sweet spot**: it prevents the genuinely confusing anomalies
(seeing a reply before the message) without full coordination cost.

**Eventual** — if writes stop, replicas converge eventually. Cheap, available, and **weaker than people
realise**: "eventually" has no bound, and read-your-own-writes isn't guaranteed. *(Post a comment, refresh,
it's gone — that's eventual consistency meeting a user.)*

**The practical middle — "session guarantees":**
- **Read-your-own-writes** — you see your own updates. ⭐ **The one users actually notice.** Usually solved
  by routing a user's reads to the primary (or to the replica that has their write) for a few seconds.
- **Monotonic reads** — you never see time go backwards (read a value, then read an *older* one from a
  laggier replica).

> ⭐ **The design question isn't "strong or eventual?" — it's "who notices, and what does it cost them?"**
> A stale like count: nobody cares. A stale bank balance: lawsuits. **Per-operation, not per-system.**

---

## 4. Consensus — getting N machines to agree

**The problem:** several nodes must agree on one value (or one order of events), despite crashes and
partitions.

**Why it's hard:** §1 — you can't tell slow from dead. **FLP impossibility** proves that in a fully
asynchronous network, no deterministic algorithm can guarantee consensus with even one faulty node. Real
systems dodge this with timeouts (a partial-synchrony assumption) — which is why every consensus algorithm
has election timeouts in it.

⭐ **Quorums are the mechanism.** Require a **majority** (`⌊N/2⌋ + 1`) to agree. Any two majorities
**must overlap in at least one node**, so two conflicting decisions can't both achieve one. *That overlap
is the whole trick* — it's why split-brain is preventable at all, and why `N=3` tolerates 1 failure and
`N=5` tolerates 2.

**Raft** — the understandable one. Elect a **leader**; the leader appends to a replicated **log**; an entry
**commits** once a majority has it. Terms, election timeouts, log matching.
> ⭐ **This is your bread and butter.** And you have a war story most people don't: *"my seeded fuzzer found a
> split-brain where a duplicated vote reply let a candidate win with a sub-majority — the fix was counting
> distinct granters, not a tally."* **That single anecdote demonstrates more distributed-systems
> understanding than any amount of terminology.** Have it ready.

**Paxos** — the original; correct, notoriously hard to follow. **Multi-Paxos** ≈ Raft in spirit.

**Where consensus actually shows up:** leader election, distributed locks, config/metadata stores
(**etcd, ZooKeeper, Consul** — all Raft/ZAB under the hood), and anything needing a total order.

⚠️ **And the design lesson: consensus is expensive — avoid it where you can.** Every decision costs a
majority round-trip. Real systems use it for the *small, critical* metadata (who's the leader, what's the
shard map) and keep it off the hot data path. **Knowing when *not* to reach for consensus is the senior
move.**

---

## 5. When you don't need consensus

- **Idempotent operations** — retry freely, no coordination (topic 05).
- **CRDTs** ⭐ — data structures mathematically designed to merge without conflict (counters, sets,
  collaborative text). Concurrent edits converge automatically. **This is how Figma multiplayer and Google
  Docs-style editing work** — no consensus, no locks, just types that can't conflict.
- **Last-write-wins** — simple, and ⚠️ **silently loses data**. Fine for a cache; not for anything that
  matters. (And it needs synchronised clocks, which you don't have.)
- **Version vectors** — *detect* conflicts and hand them to the application (Dynamo's approach).
- **Single-writer partitioning** — ⭐ **the cheapest trick in the book:** shard so each key has exactly one
  writer, and you've eliminated the conflict rather than resolving it. **Avoiding coordination beats
  optimising it.**

---

## 6. Time, and why clocks lie

- ⚠️ **Wall clocks are not monotonic** — NTP adjusts them; they can jump *backwards*. **Never measure a
  duration with a wall clock** (use a monotonic clock).
- **Clock skew between machines is real** (milliseconds, sometimes worse) — which is exactly why
  **last-write-wins by timestamp silently loses writes**.
- **Logical clocks** (Lamport timestamps, vector clocks) capture *causality* without trusting wall time.
  **This is the right tool for "what happened before what."**
- **Spanner** famously spent money on the problem: atomic clocks + GPS give a *bounded uncertainty*
  (TrueTime), and it simply **waits out the uncertainty** before committing. Buying physics to get
  consistency.

---

## 7. Key Takeaways

- ⭐ **The root problem: you cannot distinguish "slow" from "dead."** Everything here descends from that.
- ⭐ **CAP's "pick two" is wrong — you don't get to pick P.** The honest version: **during a partition**,
  choose consistency *or* availability; the rest of the time you have both. **PACELC** is more useful —
  because the *else* clause (latency vs consistency in normal operation) is what shapes daily design.
  ⚠️ Labelling databases "CP" or "AP" is mostly meaningless — they're tunable.
- **Consistency is a spectrum:** **linearizable** (as-if-one-copy; expensive) → **causal** (often the sweet
  spot) → **eventual** (cheap, weaker than people think). ⭐ **Read-your-own-writes is the one users
  actually notice.** The real question is **per-operation: who notices, and what does it cost them?**
- ⭐ **Quorums work because any two majorities overlap** — that overlap is why split-brain is preventable.
  **Raft** = leader + replicated log + majority commit. **FLP** says consensus is impossible in a fully
  async network — hence timeouts.
- ⚠️ **Consensus is expensive — keep it off the hot path.** Use it for small critical metadata (etcd,
  ZooKeeper); **knowing when *not* to use it is the senior move.**
- **Avoid coordination instead of optimising it:** idempotence · **CRDTs** (merge by construction — Figma,
  collaborative editing) · version vectors · ⭐ **single-writer partitioning** (eliminate the conflict).
  ⚠️ **Last-write-wins silently loses data** and trusts clocks you shouldn't.
- ⚠️ **Clocks lie** — wall clocks jump backwards; skew is real. Use **monotonic clocks** for durations and
  **logical clocks** for causality.

---

## 8. Check Your Understanding

1. What single impossibility generates every problem in this note?
2. **Why is "CAP: pick two" wrong?** State the correct version. Why is "CA" not a real option?
3. What is PACELC, and why is its "else" clause more relevant to daily design than CAP?
4. Why is "Cassandra is AP" a sloppy statement?
5. Define linearizable, causal, and eventual consistency. Which is the sweet spot and why?
6. What is read-your-own-writes, why do users notice it specifically, and how is it usually fixed?
7. ⭐ **Why do quorums prevent split-brain?** (The one-sentence reason.) How many failures does N=5
   tolerate?
8. What does FLP prove, and how do real systems get around it?
9. Why should consensus be kept off the hot data path? What should it be used for instead?
10. What's a CRDT, and what does it let you avoid? Where have you seen one in the wild?
11. Why does last-write-wins lose data? What two assumptions is it making that are false?
12. Why must you never time a duration with a wall clock?

**Try it now (this one is for you specifically):**
- **Write your tessera consensus story in 90 seconds**, out loud: the split-brain the fuzzer found on seed
  99, why a duplicated vote reply broke the majority count, and the fix. Then a second version in 30
  seconds. **You will be asked "tell me about a hard bug" and this is the best answer you own** — it
  demonstrates consensus, testing methodology, and debugging in one story.
- Re-read the Raft paper as an *interview asset* rather than an implementation guide. Different reading,
  same paper.

---

### What's next
→ **07 · Replication & Sharding** — the two mechanics for surviving load and failure, and the trade-offs
that come with each.

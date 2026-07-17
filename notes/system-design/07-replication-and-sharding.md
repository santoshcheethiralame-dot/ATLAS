# 07 · Replication & Sharding

> **Read top to bottom.** Two mechanics that sound similar and solve completely different problems. Getting
> the distinction crisp is worth a lot — people conflate them constantly.
>
> ⭐ **You built both**: tessera replicates each shard with Raft and splits the keyspace across many Raft
> groups behind a coordinator. That's the CockroachDB/TiKV shape. This note names it.

---

## 1. The distinction (get this exactly right)

```
   REPLICATION           same data, many copies       → survive failure, scale READS
   SHARDING (partitioning) different data, many nodes  → scale WRITES and STORAGE
```

- **Replication** answers: *"what if a machine dies?"* and *"how do I serve 200K reads/sec?"*
- **Sharding** answers: *"my data doesn't fit on one machine"* and *"my writes don't fit on one machine."*

⭐ **They're orthogonal, and real systems do both**: shard the keyspace, then replicate each shard. *(Exactly
tessera: many Raft groups, one per shard, each replicated across nodes.)*

**The order matters:** **replicate first, shard last** (topic 02's ladder). Replication is nearly free and
buys you availability + read scaling. Sharding is a one-way door that changes how you query everything.

---

## 2. Replication topologies

**Single-leader (primary/replica)** — ⭐ **the default and usually correct.**
- All writes go to the leader; reads can go to any replica.
- ✅ No write conflicts *by construction* (one writer = no concurrent disagreement). Simple.
- ❌ The leader is a write bottleneck and a failover event waiting to happen.
- **This is Postgres, MySQL, MongoDB, and Raft** — *(and tessera)*.

**Multi-leader** — writes accepted at several nodes (e.g. one per region).
- ✅ Low write latency everywhere; survives a region outage.
- ⚠️ **Write conflicts are now possible and you must resolve them** (topic 06: LWW loses data, CRDTs merge,
  or ask the app). **Genuinely hard — avoid unless you have a real reason** (multi-region writes, offline
  clients).

**Leaderless (Dynamo-style)** — any node takes any write; **quorums** do the work.
- ⭐ **The R + W > N rule:** with N replicas, if you write to W and read from R such that **R + W > N**, the
  read and write sets **must overlap**, so a read is guaranteed to see the latest write. *(Same overlap trick
  as consensus quorums, topic 06.)* `N=3, W=2, R=2` is the classic.
- **Tunable:** W=1 → fast writes, weak reads. W=N → slow writes, strong reads.
- ❌ Needs conflict resolution (version vectors), read-repair, hinted handoff.
- **This is Cassandra and DynamoDB.**

---

## 3. Sync vs async replication (the trade that actually bites)

**Synchronous** — the leader waits for replicas to confirm before acking the client.
- ✅ **No data loss on failover** — the replica definitely has it.
- ❌ ⚠️ **Every write pays the slowest replica's latency**, and if a replica is down, **writes stall.**

**Asynchronous** — the leader acks immediately, replicates in the background.
- ✅ Fast; a slow replica doesn't hurt you.
- ❌ ⚠️ **Failover loses the un-replicated tail.** Acked writes vanish.

**Semi-synchronous** — wait for *one* replica (or a quorum). ⭐ **The usual compromise, and what Raft does**:
commit once a majority has it — fast enough, and no committed write is ever lost.

> ⭐ **This is PACELC's "else" clause made concrete** (topic 06): in normal operation, you're trading
> **latency vs consistency** on every single write. CAP never mentions this, and it's the trade you actually
> live with.

**Replication lag** is the async cost, and it produces user-visible weirdness:
- **Read-your-own-writes** violated: post a comment → refresh → it's gone (you hit a lagging replica).
  **Fix:** route a user's reads to the leader for a few seconds after their write.
- **Monotonic reads** violated: refresh twice, see time go backwards. **Fix:** pin a user to one replica.

---

## 4. Failover (where the bodies are buried)

The leader dies. Now what?
1. **Detect** it — ⚠️ but topic 06 said you *can't tell slow from dead*. Timeout too short → you fail over a
   healthy leader. Too long → downtime.
2. **Elect** a new one — consensus (topic 06), or a human.
3. **Reroute** clients.

⚠️ **The failure modes are nasty and worth naming:**
- **Split-brain** — the old leader didn't know it was deposed and keeps accepting writes. **Two leaders, two
  divergent histories.** *(You found this in tessera on seed 99 — and the fix, counting distinct vote
  granters rather than a tally, is exactly the quorum-overlap property from topic 06.)* Real fixes: fencing
  tokens, leases, STONITH.
- **Lost writes** — with async replication, the promoted replica is missing the tail. Those acked writes are
  simply gone.
- **Cascading failure** — the new leader gets the full load cold and falls over too.

---

## 5. Sharding

**Split the data. The question is: split it by what?**

**Hash-based** — `shard = hash(key) % N`.
- ✅ Even distribution.
- ❌ ⚠️ **Kills range queries** (adjacent keys land on different shards), and **changing N remaps
  everything** → ⭐ **use consistent hashing** (topic 03 — same ring, same reason: only ~1/N of keys move).

**Range-based** — shard by key ranges (A–F, G–M...).
- ✅ **Range queries work** — they hit one shard.
- ❌ ⚠️ **Hotspots.** Shard by timestamp and *every* write goes to today's shard while the rest idle. Classic
  self-own.

**Directory-based** — a lookup service maps key → shard. Flexible; the directory is now a SPOF and a
bottleneck. *(tessera's coordinator is this shape.)*

**Geographic** — shard by region. Good for latency and data residency law.

⭐ **The choice of shard key is the single most consequential decision**, and it's effectively permanent.
Ask: *does it distribute evenly?* *does it keep related data together* (so common queries hit **one**
shard)? *will it hotspot?*

**What sharding costs you** — say these out loud, they're why it's last on the ladder:
- ⚠️ **Cross-shard joins**: gone, or agonising.
- ⚠️ **Cross-shard transactions**: need 2PC (slow, blocking) or sagas.
- ⚠️ **Rebalancing**: adding shards means moving data while serving traffic.
- ⚠️ **Hot shards**: the celebrity problem (topic 01) — one key saturates one node.
- **Operational load**: N times the machines, backups, monitoring.

---

## 6. Cross-shard transactions

**Two-Phase Commit (2PC):** a coordinator asks everyone "can you commit?" → if all say yes, "commit."
⚠️ **It's blocking** — if the coordinator dies after "prepare," participants sit locked, indefinitely.
That's why 2PC has a bad reputation and why people avoid distributed transactions.

⭐ **Sagas** — the practical alternative: break the transaction into a sequence of **local** transactions,
each with a **compensating action** to undo it. No global lock; you get *eventual* consistency and must
handle partial failure explicitly.
> Book flight → charge card → reserve hotel. Hotel fails? **Run the compensations**: refund the card, cancel
> the flight. You didn't roll back — you *apologised forward*. That's the mental model, and it's usually the
> right one for cross-service work.

---

## 7. Key Takeaways

- ⭐ **Replication = same data, many copies** (survive failure, scale **reads**). **Sharding = different
  data, many nodes** (scale **writes** and **storage**). Orthogonal — real systems do both. **Replicate
  first, shard last.**
- **Topologies:** **single-leader** (default, no conflicts by construction) · **multi-leader** (⚠️ conflicts
  — avoid without a real reason) · **leaderless/Dynamo** with ⭐ **R + W > N** so the sets overlap.
- ⭐ **Sync vs async is the trade you live with:** sync = no data loss, every write pays the slowest replica;
  async = fast, **failover loses the tail**. **Semi-sync/quorum (Raft) is the compromise.** *This is PACELC's
  "else" clause.*
- **Replication lag** breaks **read-your-own-writes** and **monotonic reads** — fix by routing reads to the
  leader briefly, or pinning a user to a replica.
- ⚠️ **Failover is where the bodies are:** you can't tell slow from dead → **split-brain** (fencing tokens,
  leases) and **lost writes** (async tail).
- ⭐ **The shard key is a near-permanent decision.** Hash = even but no ranges (⭐ use **consistent
  hashing**); range = ranges work but ⚠️ **timestamps hotspot**; directory = flexible but a SPOF. Sharding
  costs you **joins, transactions, rebalancing, hot shards** — hence last on the ladder.
- **Cross-shard:** ⚠️ **2PC blocks** if the coordinator dies. ⭐ **Sagas** = local transactions + compensating
  actions — "apologise forward" instead of rolling back.

---

## 8. Check Your Understanding

1. **Replication vs sharding** — one line each. Which scales reads, which scales writes? Why replicate
   first?
2. Why does single-leader have no write conflicts *by construction*?
3. When is multi-leader worth its pain?
4. **Explain R + W > N.** Why does the overlap guarantee a fresh read? What's the classic config? Which
   topic-06 idea is this the same as?
5. Sync vs async replication — what does each lose? What does semi-sync/Raft do, and why is it the
   compromise?
6. Which PACELC clause is the sync/async trade, and why is that more relevant than CAP?
7. Give two user-visible symptoms of replication lag and their fixes.
8. Why is failover detection fundamentally hard? Name two failure modes and their mitigations.
9. Hash vs range sharding — what does each win and lose? Why is sharding by timestamp usually a mistake?
10. Name four things sharding costs you.
11. Why does 2PC have a bad reputation? Explain sagas with the travel-booking example.

**Try it now:**
- **Draw tessera's architecture** and label every part with this note's vocabulary: single-leader
  replication (Raft), semi-sync/quorum commit, range-or-hash sharding, directory-based routing
  (coordinator), split-brain and how quorum overlap prevents it. ⭐ **That diagram is an interview asset** —
  you can draw it from memory because you built it, and it demonstrates every concept in this topic at once.
- Then answer, out loud: *"how would you reshard tessera while it's serving traffic?"* That's the question a
  good interviewer would ask, and it's worth having thought about.

---

### What's next
→ **08 · Resilience & Failure** — designing for the fact that everything breaks, all the time.

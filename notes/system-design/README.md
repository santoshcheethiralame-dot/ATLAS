# System Design & Distributed Systems — Detailed Notes

Study notes for the general (non-ML) system design track — the "design Twitter in 45 minutes" skill, and the
distributed-systems theory underneath it. Pairs with **ML System Design** (same framework, ML-shaped
problems) and **Engineering Foundations** (the primitives all of this is built from).

> ⭐ **Read this track differently to the others.** You built **tessera** — Raft, an LSM engine,
> deterministic simulation testing, sharding behind a coordinator. Most of this track is **naming things you
> have already built and debugged.** It's vocabulary acquisition, not education. Topic 10 §4 treats tessera
> as the worked case study and is the single highest-value section here.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [The System Design Interview](01-the-system-design-interview.md) | The 6-step framework, **estimation dictates design**, the read/write ratio, ⭐ **the tessera→vocabulary translation table**, Twitter's fan-out |
| 02 | [Scaling Fundamentals](02-scaling-fundamentals.md) | Vertical vs horizontal, ⭐ **statelessness as the prerequisite**, load balancing, **the scaling ladder**, the **8 fallacies**, thundering herd |
| 03 | [Caching](03-caching.md) | Why it wins (10,000×), the cache stack, **cache-aside**, invalidation, ⭐ **the failure modes** (herd/penetration/avalanche), **consistent hashing** |
| 04 | [Databases & Storage](04-databases-and-storage.md) | SQL vs NoSQL done honestly, **how indexes really work**, ACID & **isolation anomalies**, ⭐ **B-tree vs LSM** (you built the LSM half) |
| 05 | [Messaging & Async](05-messaging-and-async.md) | Load levelling, ⭐ **queue vs log**, **"exactly once" is a lie**, idempotency, DLQs, ⭐ **the outbox pattern** |
| 06 | [Consistency, CAP & Consensus](06-consistency-cap-and-consensus.md) | ⭐ **Why "CAP: pick two" is wrong**, PACELC, the consistency spectrum, **quorum overlap**, Raft, avoiding coordination |
| 07 | [Replication & Sharding](07-replication-and-sharding.md) | The distinction, topologies, ⭐ **R+W>N**, **sync vs async** (PACELC's else), failover & **split-brain**, shard keys, **sagas vs 2PC** |
| 08 | [Resilience & Failure](08-resilience-and-failure.md) | ⭐ **A slow dep is worse than a dead one**, timeouts/retries/**jitter**, **circuit breakers**, graceful degradation, ⭐ **DST vs chaos engineering** |
| 09 | [Observability & Operations](09-observability-and-operations.md) | ⭐ **Monitoring vs observability**, the three pillars & **trace correlation**, **golden signals**, averages lie, **error budgets** |
| 10 | [Case Studies](10-case-studies.md) | URL shortener · Twitter · chat · ⭐ **tessera as the worked example + how to present it**, the pitfalls catalogue |

**Recurring threads:** ⭐ **reason from numbers, don't recite patterns** · **every choice is a trade-off and
saying it out loud is the rubric** · ⭐ **you can't tell slow from dead** (the root of CAP, consensus,
timeouts, failover) · ⭐ **avoid coordination rather than optimise it** · **scale up before out, cache before
shard — complexity must be earned** · **design for failure; something is always broken.**

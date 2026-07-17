# 04 · Databases & Storage

> **Read top to bottom.** The database is where most designs live or die, and "SQL or NoSQL?" is the most
> commonly asked and most commonly answered-badly question in the format.
>
> ⭐ **A note on your position:** you built an LSM engine in tessera — memtable, SSTables, WAL, size-tiered
> compaction, MVCC. §4 of this note is the *theory* of the thing you already implemented. Read it as
> vocabulary; you know the mechanism better than the people asking.

---

## 1. SQL vs NoSQL — the question, answered properly

**The bad answer:** *"NoSQL scales better."* (Mostly false, and reveals you're reciting.)

**The real difference: what you give up, and what you get for it.**

**Relational (Postgres, MySQL):**
- **ACID transactions** across rows and tables. This is the big one.
- **Flexible querying** — joins, aggregations, ad-hoc questions you didn't anticipate.
- **A schema** — a real feature, not a burden. It's a contract the database enforces for you.
- ❌ Harder to shard (joins across shards are miserable), vertical-scaling-first.

**NoSQL** — an unhelpfully broad label for four different things:
- **Key-value** (Redis, DynamoDB) — get/put by key. Trivially shardable. No queries.
- **Document** (MongoDB) — JSON blobs, queryable within a document.
- **Wide-column** (Cassandra, Bigtable) — huge write throughput, query patterns fixed at design time.
- **Graph** (Neo4j) — when the *relationships* are the data.

> ⭐ **The honest framing to say out loud: "Postgres until it hurts."** Modern Postgres does JSON, full-text
> search, geospatial, and handles more load than most systems ever see. **Start relational; adopt a
> specialised store when you have a specific reason** — and *name* the reason.
>
> **And the sharper insight:** NoSQL isn't faster by magic. It's faster because **it gives up things** —
> joins, transactions, ad-hoc queries. That's a trade you make deliberately, for a workload you understand.
> "We chose Cassandra because our access pattern is a known key-range and we need multi-region writes" is a
> reason. "It scales" is not.

**The interview move:** *"Relational for the core entities where I need transactions and don't yet know the
query patterns; a key-value store for the timeline cache where I do."* **Polyglot persistence — the right
store per job.**

---

## 2. Indexes — how they actually work

⚠️ **An index is not "make it fast" magic. It's a data structure with a cost.**

**Without an index:** a full table scan — read every row. O(n).
**With a B-tree index:** a balanced tree, sorted by key → O(log n) lookups, and (crucially) **the tree is
sorted**, so it also serves range queries and `ORDER BY` for free.

**The costs nobody mentions:**
- ⚠️ **Every index slows down every write.** Insert one row into a table with 6 indexes = 7 structures to
  update. **Indexes are a read/write trade**, not free.
- They consume storage and memory.
- The optimiser may ignore yours anyway (→ `EXPLAIN`).

**The rules that matter:**
- **Composite index column order is everything.** An index on `(a, b)` serves `WHERE a=?`, and
  `WHERE a=? AND b=?`, but **not** `WHERE b=?` alone. ⭐ *(Think of a phone book sorted by surname then
  first name: brilliant for "Smith", useless for "everyone named John.")* **This is the single most common
  indexing mistake.**
- **Selectivity matters.** Indexing a boolean column is usually pointless — it eliminates only half the
  rows, so a scan is cheaper.
- ⭐ **Covering index:** if the index contains *every* column the query needs, the DB answers from the index
  and never touches the table. Enormous win, cheap to arrange.
- **A function on the column kills the index.** `WHERE lower(email) = ?` can't use an index on `email`
  (you need a functional index on `lower(email)`).

⭐ **`EXPLAIN ANALYZE` is the whole skill.** Stop reasoning about why a query is slow — **read the plan.**
"Seq Scan on a 40M-row table" tells you instantly. (Foundations topic 09 goes deeper.)

---

## 3. Transactions & ACID

**ACID** — the guarantee relational DBs sell you:
- **Atomicity** — all or nothing. The transfer debits *and* credits, or neither.
- **Consistency** — constraints hold (a confusing name; it's the least interesting letter).
- **Isolation** — concurrent transactions don't corrupt each other. **The subtle one** ↓
- **Durability** — once committed, it survives a crash. *(You implemented this: fsync-before-reply.)*

⭐ **Isolation levels are a dial, not a switch** — and the anomalies are the reason:

| Level | Allows | In practice |
|---|---|---|
| Read Uncommitted | dirty reads | never use it |
| **Read Committed** | non-repeatable reads, phantoms | **most DBs' default** |
| Repeatable Read | phantoms (in some engines) | |
| **Serializable** | nothing — as if transactions ran one at a time | correct, costs throughput |

**Why it matters:** the default (Read Committed) permits anomalies most developers don't know exist. *Read a
balance, decide, write it back* — under concurrency, that's a **lost update**, and the DB will happily let it
happen. **Knowing your isolation level is knowing which bugs are possible.**

---

## 4. B-tree vs LSM-tree ⭐ (your home turf)

**The two storage-engine families.** This is a genuinely good thing to know, and most candidates don't.

**B-tree** (Postgres, MySQL/InnoDB): a balanced tree updated **in place**.
- ✅ Excellent reads, predictable; great for ranges.
- ❌ **Writes are random I/O** — find the page, modify it, write it back. Write amplification via the WAL +
  the page write.

**LSM-tree** (Cassandra, RocksDB, LevelDB — **and tessera**): never update in place.
- Writes go to an in-memory **memtable** + a **WAL** (durability).
- When the memtable fills, flush it to an immutable, sorted **SSTable** on disk.
- Background **compaction** merges SSTables and drops dead versions.
- ✅ ⭐ **Writes are sequential** — hugely faster on both SSDs and disks. Great compression.
- ❌ **Reads may check several SSTables** (mitigated by **bloom filters** — "definitely not in this file").
  Compaction costs background I/O and can cause latency spikes.

> ⭐ **The one-line trade: B-tree optimises reads; LSM optimises writes.** Write-heavy workload → LSM.
> Read-heavy with ranges → B-tree.
>
> **And the interview line you own:** *"I implemented an LSM engine — memtable, WAL, SSTables, bloom
> filters, size-tiered compaction — so I know the write-amplification trade first-hand."* Almost nobody in
> that room can say that.

---

## 5. Choosing storage by shape

Match the store to the access pattern, not to fashion:
- **Relational (Postgres)** — transactions, unknown/ad-hoc queries, relationships. **The default.**
- **Key-value (Redis/DynamoDB)** — get by known key, huge scale, no queries. Timelines, sessions, carts.
- **Wide-column (Cassandra)** — massive writes, known query patterns, multi-region. Time-series, events.
- **Document (MongoDB)** — self-contained documents, schema in flux.
- **Object storage (S3)** — ⭐ **the forgotten answer.** Images, video, backups, logs. **Never put a blob in
  your database** — store it in S3 and put the *URL* in the DB. Mentioning this is a cheap, easy win.
- **Search (Elasticsearch)** — full-text relevance ranking. (Though Postgres full-text is often enough.)
- **Time-series (Timescale, Prometheus)** — metrics, append-heavy with time-range queries.
- **Graph (Neo4j)** — when you're traversing relationships more than you're filtering rows.

---

## 6. Code

```sql
-- The composite index rule, made concrete.
CREATE INDEX idx_posts_user_created ON posts (user_id, created_at DESC);

SELECT * FROM posts WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;  -- ✅ uses it fully
SELECT * FROM posts WHERE user_id = 42;                                     -- ✅ uses the prefix
SELECT * FROM posts WHERE created_at > now() - interval '1 day';            -- ❌ CANNOT use it
--                        └─ skipped the leading column → the index is useless here

-- Covering index: answer entirely from the index, never touch the table
CREATE INDEX idx_posts_cover ON posts (user_id, created_at DESC) INCLUDE (title);

-- ⭐ Always read the plan instead of guessing
EXPLAIN ANALYZE SELECT * FROM posts WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;
--   "Index Scan using idx_posts_user_created"  ← good
--   "Seq Scan on posts"                        ← you have a problem

-- The lost update, under the DEFAULT isolation level:
--   T1: SELECT balance FROM accounts WHERE id=1;   -- reads 100
--   T2: SELECT balance FROM accounts WHERE id=1;   -- reads 100
--   T1: UPDATE accounts SET balance=90 WHERE id=1; -- writes 90
--   T2: UPDATE accounts SET balance=80 WHERE id=1; -- writes 80 → T1's -10 VANISHED
-- Fixes: SELECT ... FOR UPDATE, an atomic UPDATE ... SET balance = balance - 10, or SERIALIZABLE.
```

---

## 7. Key Takeaways

- ⭐ **"NoSQL scales better" is the wrong answer.** NoSQL is faster because **it gives things up** — joins,
  transactions, ad-hoc queries. That's a deliberate trade for a workload you understand. **"Postgres until
  it hurts,"** then **polyglot persistence** with a *named* reason.
- ⚠️ **Indexes are a read/write trade, not magic.** Every index taxes every write. ⭐ **Composite column
  order is everything** — `(a,b)` can't serve `WHERE b=?` (the phone-book rule) — that's the most common
  indexing mistake. **Covering indexes** avoid touching the table; **functions on columns kill index use**.
  ⭐ **`EXPLAIN ANALYZE` is the skill** — read the plan, don't guess.
- **ACID:** atomicity, consistency, **isolation** (the subtle one), durability. ⭐ **Isolation levels are a
  dial** — the common default (**Read Committed**) permits **lost updates** and other anomalies most
  developers don't know exist. Knowing your level = knowing which bugs are possible.
- ⭐ **B-tree optimises reads (in-place, random writes); LSM optimises writes (sequential, compaction, bloom
  filters).** **You implemented the LSM half** — memtable, WAL, SSTables, compaction. Say so; almost nobody
  can.
- **Match the store to the access pattern.** And ⭐ **never put blobs in the database** — S3 + a URL.

---

## 8. Check Your Understanding

1. Why is "NoSQL scales better" a bad answer? What's the honest framing?
2. What do you actually give up with NoSQL, and what's a *good* reason to accept that?
3. An index on `(user_id, created_at)` — which of these can use it: `WHERE user_id=?`,
   `WHERE created_at>?`, `WHERE user_id=? AND created_at>?` Explain with the phone-book analogy.
4. Name three costs of adding an index.
5. What's a covering index and why is it such a win?
6. Why can't `WHERE lower(email)=?` use an index on `email`?
7. Name the four ACID letters. Which is the subtle one, and why?
8. Explain the lost update with the balance example. Which isolation level allows it — and is that the
   default?
9. **B-tree vs LSM in one line each.** Which optimises writes, and *why* (what's the I/O pattern)? What do
   bloom filters solve?
10. Where should a 5MB profile video live, and what goes in the database?

**Try it hands-on:**
- Take a slow query and run `EXPLAIN ANALYZE`. Find the `Seq Scan`. Add the right composite index. Re-run.
  **Watch the plan change and the time collapse.** That loop is the whole skill.
- Then **deliberately** query on the second column of a composite index and watch the plan refuse to use it.
  You'll never make that mistake again.
- Reproduce the lost update in two psql sessions. It takes two minutes and it's genuinely unsettling.

---

### What's next
→ **05 · Messaging & Async** — getting slow work off the request path, and the log as the unifying
abstraction.

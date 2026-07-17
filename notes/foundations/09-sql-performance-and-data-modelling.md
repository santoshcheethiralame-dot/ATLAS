# 09 · SQL Performance & Data Modelling

> **Read as reference.** Topic 08 taught you to *ask* the question. This one is about why the answer takes
> 40 seconds, and how to **find out rather than guess.**
>
> ⭐ **The whole discipline in one line: stop reasoning about why a query is slow — read the plan.**
> `EXPLAIN ANALYZE` turns performance from folklore into fact.

---

## 1. Read the plan

Topic 08 said SQL is declarative: you say *what*, the **planner** decides *how*. So when it's slow, the
question isn't "what did I write?" — it's **"what did the planner decide to do?"**

```sql
EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;
```
⭐ **`EXPLAIN` shows the plan; `EXPLAIN ANALYZE` actually runs it and shows real timings.** Use ANALYZE.
(⚠️ It *executes* the query — on an `UPDATE`/`DELETE`, wrap it in `BEGIN; ... ROLLBACK;`.)

**What you're looking for:**

| See this | Means |
|---|---|
| ⚠️ **`Seq Scan`** on a big table | reading **every row** — usually your problem |
| ✅ `Index Scan` | using an index, fetching rows |
| ✅ **`Index Only Scan`** | ⭐ answered **entirely from the index** — the best outcome (a covering index) |
| `Bitmap Heap Scan` | many matches; fine — often optimal for medium selectivity |
| ⚠️ **`Nested Loop`** with big row counts | O(n×m) — often the disaster |
| `Hash Join` / `Merge Join` | usually good for large sets |

⭐ **The two numbers that matter most:**
1. **`rows=1000` (estimated) vs `actual rows=2000000`** — ⚠️ **when the estimate is wildly wrong, the planner
   chose a bad plan for a fantasy.** The fix is usually `ANALYZE table` (refresh statistics), not query
   rewriting. **This is the single most common cause of "it was fast yesterday."**
2. **`loops=N`** — a node that ran 10,000 times. Multiply the cost.

**Read plans inside-out** — the most indented node runs first. (Or paste it into `explain.dalibo.com`, which
visualises it and is genuinely excellent.)

---

## 2. Why your index isn't being used

⭐ **Recurring theme from System Design topic 04: an index is a data structure with rules, not magic.**

1. ⭐ **Composite column order.** An index on `(a, b)` serves `WHERE a=?` and `WHERE a=? AND b=?` — **never
   `WHERE b=?` alone.** *(The phone book: sorted by surname then first name. Useless for "everyone named
   John.")* **The most common indexing mistake there is.**
2. ⭐ **A function on the column kills it.** `WHERE lower(email) = 'x'` can't use an index on `email` — you
   need `CREATE INDEX ON users (lower(email))`. Same for `WHERE date(created_at) = '2026-07-17'` → use a
   range instead: `created_at >= '2026-07-17' AND created_at < '2026-07-18'`.
3. **Leading wildcard.** `LIKE '%foo'` can't use a B-tree (it's sorted by prefix). `LIKE 'foo%'` can.
4. ⭐ **Low selectivity.** If the value matches 40% of rows, **a seq scan is genuinely cheaper** than an index
   scan plus 40% random row fetches. **The planner is right and you're wrong** — this surprises people.
5. **Type mismatch** — comparing a `bigint` column to a string can prevent index use.
6. **Stale statistics** — see §1.

---

## 3. The classics

⭐ **N+1 queries — the most common performance bug in all of software:**
```python
users = db.query("SELECT * FROM users LIMIT 100")     # 1 query
for u in users:
    u.orders = db.query("SELECT * FROM orders WHERE user_id = ?", u.id)   # ⚠️ 100 more!
# → 101 queries, 101 round-trips. Each is fast. Together they're 800ms.
```
**The tell: every individual query is fast, but the endpoint is slow.** Your slow-query log shows *nothing*,
because no single query is slow. ⭐ **Fix: one query with a `JOIN`, or one `WHERE user_id IN (...)`.** ORMs
cause this by default (lazy loading) — the fix is eager loading (`.includes()`, `selectinload`, `JOIN
FETCH`).

**`SELECT *`** — fetches columns you don't need (bytes over the wire) and ⭐ **prevents index-only scans**.
Name your columns.

**`OFFSET` pagination** ⚠️ — `LIMIT 20 OFFSET 100000` **reads and discards 100,000 rows.** It gets slower
the deeper you go, and it **skips/duplicates rows** when data changes underneath. ⭐ **Use keyset
pagination:**
```sql
-- ❌ slow and incorrect on live data
SELECT * FROM posts ORDER BY created_at DESC LIMIT 20 OFFSET 100000;
-- ✅ fast at any depth, stable
SELECT * FROM posts WHERE created_at < $last_seen ORDER BY created_at DESC LIMIT 20;
```
*(This is why every real API gives you a cursor, not a page number — ML System Design topic 01 mentioned it;
here's why.)*

**`COUNT(*)` on a huge table** is a full scan in Postgres. For "about 4 million results", use an estimate
from `pg_class.reltuples`.

**Connection exhaustion** (System Design topic 02) — you die from connections before queries. **PgBouncer.**

---

## 4. Data modelling

**Normalisation** — each fact stored once. **3NF** is the practical target: no duplicated data, no update
anomalies.

⭐ **Denormalisation is a deliberate trade, not a failure.** Duplicating `user_name` into `orders` avoids a
join on a hot read path — and now you have **two copies that can diverge**. **You've traded correctness risk
for read speed.** Fine, *if you say so out loud and own the sync.* **Normalise first; denormalise with a
reason and a measurement.**

**Keys:** a **surrogate** key (auto-increment/UUID) vs a **natural** one (email). Prefer surrogate — natural
keys change (people change emails) and then you're updating foreign keys everywhere.
⭐ **UUID caveat:** random UUIDv4 as a primary key **destroys B-tree locality** — every insert lands in a
random page, causing page splits and cache misses. **UUIDv7 (time-ordered) fixes this** and is what you
want if you need UUIDs.

**Constraints are free correctness** — `NOT NULL`, `UNIQUE`, `FOREIGN KEY`, `CHECK`. ⭐ **The database will
enforce invariants forever, across every application, including the buggy script someone runs at 2am.**
Application-level validation cannot make that promise. **Use them.**

**Soft deletes** (`deleted_at`) — ⚠️ every query now needs `WHERE deleted_at IS NULL`, and forgetting it once
leaks deleted data. Consider partial indexes (`WHERE deleted_at IS NULL`) and know you're paying a tax.

**Timestamps:** ⭐ **store UTC, always** (`timestamptz`). Convert at the edges. Local time in the database is
a bug generator.

---

## 5. Code

```sql
-- ⭐ The loop that IS the skill
EXPLAIN ANALYZE
SELECT id, title FROM posts WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;
--   ⚠️ "Seq Scan on posts  (cost=0..48000 rows=1 width=64) (actual rows=1200000 loops=1)"
--        └ Seq Scan on 40M rows          └ estimate 1, actual 1.2M → BAD STATS + no index

CREATE INDEX CONCURRENTLY idx_posts_user_created ON posts (user_id, created_at DESC);
ANALYZE posts;                       -- ⭐ refresh statistics so the planner isn't guessing
-- re-run → "Index Scan using idx_posts_user_created ... actual time=0.03ms"

-- ⚠️ CONCURRENTLY: builds without locking writes. On a live table, ALWAYS use it.

-- Index-only scan: include the columns the query needs
CREATE INDEX idx_posts_cover ON posts (user_id, created_at DESC) INCLUDE (id, title);

-- Functional index — because lower() killed the plain one
CREATE INDEX idx_users_lower_email ON users (lower(email));

-- Partial index — smaller, faster, only what you query
CREATE INDEX idx_orders_pending ON orders (created_at) WHERE status = 'pending';

-- Find the actual offenders (pg_stat_statements)
SELECT calls, mean_exec_time, query FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10;
SELECT calls, total_exec_time, query FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;
-- ⭐ Sort by TOTAL time, not mean: a 5ms query called 2 million times beats a 2s query called twice.
--    That's how you find N+1 problems.
```

---

## 6. Key Takeaways

- ⭐ **Read the plan, don't guess.** `EXPLAIN ANALYZE`. ⚠️ **`Seq Scan` on a big table** = trouble;
  ✅ **`Index Only Scan`** = ideal. ⭐ **Estimated vs actual rows wildly diverging means bad statistics** —
  run `ANALYZE`. That's the usual cause of "it was fast yesterday."
- ⭐ **Why your index is ignored:** wrong **composite column order** (the phone-book rule — the #1 mistake) ·
  a **function on the column** · **leading wildcard** · ⭐ **low selectivity (the planner is right, a scan
  really is cheaper)** · type mismatch · stale stats.
- ⭐ **N+1 is the most common performance bug in software** — and it's invisible in your slow-query log
  because every individual query is fast. Fix with a JOIN or `IN (...)`; ORMs cause it by default.
- ⚠️ **`OFFSET` pagination reads and discards everything before the offset** and breaks on live data. ⭐ **Use
  keyset/cursor pagination.** `SELECT *` blocks index-only scans.
- **Normalise first; ⭐ denormalise deliberately** (you're trading correctness risk for read speed — own the
  sync). **Surrogate keys**; ⭐ **UUIDv4 wrecks B-tree locality — use UUIDv7.** ⭐ **Constraints are free,
  permanent correctness** that no application-layer check can match. **Store UTC.**
- ⭐ **Sort `pg_stat_statements` by *total* time, not mean** — that's how you find the N+1.
  Use **`CREATE INDEX CONCURRENTLY`** on live tables.

---

## 7. Check Your Understanding

1. ⭐ **What's the first thing you do when a query is slow?** Why is reasoning about it the wrong move?
2. What's the difference between `EXPLAIN` and `EXPLAIN ANALYZE`? What's the danger of ANALYZE on a DELETE?
3. What's an `Index Only Scan` and why is it the best outcome?
4. ⭐ **Estimated rows=1, actual rows=1,200,000. What's wrong and what's the fix?**
5. An index exists on `(user_id, created_at)`. Why doesn't `WHERE created_at > ?` use it?
6. Why can't `WHERE lower(email) = ?` use an index on `email`? Two fixes?
7. ⭐ **Your index isn't used and the value matches 40% of rows. Is the planner wrong?**
8. ⭐ **Explain N+1. Why does it hide from your slow-query log?** How do you find it?
9. Why is `OFFSET 100000` slow *and* incorrect? What replaces it?
10. When is denormalisation right, and what exactly are you trading?
11. Why is UUIDv4 a bad primary key? What fixes it?
12. Why are database constraints better than application validation?

**Do this now:**
- ⭐ Take **any** slow query you have. `EXPLAIN ANALYZE` it. **Find the `Seq Scan`.** Add the right composite
  index. Re-run. **Watch the plan change.** That loop — plan → index → re-plan — *is* the skill, and it takes
  ten minutes to learn.
- **Deliberately** query on the second column of a composite index and watch the planner refuse it. You'll
  never make that mistake again.
- Look for an N+1 in your own code: any `for` loop containing a query. **It's there.**

---

### What's next
→ **10 · Debugging & Observability** — the meta-skill: finding out what's actually happening, instead of
guessing.

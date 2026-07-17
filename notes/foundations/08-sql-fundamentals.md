# 08 · SQL Fundamentals

> **This is the gap I called embarrassing to miss** — used everywhere, learnable in a weekend, and you
> currently have nothing. **SQLBolt is an afternoon and it will genuinely take you most of the way.** This
> note is the mental model plus the parts people get wrong.
>
> ⭐ **The one idea to hold: SQL is *declarative*.** You describe *what you want*, not how to get it. A query
> planner figures out the how. That's why the same question can be written five ways with wildly different
> performance — and why topic 09 (reading the plan) exists.

---

## 1. The shape of a query

```sql
SELECT   name, count(*) AS n     -- 5. what to show
FROM     users u                 -- 1. from where
JOIN     orders o ON o.user_id = u.id   -- 2. combined with what
WHERE    u.country = 'IN'        -- 3. keep which ROWS
GROUP BY u.name                  -- 4. collapse into groups
HAVING   count(*) > 5            -- 6. keep which GROUPS
ORDER BY n DESC                  -- 7. sort
LIMIT    10;                     -- 8. cut
```

⭐ **The crucial bit: it doesn't execute in the order you write it.** Logical order is roughly:
**FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.**

**Two confusions that dissolve once you know this:**
1. ⭐ **`WHERE` filters rows; `HAVING` filters groups.** `WHERE` runs *before* grouping, so it can't see
   `count(*)`. `HAVING` runs after, so it can. **That's the entire difference** — not a style choice.
2. **You can't use a `SELECT` alias in `WHERE`** (`SELECT` hasn't run yet) but you *can* in `ORDER BY`
   (it has). This trips up everyone exactly once.

---

## 2. Joins

⭐ **A join answers: "for each row on the left, which rows on the right match?"** The type decides what
happens to the non-matches.

| Join | Keeps |
|---|---|
| **INNER** | only rows matching on **both** sides |
| ⭐ **LEFT** | **all** left rows; right columns become `NULL` when unmatched |
| RIGHT | mirror of LEFT (rare — people just flip the tables) |
| FULL OUTER | everything from both |
| CROSS | every combination (⚠️ usually an accident) |

⭐ **The LEFT JOIN trap that catches everyone:**
```sql
-- ❌ This is secretly an INNER JOIN
SELECT u.name, o.total
FROM users u LEFT JOIN orders o ON o.user_id = u.id
WHERE o.total > 100;          -- ⚠️ NULL > 100 is NULL → not true → the row is DROPPED

-- ✅ Put the condition in the JOIN, not the WHERE
SELECT u.name, o.total
FROM users u LEFT JOIN orders o ON o.user_id = u.id AND o.total > 100;
```
**Any `WHERE` condition on the right-hand table silently converts your LEFT JOIN into an INNER JOIN**, because
`NULL` fails every comparison. If you want to *keep* the unmatched rows, the condition belongs in `ON`.
*(Exception: `WHERE o.id IS NULL` — that's the deliberate "find rows with no match" idiom.)*

---

## 3. NULL is not a value ⭐

**`NULL` means "unknown", and it poisons every comparison it touches.**

```sql
NULL = NULL      -- ⚠️ NULL, not TRUE! (two unknowns aren't "equal")
NULL <> 5        -- NULL
NULL + 1         -- NULL
WHERE x = NULL   -- ⚠️ never matches ANYTHING. Use: WHERE x IS NULL
```

**The consequences you'll actually hit:**
- ⭐ **`WHERE status != 'done'` silently excludes rows where status is NULL.** Unknown isn't "not done" — it's
  unknown. **This is a real, common, silent bug.** Use `WHERE status IS DISTINCT FROM 'done'` or
  `WHERE (status != 'done' OR status IS NULL)`.
- **`COUNT(*)` counts rows; `COUNT(col)` skips NULLs.** Different answers, and usually a surprise.
- Most aggregates (`SUM`, `AVG`) ignore NULLs — so `AVG` divides by the *non-null* count.
- `COALESCE(x, 0)` gives a default; `NULLIF(a,b)` does the reverse.

⭐ **Three-valued logic (TRUE/FALSE/UNKNOWN) is the single biggest source of "why is my query wrong?"** Once
you internalise *"NULL means unknown, and comparing to unknown gives unknown"*, most of it clicks.

---

## 4. Aggregation & grouping

`COUNT`, `SUM`, `AVG`, `MIN`, `MAX` — collapse many rows into one.

**The rule:** every column in `SELECT` must either be **in `GROUP BY`** or **inside an aggregate**.
Otherwise the DB can't know which of the many values to show. *(Postgres errors; MySQL historically returned
an arbitrary one — which is worse.)*

```sql
SELECT country, count(*) AS users, avg(age) AS avg_age
FROM users GROUP BY country HAVING count(*) > 100 ORDER BY users DESC;
```

---

## 5. Window functions ⭐ (the actual level-up)

**This is what separates "can write SELECT" from "knows SQL", and it's the most useful thing in this note.**

**The idea:** aggregate **without collapsing rows.** You keep every row *and* get a computed value across a
related set.

```sql
-- Each user's order, alongside their own running total. Rows preserved.
SELECT
  user_id, created_at, total,
  sum(total) OVER (PARTITION BY user_id ORDER BY created_at) AS running_total,
  rank()     OVER (PARTITION BY user_id ORDER BY total DESC)  AS biggest_order_rank
FROM orders;
```
- **`PARTITION BY`** = "restart per group" (like GROUP BY, but nothing collapses).
- **`ORDER BY`** inside `OVER` = the ordering the window walks.
- Useful ones: `row_number()`, `rank()`, `dense_rank()`, `lag()`/`lead()` (⭐ previous/next row —
  brilliant for "change since last reading"), running `sum()`/`avg()`.

⭐ **The classic problem it solves elegantly — "top N per group":**
```sql
SELECT * FROM (
  SELECT *, row_number() OVER (PARTITION BY category ORDER BY sales DESC) AS rn
  FROM products
) t WHERE rn <= 3;          -- top 3 products in EACH category
```
**Try writing that without window functions.** It's a horrible self-join. This is why they're worth the
afternoon.

**CTEs (`WITH`)** — name a subquery, make queries readable, and enable recursion:
```sql
WITH recent AS (SELECT * FROM orders WHERE created_at > now() - interval '7 days')
SELECT user_id, count(*) FROM recent GROUP BY user_id;
```
⭐ **Prefer CTEs over nested subqueries** — same result, dramatically more readable. Chain several and a
horrifying query becomes a readable pipeline.

---

## 6. Modifying data (and the ones that scare people)

```sql
INSERT INTO users (name, email) VALUES ('Ada', 'ada@x.com')
ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name;   -- ⭐ UPSERT: idempotent insert

UPDATE users SET status = 'active' WHERE id = 42;
DELETE FROM users WHERE id = 42;

BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 1;
  UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;    -- ⭐ atomic: both or neither (System Design topic 04)
```

⚠️ ⭐ **The rule that will save you: never run `UPDATE`/`DELETE` without `WHERE`, and write the `SELECT`
first.** Run `SELECT * FROM users WHERE ...`, look at what comes back, *then* change `SELECT *` to
`DELETE`. And wrap it in a `BEGIN;` so you can `ROLLBACK;` when the row count is wrong. **"I forgot the
WHERE clause" is a genuine career story for a lot of people.**

⭐ **Also: `balance = balance - 100` is atomic and correct; `SELECT` then `UPDATE` from application code is
the lost-update race** (System Design topic 04).

---

## 7. Key Takeaways

- ⭐ **SQL is declarative** — describe *what*, not *how*. A planner decides the how (→ topic 09).
- ⭐ **It doesn't run in written order** (FROM→JOIN→WHERE→GROUP BY→HAVING→SELECT→ORDER BY→LIMIT). That
  explains **`WHERE` filters rows / `HAVING` filters groups**, and why aliases work in `ORDER BY` but not
  `WHERE`.
- ⭐ **The LEFT JOIN trap: a `WHERE` on the right-hand table silently makes it an INNER JOIN** (NULL fails
  every comparison). Put the condition in `ON`.
- ⭐ **NULL is "unknown", not a value.** `NULL = NULL` is NULL. **`WHERE status != 'done'` silently drops NULL
  rows** — a real, common, invisible bug. `COUNT(*)` ≠ `COUNT(col)`.
- **GROUP BY rule:** every selected column is grouped or aggregated.
- ⭐ **Window functions are the level-up** — aggregate *without collapsing rows*. `PARTITION BY` + `OVER`,
  `row_number()`, `lag()`. **"Top N per group" is trivial with them and horrible without.** ⭐ **Use CTEs
  (`WITH`) over nested subqueries.**
- ⭐ **Write the `SELECT` before the `DELETE`. Wrap it in `BEGIN;`.** And prefer atomic
  `balance = balance - 100` over read-modify-write.

---

## 8. Check Your Understanding

1. What does "SQL is declarative" mean, and what does it imply about performance?
2. ⭐ **What's the real difference between `WHERE` and `HAVING`?** (Answer via execution order.)
3. Why can you use a SELECT alias in `ORDER BY` but not `WHERE`?
4. ⭐ **Why does `LEFT JOIN orders o ... WHERE o.total > 100` quietly become an INNER JOIN?** Where should
   the condition go?
5. What does `NULL = NULL` evaluate to, and why is that *correct*?
6. ⭐ **Why does `WHERE status != 'done'` miss rows?** Give a fix.
7. When do `COUNT(*)` and `COUNT(col)` differ?
8. What's the GROUP BY rule, and why does it exist?
9. ⭐ **What do window functions let you do that GROUP BY can't?** Write "top 3 per category."
10. What does `lag()` give you, and what's a real use?
11. Why prefer a CTE over a nested subquery?
12. ⭐ **What's your procedure before running a `DELETE` in production?**

**Do this now — genuinely, it's one afternoon:**
- ⭐ **Do [SQLBolt](https://sqlbolt.com/) end to end.** It's interactive, it's an afternoon, and it closes
  most of this gap. There is no reason to still have this gap next week.
- Then: install Postgres (or use a free Neon/Supabase instance), load any CSV, and **write one window
  function**. The "top N per group" query is the one to write — it's the moment SQL stops feeling limited.
- ⭐ Prove the NULL trap to yourself: insert a row with `status = NULL`, run `WHERE status != 'done'`, and
  watch it vanish.

---

### What's next
→ **09 · SQL Performance & Data Modelling** — why your query is slow, and how to find out rather than guess.

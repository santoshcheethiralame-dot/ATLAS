# 03 · Caching

> **Read top to bottom.** Caching is the highest-leverage rung on the ladder (topic 02) — usually the
> single biggest win available, and a config change rather than a rewrite. It's also where the subtle bugs
> live. Phil Karlton's line is a cliché because it's true: *there are only two hard things in computer
> science, cache invalidation and naming things.*

---

## 1. Why caching wins so hard

Recall topic 01's latency numbers:

| Read from | Time | Relative |
|---|---|---|
| Memory | ~100 ns | 1× |
| SSD | ~100 µs | ~1,000× |
| Database (query + network) | ~1–10 ms | ~10,000–100,000× |

⭐ **A cache hit is roughly four orders of magnitude faster than a database round-trip.** That's the entire
argument. And it compounds: every cache hit is also *load the database never sees*, so caching buys you
latency **and** capacity simultaneously.

**The enabling fact: real workloads are wildly skewed.** Access follows a power law — a tiny fraction of
keys serve most requests (the front page, the popular product, the celebrity). **So a cache holding 1% of
your data can serve 90% of your reads.** That asymmetry is why caching is cheap and effective rather than a
brute-force memory purchase.

---

## 2. Where caches live

Caching isn't one thing — it's a stack, and each layer catches what the layer above missed:

```
   browser cache      →  free, closest, you control it via HTTP headers
   CDN / edge         →  static assets + cacheable responses, near the user
   load balancer      →  can cache too
   application cache  →  in-process (fast, per-box, inconsistent between boxes)
   distributed cache  →  Redis/Memcached — SHARED, the one people mean
   database cache     →  the DB's own buffer pool (already working for you)
```

⚠️ **The in-process trap:** a local in-memory cache is the fastest option and quietly reintroduces the
statefulness topic 02 told you to kill. Ten app servers = ten *different* caches = ten different answers,
and no way to invalidate them all. **It's fine for immutable data; it's a bug for anything that changes.**
That's what the distributed cache is for.

---

## 3. The caching patterns

**Cache-aside (lazy loading)** — ⭐ the default, and the one to describe by hand:
```
   read:  check cache → HIT? return it
                      → MISS? read DB → write to cache → return
   write: write DB → INVALIDATE the cache key
```
- ✅ Simple; only caches what's actually requested; cache failure is survivable (you just hit the DB).
- ❌ Every miss pays a triple penalty (miss + DB + populate); risk of staleness.

**Read-through** — the cache itself loads on a miss. Same idea, hidden behind the cache library.

**Write-through** — write to cache *and* DB together. ✅ Cache is never stale. ❌ Every write pays cache
latency, and you cache things nobody reads.

**Write-behind (write-back)** — write to cache, flush to DB asynchronously. ✅ Very fast writes. ❌ ⚠️ **You
can lose data if the cache dies before the flush.** Only where that's acceptable.

**Refresh-ahead** — proactively refresh hot keys before they expire. Prevents the herd (§5) at the cost of
some wasted refreshes.

> **In an interview: say "cache-aside with a TTL" and then justify it.** It's the right default, and the
> reason is nice: **it fails safe** — if Redis vanishes, you're slow, not broken.

---

## 4. Eviction & invalidation

**Eviction — the cache is full, something must go:**
- **LRU (least recently used)** — the default and usually right.
- **LFU (least frequently used)** — better when popularity is stable; resists a one-off scan flushing your
  hot set.
- **TTL** — time-based expiry. ⭐ **This is really your staleness dial**, not an eviction policy.
- **Random** — surprisingly not-terrible, and cheap.

**Invalidation — the hard half.** Options, in increasing order of effort:
1. ⭐ **TTL only.** Accept staleness for N seconds. **This is the right answer far more often than people
   admit** — "the like count can be 30 seconds stale" is usually a fine product decision, and it removes an
   entire class of bugs. **Ask whether staleness is acceptable before engineering around it.**
2. **Write-through invalidation** — delete the key on write. Simple, mostly works.
3. **Event-driven** — publish change events; subscribers invalidate. Correct, more machinery.
4. **Versioned keys** — embed a version in the key (`user:42:v7`); a "write" just bumps the version and
   old entries age out naturally. **Elegant — no invalidation at all, just abandonment.**

⚠️ **The classic race:** two concurrent writers + a reader can leave a *stale value cached indefinitely* if
you populate-then-invalidate in the wrong order. **Delete the key rather than updating it**, and delete
*after* the DB write. It's still not airtight — which is why TTLs exist as a backstop.

---

## 5. The failure modes (this is the real content)

⭐ **Naming these unprompted is what scores.**

- **Thundering herd / cache stampede** (topic 02) — a hot key expires; 10,000 requests miss at once and
  stampede the DB. **Fixes:** **single-flight / request coalescing** (the first miss fetches, everyone else
  waits on that one promise), **jittered TTLs** (don't let 10,000 keys expire on the same second),
  **refresh-ahead**.
- **Cache penetration** — requests for keys that **don't exist anywhere** (often malicious) miss the cache
  *and* the DB, every time. **Fix: cache the negative result** ("not found", short TTL), or a **Bloom
  filter** in front to answer "definitely not here" cheaply.
- **Cache avalanche** — a huge slice of the cache expires simultaneously (or the cache restarts empty) and
  the DB takes full production load cold. **Fixes:** jittered TTLs, warm the cache on startup, and a circuit
  breaker so the DB sheds load rather than dies (topic 08).
- ⚠️ **The cache becomes load-bearing.** You add a cache for speed; six months later the DB *cannot* survive
  a cache-miss storm. **You are now one Redis restart away from an outage** — the cache silently became a
  hard dependency. **Test cold starts.** This is a genuinely under-appreciated operational risk and a great
  thing to raise.
- **Hot key** — one key gets so much traffic it saturates a single Redis node. **Fix:** replicate the key
  across nodes (`key:1..N`, pick randomly), or add a small local cache in front of the shared one.

---

## 6. Distributed cache mechanics

**Redis vs Memcached:** Memcached is a simple, multithreaded, string-only cache. **Redis** has data
structures (lists, sets, sorted sets, streams), persistence, replication, pub/sub, and Lua. **Redis is
usually the answer** — the extra structures earn their keep (a sorted set *is* a leaderboard; a list *is* a
timeline — hello topic 01's fan-out).

⭐ **Consistent hashing — the thing to actually understand.** With `hash(key) % N` servers, changing N
remaps **almost every key** — add one cache node and you've invalidated your entire cache at the worst
possible moment. **Consistent hashing** maps servers and keys onto a ring; a key belongs to the next server
clockwise. **Add or remove a node and only ~1/N of keys move.** *Virtual nodes* (many points per server on
the ring) smooth out the distribution.

> **Why it matters beyond caches:** this is the same mechanism behind **sharding** (topic 07) and Dynamo.
> Learn it once, use it three times.

---

## 7. Code

```python
# Cache-aside with the failure modes actually handled.
import json, random, redis
r = redis.Redis()

TTL = 300

def get_user(uid: int) -> dict | None:
    key = f"user:{uid}"

    cached = r.get(key)
    if cached is not None:
        v = json.loads(cached)
        return None if v == "__MISSING__" else v      # ← negative cache (penetration)

    with single_flight(key):                          # ← only ONE fetch per key (herd)
        cached = r.get(key)                           # re-check: someone may have won the race
        if cached is not None:
            return json.loads(cached)

        user = db.query_user(uid)                     # the expensive bit
        if user is None:
            r.setex(key, 30, json.dumps("__MISSING__"))          # short TTL for misses
            return None

        jitter = random.randint(-30, 30)              # ← jitter (avalanche)
        r.setex(key, TTL + jitter, json.dumps(user))
        return user

def update_user(uid: int, data: dict) -> None:
    db.update_user(uid, data)
    r.delete(f"user:{uid}")     # ⭐ DELETE (don't update) and do it AFTER the write
```

---

## 8. Key Takeaways

- ⭐ **A cache hit is ~10,000× faster than a DB round-trip**, and every hit is load the DB never sees —
  latency *and* capacity. It works because **access is power-law skewed**: 1% of the data serves ~90% of
  reads.
- **Caches are a stack** (browser → CDN → app → distributed → DB buffer pool). ⚠️ **In-process caches
  reintroduce statefulness** — N servers, N different answers. Fine for immutable data, a bug otherwise.
- ⭐ **Default: cache-aside + TTL** — because it **fails safe** (no Redis = slow, not broken). Know
  write-through (never stale, slower writes) and write-behind (fast, ⚠️ can lose data).
- **Invalidation is the hard half.** ⭐ **Ask whether staleness is acceptable first** — a TTL removes a whole
  class of bugs. Otherwise: delete-on-write (**delete, don't update; after the DB write**), events, or
  **versioned keys** (bump the version, skip invalidation entirely).
- ⭐ **The failure modes are the content:** **thundering herd** (→ single-flight, jittered TTLs) ·
  **penetration** (→ negative caching, Bloom filter) · **avalanche** (→ jitter, warm start) · **hot keys**
  (→ replicate the key) · and ⚠️ **the cache silently becoming load-bearing — you're one Redis restart from
  an outage. Test cold starts.**
- **Redis > Memcached** usually (data structures earn their keep). ⭐ **Consistent hashing** means adding a
  node moves only ~1/N of keys instead of nearly all — and it's the same mechanism as **sharding**.

---

## 9. Check Your Understanding

1. Give the two things a cache buys you, and the property of real workloads that makes it cheap.
2. Why is an in-process cache a trap? When is it fine?
3. Describe cache-aside for reads and writes. Why is "it fails safe" the killer argument?
4. Write-through vs write-behind — what does each trade?
5. Why is "the like count can be 30s stale" often the best possible answer?
6. Why delete the key rather than update it, and why *after* the DB write?
7. Explain thundering herd, penetration, and avalanche — and one fix for each.
8. What does it mean that "the cache became load-bearing," and how would you find out before it bites?
9. Why does `hash(key) % N` break badly when you add a node? What does consistent hashing do instead, and
   where else does it show up?

**Try it hands-on:**
- Add cache-aside + TTL to any endpoint you have and measure p99 before/after. The number will be
  embarrassing (in a good way).
- **Then break it deliberately:** set the same TTL on 1,000 keys, wait for them to expire together, and watch
  your DB spike. Add jitter. Watch it flatten. **That's avalanche and its fix, in ten minutes.**

---

### What's next
→ **04 · Databases & Storage** — SQL vs NoSQL, how indexes actually work, and the B-tree/LSM split (one half
of which you already built).

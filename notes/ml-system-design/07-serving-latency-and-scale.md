# 07 · Serving, Latency & Scale

> **Read top to bottom.** This is the engineering half of system design — how a prediction actually reaches
> a user inside a 200ms budget, at 100K requests per second. It's where ML meets real systems, and where
> the design constraints from topic 02 finally bite. **The central lesson: the latency budget is not a
> detail you tune at the end. It reshapes the entire architecture.**

---

## 1. The latency budget forces the design

Say you're given **200ms** end-to-end. That's not 200ms of model. Here's where it actually goes:

```
   network in                 ~20ms
   feature fetch              ~30ms   ← online store lookups (topic 04)
   candidate generation       ~30ms   ← ANN search over 1M items (topic 08)
   ranking (score ~500 items) ~60ms   ← the "model" everyone starts with
   re-rank + business logic   ~20ms
   network out                ~20ms
   ─────────────────────────────────
   total                      ~180ms  (and you need headroom for p99)
```

**Two things fall out of that table immediately:**
1. **Your model gets ~60ms, not 200ms.** That kills a lot of architectures before you draw them.
2. **The model is a *minority* of the budget.** Feature fetching and retrieval matter as much as the
   network you chose. (MLOps topic 01's "tiny box," in latency form.)

**And p99 is what you design for, not p50.** Averages lie. If 1% of requests take 2 seconds, that's 1% of
users having a bad time — and at 100K QPS that's 1,000 people per second. **Say "p99" in an interview and
mean it.**

> **Interview move:** when given a latency budget, **decompose it out loud like the table above.** It
> instantly demonstrates you've built something. Then: *"given ~60ms for ranking, a heavyweight cross-attention
> model is out — that's why the two-stage split exists."*

---

## 2. The fork that decides everything: precompute vs compute live

You met this in MLOps topic 04 and topic 02 of this track. Here it is as an architecture:

| | **Batch / precomputed** | **Real-time** |
|---|---|---|
| How | nightly job → write results to a table | live model call per request |
| Serving | **a database lookup** (~5ms) | feature fetch + inference (~150ms) |
| Freshness | hours old | current session |
| Complexity | **low** — it's a cron job | high — servers, scaling, uptime |
| Example | Spotify Discover Weekly | fraud check at checkout |

**The senior instinct: precompute everything you possibly can.** ⭐ *"Discover Weekly doesn't need a live
model — it's a weekly batch job and a lookup"* is a better answer than any serving architecture, because it
**eliminates** the hard problem rather than solving it.

**Real-time is only required when the prediction depends on information that exists *only at request
time*** — this session, this transaction, this photo just uploaded.

**And the hybrid is what most real systems do:**
```
   precompute the expensive stuff nightly   (user embeddings, candidate pools, item features)
        +
   compute only the cheap, fresh stuff live (session context, final ranking of ~500 items)
```
That's the actual answer to most design questions: **push work offline; keep only the irreducibly-fresh part
online.**

---

## 3. Where the time goes, and how to get it back

**Caching** — the highest-leverage trick:
- **Cache predictions** for repeated (user, context) pairs. Popular queries repeat *enormously* — a cache
  hit rate of 30–50% is common and it's nearly free latency.
- **Cache features** (the online store *is* a cache).
- **Cache candidate pools** per user, refreshed periodically.
- ⚠️ **The trade: staleness.** State the TTL and why.

**Precompute embeddings** — item embeddings never change per-request. Compute them in batch, index them,
never recompute at serving. **Only the user/query side needs live encoding** — which is *exactly why the
two-tower architecture is shaped the way it is** (topic 08).

**Model optimization** (MLOps topic 04):
- **Quantization** (fp32 → int8) — smaller, faster, small accuracy cost.
- **ONNX Runtime / TensorRT** — compile the graph; often 2–5× faster for free.
- **Distillation** — train a small model to mimic the big one. **Very common in ranking:** the big model
  scores offline / trains the small one; the small one serves.
- **Batching** — the GPU throughput lever. Note the tension: **batching adds latency to gain throughput.**

**Hardware** — ⚠️ **many rankers are faster on CPU.** GBDT on CPU beats a neural net on GPU once you count
the data transfer. **Measure before you rent a GPU.**

**Parallelize** — fetch features and generate candidates concurrently, not sequentially. Free milliseconds.

**Degrade gracefully** ⭐ — the resilience answer that impresses: *"if the ranker times out at 80ms, I return
the candidate-generation order rather than an error."* **A slightly worse recommendation beats a spinner.**
Design fallbacks: model → simpler model → cached result → popularity. **Never fail the request.**

---

## 4. Scaling the serving path

- **Horizontal replicas** behind a load balancer (MLOps topic 07). ⚠️ **Each replica loads its own copy of
  the model** — a 4GB model × 20 replicas = 80GB of RAM. **Model size is a scaling cost**, and it's an
  argument for distillation.
- **Autoscale on latency or queue depth**, not CPU% — CPU is a poor proxy for an ML service.
- **Separate the tiers** — retrieval and ranking scale differently and should be separate services. Ranking
  is CPU/GPU-heavy; retrieval is memory-heavy (the ANN index).
- **The ANN index** is its own scaling problem: it must fit in memory, get rebuilt as the catalogue changes,
  and be sharded when it doesn't fit. **"How do you update the index?" is a great question to raise
  yourself.**
- **Async everything non-critical** — logging, feature updates, analytics go to a queue (Kafka), not the
  request path.

---

## 5. Logging: the request path feeds everything else

Small section, big idea. **Your serving path is where all your future training data is born** (topic 03).

At serving time, log:
- **The features exactly as the model saw them** (⭐ topic 04's Rule #29 — kills skew *and* gives
  point-in-time correctness).
- **The full slate shown**, with positions — you need this to debias (topic 03).
- **The model version** — otherwise you can't attribute anything.
- **The prediction and the request id** — to join with outcomes later.

**If you don't log it at serving time, it does not exist.** Every downstream capability — training,
debiasing, monitoring, debugging — is bounded by what the request path recorded. Saying this closes the loop
between topics 03, 04, and 07.

---

## 6. Code

```python
# The shape of a real serving path: parallel fetch, tiered fallback, log everything.
import asyncio

async def recommend(user_id: str, context: dict, deadline_ms: int = 150):
    try:
        # 1. Parallelize independent work — don't serialize what can overlap
        features, candidates = await asyncio.gather(
            feature_store.get_online(user_id),          # ~30ms
            retrieval.ann_search(user_id, k=500),       # ~30ms
        )
        # 2. Rank, but bounded by the deadline
        ranked = await asyncio.wait_for(
            ranker.score(features, candidates, context),
            timeout=deadline_ms / 1000,
        )
    except asyncio.TimeoutError:
        ranked = candidates                 # ⭐ DEGRADE: retrieval order beats an error page
    except Exception:
        ranked = await popularity_fallback()   # ⭐ the floor. Never fail the request.

    final = business_rules(ranked)          # diversity, filters, freshness

    # 3. Log EXACTLY what the model saw — this is tomorrow's training data (topic 03/04)
    await log_async({
        "request_id": rid, "user_id": user_id,
        "features": features,               # Rule #29 → no skew, point-in-time correct
        "slate": [(i.id, pos) for pos, i in enumerate(final)],   # positions → debiasing
        "model_version": ranker.version,
    })
    return final
```

---

## 7. Key Takeaways

- ⭐ **The latency budget reshapes the architecture** — decompose it out loud (network, features, retrieval,
  ranking, re-rank). **Your model gets a *minority* of the budget** (~60ms of 200ms), which is *why* the
  two-stage split exists. **Design for p99, not p50.**
- ⭐ **Precompute vs real-time is the decisive fork.** Prefer batch — *"Discover Weekly is a weekly job and a
  lookup"* **eliminates** the hard problem. Real-time only when the prediction needs request-time
  information. **Most real systems are hybrid: expensive work offline, only the irreducibly-fresh part
  online.**
- **Getting time back:** **caching** (30–50% hit rates are common; the trade is staleness) · **precompute
  item embeddings** (only the user side needs live encoding — *this is why two-tower is shaped that way*) ·
  **quantization / ONNX / distillation** (the big model trains the small one that serves) · **parallelize**
  independent work · ⚠️ **measure before assuming you need a GPU — many rankers are faster on CPU.**
- ⭐ **Degrade gracefully:** ranker times out → serve retrieval order → cached result → popularity. **Never
  fail the request.** A worse recommendation beats a spinner.
- **Scale:** each replica loads its own model copy (**model size is a scaling cost** → distill) · autoscale
  on **latency**, not CPU · **separate retrieval and ranking tiers** (they scale differently) · the **ANN
  index** is its own problem (memory, rebuilds, sharding).
- ⭐ **The serving path births all your future data.** Log **features as the model saw them (Rule #29)**, the
  **full slate with positions**, the **model version**, and the **request id**. **If you don't log it, it
  doesn't exist.**

---

## 8. Check Your Understanding

1. Decompose a 200ms budget. What fraction does the model actually get, and what does that rule out?
2. Why design for p99 rather than p50? Make it concrete at 100K QPS.
3. Describe the precompute-vs-real-time fork. When is real-time genuinely *required*?
4. Why is "Discover Weekly is a batch job" a strong answer rather than a dodge?
5. What does the hybrid architecture push offline vs keep online?
6. Name four ways to buy back latency. What does caching trade?
7. Why can item embeddings be precomputed but not the user's? Which architecture is built around exactly
   that asymmetry?
8. What is distillation and why is it common in ranking specifically?
9. Explain graceful degradation with a concrete fallback chain. Why does it impress?
10. Why does model size affect scaling cost so directly? What's the mitigation?
11. Why autoscale on latency instead of CPU%?
12. List four things you must log at serving time and what each one enables downstream.

**Try it hands-on:**
- Take an API you've built and **measure p50 vs p99** under load. The gap will surprise you — that gap is
  the thing you actually design for.
- Add a **timeout + fallback** to a model call: if inference exceeds 100ms, return a cached or popularity
  result. Then induce a slow model and watch the system stay up. **That's the difference between a demo and
  a service.**
- Profile where your request time actually goes. It's rarely where you think — usually feature fetching, not
  the model.

---

### What's next
→ **08 · Retrieval & Ranking Systems** — the single most reusable pattern in this track, and the one you'll
draw in almost every interview.

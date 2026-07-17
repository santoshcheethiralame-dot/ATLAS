# 04 · Feature Engineering at Scale

> **Read top to bottom.** ML topic 08 taught feature engineering as *craft* — build good ingredients. This
> note is about what changes when those features must be computed **for millions of users, in
> milliseconds, consistently between training and serving.** Two production-only problems dominate: **skew**
> and **point-in-time correctness.** Get them wrong and your beautiful offline model is worthless.

---

## 1. What features actually exist in a real system

In an interview, listing feature *categories* systematically is an easy, high-signal move. For a
recommendation problem:

- **User features** — demographics, account age, historical engagement rate, long-term preference
  embedding.
- **Item features** — category, age/freshness, creator, global popularity, item embedding.
- **User×Item interaction features** — ⭐ **the most predictive category, and the one candidates forget.**
  "Has this user watched this creator before?", "user's affinity for this category", "similarity(user
  embedding, item embedding)". *Generic user features and generic item features can't express "this
  particular pairing is good" — interaction features can.*
- **Context features** — time of day, day of week, device, location, session length so far.
- **Sequence features** — the last N items the user interacted with (increasingly the highest-value signal:
  it captures *current intent*, not just long-term taste).

> **The rule of thumb worth saying: user × item interaction and recent-sequence features usually carry the
> most signal.** Long-term averages tell you who someone *is*; the last five clicks tell you what they want
> *right now.*

---

## 2. The axis that organizes everything: how fresh must a feature be?

Every feature sits somewhere on a freshness spectrum, and **where it sits determines how you compute it**:

| Type | Example | Computed | Latency at serving |
|---|---|---|---|
| **Static / slow** | user's country, item category | batch, daily | lookup (µs) |
| **Batch-aggregated** | user's 30-day watch rate, item's weekly popularity | batch, nightly | lookup (ms) |
| **Near-real-time** | item's clicks in the last hour, trending score | streaming (Kafka/Flink) | lookup (ms) |
| **Request-time** | time of day, device, current session's clicks | computed live | compute (µs) |

**The senior move:** *"I'd precompute what I can and only compute at request time what genuinely can't be
precomputed."* Every feature you move from request-time to batch is latency and cost you get back.

⚠️ **The trap:** "I'll compute the user's 30-day average in the request handler." That's a database
aggregation over 30 days of history, per request, under a 200ms budget, at 100K QPS. **No.** Precompute it
nightly, store it, look it up.

---

## 3. Training/serving skew (⚠️ the #1 production ML bug)

You met this in MLOps topic 03. **It's worth meeting again here, because in a design interview this is
where you demonstrate you've actually shipped something.**

**How it happens:**
- **Training:** you compute `avg_watch_time_30d` in a big Spark/pandas job over historical logs.
- **Serving:** a different service, maybe a different language, written by a different person, recomputes
  "the same" feature live.
- They differ **subtly** — a timezone, an inclusive vs exclusive window, a null handled differently, a
  different rounding.

**The result:** the model sees different numbers in production than it trained on. Accuracy drops. **Every
test passes. No error is thrown.** You debug the model for two weeks. The bug is in a boundary condition.

**The root cause: the same logic implemented twice.**

**The fixes, in increasing order of investment:**
1. ⭐ **Log features at serving time and train on those logs.** (Google's Rule #29.) **This is the single
   most practical fix in this entire note.** You don't reconstruct what the features *were* — you *record*
   them as the model saw them, and train on exactly that. Skew becomes structurally impossible, and you get
   point-in-time correctness for free (§4). If you say one thing about skew in an interview, say this.
2. **A shared feature library** — one function, imported by both training and serving. Cheap, solves ~80%.
3. **A feature store** (MLOps topic 03) — define once, serve to both. The full solution; real
   infrastructure.

---

## 4. Point-in-time correctness (temporal leakage, in production clothes)

The subtler killer. You're building training data for "did this user book on **March 1st**?" You join in
the user's `total_bookings` feature... **as it is today, in July.**

**You just leaked the future.** A user who booked 50 times *after* March looks, to your model, like a
heavy booker *on March 1st.* Your offline AUC is spectacular. Production is a disaster, because at
prediction time you don't get to know the future.

**The rule: every feature in a training row must have the value it had *at that moment*.** Reconstructing
that from a mutable table is genuinely hard — it's called a **point-in-time correct join**, and it's the
main thing feature stores exist to do.

> **Notice how §3's fix solves this too:** if you **log features at serving time**, they're point-in-time
> correct **by construction** — they *were* the values at that moment. That's why Rule #29 is such a good
> answer: one practice, two of the worst bugs in production ML, both eliminated.

---

## 5. Embeddings as features

The scalable answer to high-cardinality categoricals (ML topic 02: one-hot on 10M user IDs is absurd).

- **Learned embeddings** — a dense vector per user/item, learned as part of the model. Handles millions of
  IDs, and captures similarity (similar items → nearby vectors — the DL topic 08 idea, applied).
- **Where they come from:** trained end-to-end in the ranker, or from a **two-tower** model (topic 08), or
  pretrained (text embeddings of item descriptions — GenAI topic 05).
- ⚠️ **Cold start:** a brand-new item has no embedding, or a random one. **You must have a fallback** —
  content-based features (category, text, image) that work with zero interaction history. Naming this is
  important, because cold start is often the majority of the interesting traffic.
- **They're also your retrieval mechanism** — ANN search over item embeddings *is* candidate generation
  (topic 08).

---

## 6. Scale realities

- **Feature computation cost** — nightly batch over 10M users × 100 features is a real Spark job with a real
  bill and a real SLA. If it fails at 3am, your morning recommendations are stale (MLOps topic 05: this is a
  pipeline with retries and alerts).
- **Storage/serving** — an **online store** (Redis/DynamoDB) for millisecond lookups; an **offline store**
  (warehouse/parquet) for training. **That split is the feature store's whole shape.**
- **Feature bloat** — every feature is a dependency that can break upstream (MLOps topic 01's data
  dependencies). More features ⇒ more skew surface, more cost, more failure modes. **Prune ruthlessly** —
  use permutation importance (ML topic 07) and drop features that don't earn their keep. *"I'd rather have
  20 well-understood features than 500 fragile ones"* is a senior sentence.
- **Consistency vs freshness** — recomputing everything constantly is expensive; stale features are wrong.
  Pick per feature, deliberately.

---

## 7. Code

```python
# The shape that matters: ONE definition, used by both paths.
# This alone prevents most training/serving skew (§3).

def user_features(user_id: str, now: datetime, store) -> dict:
    """Single source of truth. Imported by BOTH the training job and the serving API."""
    profile = store.get_user(user_id)                     # precomputed nightly (batch)
    recent  = store.get_recent_events(user_id, now, hours=1)   # streaming (near-real-time)
    return {
        "account_age_days":  (now - profile.created_at).days,
        "watch_rate_30d":    profile.watch_rate_30d,      # ← precomputed! never aggregate per-request
        "clicks_last_hour":  len(recent),
        "hour_of_day":       now.hour,                    # request-time, trivially cheap
    }

# --- SERVING ---
feats = user_features(uid, datetime.utcnow(), store)
score = model.predict(feats)
log_features(request_id, feats, score)        # ⭐ RULE #29: log EXACTLY what the model saw

# --- TRAINING (later) ---
# Don't recompute history — read the logged features and join the outcome label.
# Skew: impossible. Point-in-time correctness: free.
df = read_feature_logs().join(read_outcomes(), on="request_id")
```

---

## 8. Key Takeaways

- **Categorize features systematically:** user · item · ⭐**user×item interaction** (most predictive, most
  forgotten) · context · **sequence/recent-history** (captures *current intent*, often the strongest signal).
- **Freshness determines computation:** static/batch → nightly + lookup · near-real-time → streaming ·
  request-time → computed live. **Precompute everything you can.** Never aggregate 30 days of history inside
  a request handler.
- ⚠️ **Training/serving skew is the #1 production ML bug** — the same feature logic implemented twice,
  differing subtly, failing **silently**. ⭐ **The best fix: log features at serving time and train on those
  logs (Rule #29).** Then a **shared feature library**, then a **feature store**.
- **Point-in-time correctness:** every training row's features must hold the values they had *at that
  moment* — otherwise you leak the future and get glorious offline numbers that die in production.
  **Rule #29 gives you this for free**, which is why it's such a strong answer.
- **Embeddings** handle high-cardinality IDs, capture similarity, and double as your **retrieval**
  mechanism — but ⚠️ **always have a content-based cold-start fallback.**
- **Scale:** offline store for training + online store for serving · feature pipelines are real jobs that
  page you at 3am · **prune features ruthlessly** — each one is a dependency and a skew surface.

---

## 9. Check Your Understanding

1. Name the five feature categories with an example each. Which is most predictive and most often forgotten,
   and *why* can't user or item features alone express it?
2. Why do recent-sequence features often beat long-term aggregates?
3. Sort these by how you'd compute them: user's country · items clicked this session · item's clicks in the
   last hour · user's 90-day purchase rate.
4. What's wrong with computing a 30-day average in the request handler? Be specific about the numbers.
5. Explain training/serving skew: how it arises, why it's silent, and what the root cause is.
6. What is Rule #29, and why is it the best practical fix? What *second* problem does it also solve?
7. Explain point-in-time correctness with the March/July booking example. Why is offline AUC misleading here?
8. Why are embeddings the answer to 10M user IDs? What's the cold-start problem and the fallback?
9. Give three reasons to prune features rather than add them.
10. What's the offline/online store split for, and which serves which?

**Try it hands-on:**
- Take a model you've built. **Write down how each feature would be computed at serving time.** Find the one
  you can't compute in time, or would compute slightly differently. **That's your skew bug, found on paper
  before it cost you two weeks.**
- Implement the `user_features` pattern above: one function, called by both a "training" path and a
  "serving" path. Feel how the shared definition makes the bug impossible.

---

### What's next
→ **05 · Model Selection & Training Strategy** — which model, and (more importantly) why the answer almost
always starts with something boring.

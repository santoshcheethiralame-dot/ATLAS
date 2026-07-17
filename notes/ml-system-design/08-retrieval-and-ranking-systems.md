# 08 · Retrieval & Ranking Systems

> **Read top to bottom. This is the most valuable note in the track.** The two-stage
> **retrieval → ranking** pattern is the backbone of essentially every large recommender, search engine, and
> feed. Learn it properly and you can draw a credible architecture for *most* ML system design questions in
> the first five minutes.

---

## 1. Why two stages exist (the arithmetic forces it)

The problem, stated with numbers:
- **1,000,000 items** in the catalogue.
- **~60ms** to rank (topic 07's budget).
- Your good ranking model takes **~1ms per item.**

**1M items × 1ms = 1,000 seconds.** You have 0.06. **You are off by four orders of magnitude.**

So you cannot score everything with a good model. But you also can't use a *bad* model on everything and
call it a day. **The resolution — and it's the whole idea:**

> **Use a cheap model to get from 1M → 500, then an expensive model to order those 500.**

```
   1,000,000 items
        │
        ▼   ⚡ CANDIDATE GENERATION (RETRIEVAL)     ~10ms
        │   cheap · approximate · optimize RECALL
        │   "don't miss the good stuff"
        ▼
      ~500 candidates
        │
        ▼   🎯 RANKING                              ~50ms
        │   expensive · precise · optimize PRECISION/ORDER
        │   "get the top few exactly right"
        ▼
      ~20 ranked items
        │
        ▼   🔀 RE-RANKING                           ~5ms
        │   diversity · freshness · business rules
        ▼
      final slate
```

**The insight to state out loud:** the two stages have **different jobs and therefore different metrics.**
Retrieval optimizes **recall** (did the good item make it into the 500? a miss here is *unrecoverable* — the
ranker never sees it). Ranking optimizes **precision/order** (is the best of those 500 at position 1?).
**Confusing the two is the classic mistake.**

---

## 2. Stage 1: Candidate Generation (Retrieval)

**Job:** 1M → ~500, in ~10ms, without missing the good stuff.

### 2.1 The classic answer: multiple retrieval sources, unioned
Real systems don't use one retriever — they **union several cheap ones**, each with a different bias:
- **Embedding/ANN retrieval** — nearest items to the user's embedding (§2.2). The personalized workhorse.
- **Collaborative filtering** — "users like you also watched..." (item-item co-occurrence, precomputed).
- **Popularity / trending** — the cold-start floor (topic 05).
- **Recency** — new items (essential for news; also feeds exploration, topic 03).
- **Follows/subscriptions** — explicit user signals.
- **Content/metadata match** — same category, same creator.

> **Saying "I'd union several retrieval sources, each covering a different failure mode, then dedupe"** is a
> strong answer — it's what actually happens, and it shows you know one retriever always has blind spots.

### 2.2 The two-tower model (⭐ know this cold)
The architecture built specifically for retrieval, and **its shape is entirely dictated by the latency
constraint:**

```
   USER TOWER                          ITEM TOWER
   (user features, context)            (item features)
        │                                   │
     [ neural net ]                    [ neural net ]
        │                                   │
   user embedding  ─────  dot product  ───  item embedding
        │                                   │
   computed LIVE (1 per request)       PRECOMPUTED for all 1M items
                                       and loaded into an ANN index
```

**Why it's shaped this way — this is the key insight:** because the towers are **separate** and only meet at
a **dot product**, the item side has **no dependency on the user.** So you can compute all 1M item
embeddings **offline**, index them once (topic 07's precompute rule), and at request time only encode the
*user* and do an **ANN lookup** (GenAI topic 05's HNSW — the same machinery, different application).

**1M dot products would be ~10ms of brute force; ANN makes it ~1ms.**

⚠️ **And here's the trade-off you must state:** the towers can't see each other until the very end, so the
model **cannot learn fine-grained user×item interactions** (topic 04's most predictive feature category!).
Every interaction must be squeezed through a single dot product.

> **That limitation is exactly why stage 2 exists.** The ranker *can* look at user and item together —
> that's the whole division of labour. **"Two-tower for retrieval because item embeddings precompute; a
> cross-feature ranker for the top 500 because that's where interactions matter"** is the sentence that
> shows you understand the architecture rather than reciting it.

**Training it:** positives = interactions; negatives = **sampled** (topic 05 — mix random + hard negatives;
in-batch negatives are the standard efficient trick).

---

## 3. Stage 2: Ranking

**Job:** order ~500 items precisely, in ~50ms. Now you can afford to be expensive — **500 × 0.1ms = 50ms.**

**What changes vs retrieval:**
- **You can use the good features** — especially **user×item interaction features** (topic 04), which
  two-tower structurally couldn't.
- **You can use a heavy model** — GBDT on rich features, or a neural ranker (Wide & Deep, DLRM), or
  multi-task (topic 05).
- **You optimize order, not membership** — NDCG@k, not recall (topic 06).

**Learning to Rank — the framing to know:**
- **Pointwise** — predict P(click) per item independently, sort by score. **Simple, standard, and what most
  production systems actually do.** (Because it turns ranking into plain classification, and everything from
  ML topic 04 applies.)
- **Pairwise** — learn "A should rank above B" (RankNet, LambdaRank). Directly models order.
- **Listwise** — optimize the whole list's metric (NDCG) directly (LambdaMART). Most principled, most
  complex.

> **The honest answer: start pointwise.** It's simple, well-understood, and strong. Mention pairwise/listwise
> to show you know they exist and *why* (they optimize the ordering you're actually measured on) — and then
> justify starting simple (Rule #4, topic 05).

**Multi-task ranking** is where real systems land (topic 02): predict click, watch, like, and report from
one model, then combine with tuned weights.

---

## 4. Stage 3: Re-ranking (where the product lives)

The stage candidates forget, and where a *lot* of product value sits. The top-ranked 20 items by pure score
might be **20 near-identical videos from the same creator.** Technically optimal. Terrible experience.

Re-ranking applies:
- **Diversity** — don't show 10 items from one creator/category. (**MMR — Maximal Marginal Relevance** —
  balances relevance against dissimilarity to what's already selected. Nice name to drop.)
- **Freshness** — inject new/trending content.
- **Business rules** — sponsored slots, contractual obligations, regional licensing.
- **Filters** — already-seen, blocked, age-restricted, out-of-stock.
- **Exploration** — inject some uncertain items to gather data (⭐ topic 03's feedback-loop fix, appearing
  as a concrete architectural slot — this is *where* exploration actually happens).
- **Fairness** — creator-side exposure, avoiding rich-get-richer.

> **Naming diversity and exploration here is a strong signal:** it shows you know that "rank by predicted
> relevance" is *not* the product, and that the feedback loop needs a place to be broken.

---

## 5. Putting the pattern to work

**The reason this note matters:** the same skeleton answers most questions. Swap the nouns:

| Question | Retrieval | Ranking | Re-rank |
|---|---|---|---|
| **YouTube recs** | two-tower + subscriptions + trending | multi-task (watch/like/report) | diversity, freshness |
| **Search** | inverted index (BM25) + embedding retrieval | learning-to-rank on query×doc features | dedupe, freshness |
| **Feed ranking** | follows + trending + embedding | multi-task engagement | diversity, ads, recency |
| **Ads CTR** | targeting/eligibility filters | **calibrated** P(click) (topic 05!) × bid | auction, pacing |
| **E-commerce** | category + embedding + co-purchase | P(purchase), margin-aware | inventory, diversity |

**The variation worth noticing:** **ads doesn't rank by P(click) — it ranks by expected value (P(click) ×
bid)**, which is *why* calibration is non-negotiable there and irrelevant for a pure feed. That's the kind
of detail that lands.

**And when do you *not* need two stages?** ⭐ When the candidate set is genuinely small. Restaurants *in one
city* (~50K, and geo-filtered to ~500) may not need retrieval at all — a filter plus a good ranker is the
whole system. **Reasoning from your actual numbers rather than reciting the pattern is the senior move**
(topic 02's restaurant example).

---

## 6. Code

```python
# The whole pattern, in one function.

async def recommend(user_id, context, k=20):
    # ---------- STAGE 1: RETRIEVAL — cheap, parallel, optimize RECALL ----------
    user_emb = user_tower(get_user_features(user_id), context)   # live: 1 forward pass
    candidates = union(await asyncio.gather(
        ann_index.search(user_emb, k=300),        # item embeddings PRECOMPUTED offline
        collaborative_filter(user_id, k=100),     # "users like you"
        trending(context.region, k=50),           # cold-start floor + freshness
        subscriptions(user_id, k=50),             # explicit signal
    ))                                            # ≈ 500 after dedupe. Each source covers
                                                  # a different blind spot.

    # ---------- STAGE 2: RANKING — expensive, optimize ORDER ----------
    feats = build_features(user_id, candidates, context)   # ⭐ user×item interactions live HERE
    scores = ranker.predict(feats)                          # multi-task heads
    ranked = combine(scores, w_click=1.0, w_watch=2.0, w_like=0.5, w_report=-5.0)  # topic 02

    # ---------- STAGE 3: RE-RANK — where the product lives ----------
    final = mmr_diversify(ranked, lambda_=0.7)      # don't show 20 videos from one creator
    final = apply_filters(final, seen=user.seen, blocked=user.blocked)
    final = inject_exploration(final, epsilon=0.05)  # ⭐ break the feedback loop (topic 03)
    return final[:k]
```

---

## 7. Key Takeaways

- ⭐ **Two stages exist because of arithmetic:** 1M items × 1ms ≫ your 60ms budget. **Cheap model 1M→500,
  expensive model orders the 500.**
- ⭐ **The stages have different jobs and different metrics: retrieval optimizes RECALL** (a miss is
  *unrecoverable* — the ranker never sees it); **ranking optimizes PRECISION/ORDER.** Confusing them is the
  classic error.
- **Retrieval = a union of several cheap sources** (embedding/ANN, collaborative filtering, trending,
  recency, follows), each covering a different blind spot.
- ⭐ **Two-tower's shape is dictated by latency:** separate towers meeting at a **dot product** ⇒ **item
  embeddings precompute offline and go in an ANN index**; only the user is encoded live. **The cost: it
  cannot model user×item interactions** — *which is exactly why the ranker exists.* That division of labour
  is the architecture.
- **Ranking** can afford rich **interaction features** and heavy/multi-task models. **Learning to rank:
  pointwise (start here — it's plain classification) → pairwise → listwise.**
- **Re-ranking is where the product lives:** **diversity (MMR)**, freshness, business rules, filters,
  fairness — and ⭐ **exploration**, which is the concrete architectural slot where topic 03's feedback loop
  gets broken.
- **The pattern generalizes** across recs/search/feed/ads/e-commerce — swap the nouns. **Ads is the
  instructive variant: it ranks by P(click) × bid, so calibration is mandatory there and irrelevant for a
  feed.**
- ⭐ **Don't apply it blindly** — if the candidate set is genuinely small (geo-filtered restaurants), a filter
  + ranker *is* the system. **Reason from your numbers.**

---

## 8. Check Your Understanding

1. Do the arithmetic that forces two stages. By what factor are you off?
2. Why does retrieval optimize recall and ranking optimize precision? Why is a retrieval miss
   *unrecoverable*?
3. Name five retrieval sources and the blind spot each one covers. Why union them?
4. Draw the two-tower architecture. **Why** does its shape allow item embeddings to be precomputed?
5. What can two-tower *not* learn, and why? How does the system compensate?
6. What can the ranker afford that retrieval can't? Name the most valuable feature category it unlocks.
7. Pointwise vs pairwise vs listwise — define each. Which should you start with, and why?
8. What does re-ranking do? Name four jobs, and explain MMR.
9. Where does exploration live architecturally, and which earlier problem does it solve?
10. Map the pattern onto search and onto ads. **Why does ads need calibration when a feed doesn't?**
11. When would you *not* use two stages? What's the general lesson?

**Try it hands-on:**
- Build the toy version: take any dataset with users and items, compute item embeddings, index them with
  FAISS, retrieve top-300 for a user, then rank those with a LightGBM model on interaction features.
  **You've built the architecture that runs YouTube, at 1/1,000,000 scale.**
- Measure it: what's your **recall@300** from retrieval (the ceiling the ranker inherits), and your
  **NDCG@10** after ranking? Watch how a retrieval miss is unfixable no matter how good the ranker is.
- Add MMR diversification and look at the before/after slates. The metric may dip; the list gets *better*.

---

### What's next
→ **09 · Case Studies & Common Pitfalls** — the pattern applied end-to-end to real problems, and the
failure modes that sink real systems.

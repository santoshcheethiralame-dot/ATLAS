# 09 · Case Studies & Common Pitfalls

> **The final note — read top to bottom.** Topics 01–08 gave you the framework and the pattern. This note
> puts them together on **real problems**, then catalogues the **failure modes** that sink real systems.
> Two worked designs, then the pitfalls list you should be able to recite.

---

## 1. Worked case A: Fraud detection at checkout

This one is chosen because **it breaks the recommender pattern** — and knowing when the pattern *doesn't*
apply is the real skill.

**Clarify (topic 02):** 10K transactions/sec · **<100ms hard budget** (it blocks the checkout!) · **0.1%
fraud** (extreme imbalance) · labels via chargebacks, **arriving 30–90 days later** · adversarial (fraudsters
adapt weekly) · false positives block real customers (expensive!), false negatives cost the transaction
amount.

**Frame:** binary classification, P(fraud | transaction). ⚠️ **Not ranking** — there's no slate. **No
retrieval stage** — there's one item to score. *Saying "the two-stage pattern doesn't apply here, there's
nothing to retrieve" is exactly the kind of judgment being tested.*

**The interesting decisions:**
- **Metric (topic 06):** not accuracy (99.9% by predicting "legit" — ML topic 04). **PR-AUC**, plus a
  cost-weighted threshold: `cost = FP × (customer_friction) + FN × (transaction_value)`. ⭐ **The threshold
  is a business decision, not a model one** — and it should vary by transaction value. A ₹500 purchase and a
  ₹5,00,000 purchase deserve different thresholds.
- **Labels (topic 03):** the 30–90 day delay is the *defining* constraint. You are **always training on a
  stale world while adversaries adapt.** Mitigate with fast proxy signals (manual review outcomes, customer
  reports) and **heavy drift monitoring** (MLOps topic 08) since you can't measure live accuracy.
- **Features (topic 04):** velocity features dominate ("cards used at this IP in the last hour", "this card's
  spend vs its own 30-day baseline"). These are **near-real-time streaming aggregates** — and they're the
  hardest engineering piece.
- **Model (topic 05):** **gradient boosting.** Tabular, fast, interpretable — and ⚠️ **explainability may be
  legally required** ("why was I declined?").
- **Adversarial twist:** ⭐ **feedback loop with a hostile agent** — you block a pattern, fraudsters change
  it, your training data no longer contains it, the model forgets, they return. **This is unique to
  adversarial domains and worth naming.** Fix: retrain often, keep known-fraud examples in the training set
  permanently, run rules alongside the model.
- **Serving (topic 07):** <100ms with a hard fallback — ⭐ **if the model times out, what do you do?** You
  cannot fail the checkout. Answer: fall back to a rules engine, or approve-and-review. *Saying "I'd rather
  approve a risky transaction than break checkout for everyone" shows product judgment.*
- **Human-in-the-loop:** don't auto-block — send the middle band to **manual review.** That review is also
  your **fast label source.** Beautiful: the safety mechanism *is* the label pipeline.

---

## 2. Worked case B: Feed ranking (the classic)

**Clarify:** 100M DAU · ~10K candidate posts per user (from follows) · 500ms budget · optimize long-term
retention, proxy = engagement · natural labels (likes, comments, dwell) · a fresh feed every visit.

**The design (topic 08's pattern, applied):**
- **Retrieval:** union of follows-since-last-visit + trending + embedding-based "you might like." ~10K → 500.
  ⚠️ **Note the catalogue is *already* small-ish** thanks to the follow graph — so retrieval is mostly a
  filter, not an ANN problem. **Reason from the numbers** (topic 08's last lesson).
- **Ranking:** **multi-task** — P(like), P(comment), P(share), P(dwell>30s), **P(report)** — combined as
  `score = Σ wᵢ·pᵢ − w_report·P(report)` with weights tuned by **online A/B** (topic 02).
- **Re-rank:** author diversity (don't show 10 posts from one person), ad slots, recency boost, **5%
  exploration.**
- **Eval (topic 06):** offline NDCG as a filter → **A/B test on engagement** → ⭐ **long-term holdout on
  retention.**

**The pitfalls that define this problem:**
- ⭐ **Engagement optimization is a trap.** Rage-bait and outrage genuinely maximize engagement. The model is
  *correct* and the product is *worse*. This is Goodhart (topic 01/02) with societal consequences. **The
  negative term (`−w·P(report)`) and satisfaction guardrails are not garnish — they're the design.**
- **Filter bubbles** — the feedback loop (topic 03) narrows what each user sees over months. Exploration and
  diversity are the counterweights.
- **Creator-side fairness** — rich-get-richer. New creators never get impressions, so never get data
  (topic 03's unshown-items problem, with livelihoods attached).
- **Novelty effects** (topic 06) — every feed change looks good for a week.

---

## 3. The pitfalls catalogue (recite these)

The failure modes, grouped. **Naming these unprompted in the last 5 minutes is what "senior" sounds like.**

### Data & labels
- ⚠️ **No negatives** — you logged clicks but not impressions (topic 03). Fatal and common.
- ⚠️ **Feedback loop / presentation bias** — training on your own past decisions; unshown items never
  learned.
- ⚠️ **Label delay** — training on a stale world (fraud, churn).
- ⚠️ **Survivorship bias** — you only see the outcomes of decisions you *made* (approved loans, not rejected
  ones).

### Leakage & correctness
- ⚠️ **Temporal leakage / point-in-time errors** (topic 04) — glorious offline numbers, dead in production.
- ⚠️ **Training/serving skew** (topic 04) — the #1 silent production bug. Fix: **log features at serving
  (Rule #29).**
- ⚠️ **Random splits** on temporal data (topic 06).

### Metrics
- ⚠️ **Accuracy on imbalanced data** — 99.9% and useless.
- ⚠️ **Proxy gaming** — clicks→clickbait, watch-time→rage-bait (the thread through the whole track).
- ⚠️ **Offline gains that vanish online** (topic 06) — you evaluated inside your old policy's world.
- ⚠️ **No guardrails** — shipping on one number.

### System
- ⚠️ **Latency ignored** — a better model that's slower can *lose* (topic 07). **Latency is a feature.**
- ⚠️ **Cold start unhandled** — often most of the interesting traffic (topic 05).
- ⚠️ **No graceful degradation** — the model times out and the page breaks.
- ⚠️ **No monitoring** — models rot silently (MLOps topic 08).

### Process
- ⚠️ **Starting complex** — violating Rule #4 (topic 05).
- ⚠️ **No baseline** — you can't tell if the model helps.
- ⚠️ **Optimizing the model when the data is the bottleneck** — the most common misallocation of effort in
  the field.

---

## 4. The five sentences that make a design sound senior

If you remember nothing else from this track:

1. **"Let me clarify the requirements first."** (topic 01/02 — the highest-leverage move.)
2. **"I'd start with a simple baseline — popularity+recency — to prove the pipeline and get a number."**
   (Rule #4.)
3. **"1M items and 60ms means I can't score everything, so: two-stage retrieval then ranking."**
   (Reasoning *from the numbers* — topic 08.)
4. **"Optimizing clicks alone gives clickbait, so I'd go multi-task with a negative term and retention
   guardrails."** (topic 02 — the proxy problem, and the thing that separates ML thinking from product
   thinking.)
5. **"Offline metrics are a filter; the A/B test is the truth — and I'd want a long-term holdout because
   short-term engagement wins can be long-term losses."** (topic 06.)

**Each of these is a trade-off stated out loud.** That's the entire rubric.

---

## 5. How to practice

**Reading this track is not enough** — the bottleneck is *fluency under time pressure*.

1. **Pick a question** (YouTube recs, Twitter feed, Uber ETA, harmful content detection, Airbnb search).
2. **Set a 45-minute timer.** Talk out loud. Draw the boxes.
3. **Force the first 8 minutes to be questions only.**
4. **Record yourself.** Listen back — you'll hear the monologue, the skipped trade-offs, the model-first
   jump.
5. **Then read a real writeup** of that system (the Evidently AI case-study database and Eugene Yan's
   `applied-ml` list are goldmines) and diff it against your design. **The diff is your curriculum.**
6. Repeat 4–5 times. **That's the whole preparation.**

**The reassuring truth:** there is no secret. The framework is topic 01, the pattern is topic 08, and the
rest is reps.

---

## 6. Key Takeaways

- **Knowing when the pattern *doesn't* apply is the real skill.** Fraud has no slate → **no retrieval
  stage**; it's a single-item classification under a hard latency budget with 90-day labels and an
  **adversarial feedback loop** (block a pattern → they change it → your data forgets it → they return).
- **Thresholds are business decisions**, not model outputs — and should vary by stakes (transaction value).
- **In fraud, the human review band *is* the fast label pipeline** — the safety mechanism doubles as the data
  source.
- **Feed ranking is the classic:** union retrieval → **multi-task ranking with a negative term** → re-rank
  for diversity/ads/exploration → A/B → **long-term holdout on retention.**
- ⭐ **Engagement optimization is a trap with real consequences** — the model is correct and the product gets
  worse. The negative term and guardrails **are the design**, not garnish.
- **Recite the pitfalls:** no negatives · feedback loops · label delay · **skew** · **temporal leakage** ·
  accuracy-on-imbalance · **proxy gaming** · offline-online gaps · **latency is a feature** · cold start · no
  degradation · no monitoring · starting complex · **no baseline** · **optimizing the model when the data is
  the bottleneck.**
- **The five senior sentences** are each a trade-off said out loud. That's the rubric.
- **Practice out loud, on a timer, then diff against a real writeup.** There's no secret — just reps.

---

## 7. Check Your Understanding

1. Why does fraud detection *not* use the two-stage pattern? What does that tell you about applying patterns?
2. Why is the fraud threshold a business decision, and why should it vary by transaction value?
3. Explain the adversarial feedback loop in fraud. Why does the model "forget," and what are three fixes?
4. The fraud model times out at 100ms. What do you do, and what does your answer reveal about product
   judgment?
5. How does the human-review band double as a label pipeline?
6. In feed ranking, why is the catalogue "already small," and what does that change?
7. Why is `−w·P(report)` in the scoring formula load-bearing rather than decorative?
8. Explain why engagement optimization can make the model *correct* and the product *worse*.
9. Name three creator-side/societal pitfalls of feed ranking, and tie each to an earlier topic.
10. Recite five pitfalls from the catalogue and the topic each comes from.
11. Say the five senior sentences from memory. What do they all have in common?

**Do this now:**
- Set a **45-minute timer** and design **harmful content detection** end-to-end, out loud. It's a great final
  exercise because it combines *everything*: extreme imbalance (topic 03), precision/recall trade-offs with
  real human stakes (topic 06), human-in-the-loop labelling (topic 03), adversarial actors (case A),
  latency (topic 07), and a proxy problem with no clean answer (topic 02).
- Then find a real writeup of how a platform actually does it, and **diff it against your design.**

---

## 🎓 ML System Design Track — Complete!

**the interview framework → framing & requirements → data & labels → features at scale → model selection →
evaluation → serving & latency → retrieval & ranking → case studies & pitfalls.**

The threads that tie it together:
1. **Clarify before you design.** Requirements determine the architecture. Everything downstream is
   determined by scale, latency, and the objective — and candidates who skip this design the wrong system
   beautifully.
2. **Start simple, justify complexity.** Rule #4. A heuristic baseline proves the pipeline and gives you the
   number every later decision is measured against.
3. **Every metric is a proxy, and every proxy is gameable.** Clicks→clickbait; watch-time→rage-bait. This is
   **Goodhart**, and it's the same idea you met in ML topic 01 and AI Safety topic 01. **Multi-objective,
   negative terms, guardrails, long-term holdouts.**
4. **The system creates its own training data.** The feedback loop is the deepest idea in the track — it
   drives presentation bias, filter bubbles, cold-start starvation, and why offline evaluation lies.
   **Exploration is the price you pay for information.**
5. **Reason from the numbers.** 1M items × 1ms vs a 60ms budget *forces* two-stage. 50K city-scoped
   restaurants doesn't. **Don't recite patterns — derive them.**
6. **State the trade-off, every time.** That is the entire rubric.

→ **Next:** **Reinforcement Learning** — the last of the three.

# 06 · Evaluation: Offline & Online

> **Read top to bottom.** Here's the uncomfortable fact this note is built around: **your offline metric
> going up does not mean your product got better.** The two are correlated, loosely, and the gap between
> them is where careers are made and quarters are lost. This is the topic that separates "I trained a model"
> from "I shipped a system."

---

## 1. The two worlds

```
   OFFLINE                                    ONLINE
   ─────────                                  ──────
   historical logged data                     real users, right now
   fast (minutes), cheap, safe                slow (1-2 weeks), expensive, risky
   run 50 experiments a day                   run a handful a quarter
   AUC, NDCG, RMSE                            clicks, revenue, retention
   ↓                                          ↓
   "is this model worth testing?"             "did this actually help?"
   A FILTER                                   THE TRUTH
```

**The relationship to internalize:** offline evaluation is a **cheap filter**, not a verdict. It exists to
stop you wasting precious online experiment slots on bad ideas. **Online is the only place "better" is
actually defined.**

**And they disagree constantly.** A model with better AUC routinely loses an A/B test. That's not a bug in
your process — it's the normal state of affairs, and §3 explains why.

---

## 2. Offline evaluation

### 2.1 Pick a metric that matches the task
- **Classification** → AUC-ROC, or **PR-AUC when positives are rare** (ML topic 04 — fraud, ads).
- **Regression** → RMSE/MAE.
- **⭐ Ranking** → this is what you'll be asked about:
  - **Precision@k / Recall@k** — of the top k, how many are relevant? Simple; **ignores order within k.**
  - **MRR (Mean Reciprocal Rank)** — how high is the *first* relevant item? Good when there's **one right
    answer** (a search for a specific thing).
  - **MAP** — averages precision across all relevant items.
  - **NDCG@k** — ⭐ **the default for ranking.** It handles **graded relevance** (a perfect match beats an
    okay one, which beats junk) and applies a **positional discount** (a hit at rank 1 is worth more than at
    rank 10, because that's how users actually behave). **"NDCG@10, because relevance is graded and position
    matters" is the answer.**

### 2.2 ⚠️ Splitting: by time, always
**Never random-split** anything with temporal structure. Train on Jan–May, test on June. Random splitting
lets the model see the future (ML topic 02's leakage) and inflates every number you report.

**Also:** split by **user** where appropriate, and beware **popularity bias** in your test set — a model
that just predicts "popular" scores well offline and adds nothing.

### 2.3 ⚠️ The deepest offline problem: you're evaluating on your own decisions
Your logs only contain **items your current system chose to show** (topic 03's feedback loop). So:

- **You cannot evaluate a genuinely different model offline.** If your new model wants to recommend item X,
  and the old system never showed X, **you have no data about X.** You literally cannot score that
  recommendation. Your offline metric is only meaningful *within the old system's world*.
- This is why **offline gains shrink or vanish online** — you measured on a biased sample of the universe.

**Partial fixes worth naming:** **counterfactual evaluation / off-policy estimation** (inverse propensity
weighting — reweight logged data by how likely the *old* system was to show each item, to estimate how a
*new* policy would do), and **random holdout traffic** (a small slice served randomly gives you unbiased
evaluation data — you *pay* for it in engagement, and it's usually worth it).

> **Saying "my offline evaluation is biased by the logging policy, so I'd hold out random traffic for
> unbiased eval" is a top-percentile interview moment.** It shows you understand that the data is *made*, not
> found.

---

## 3. Why offline and online disagree

Worth being able to list — it's the crux of this note:
1. **Distribution shift** — offline data came from the old model's choices (§2.3).
2. **You're optimizing a proxy** — AUC ≠ clicks ≠ satisfaction ≠ retention (topic 02's ladder; every rung
   leaks).
3. **System effects** — the new model is 40ms slower, so the page feels sluggish, so engagement drops. **The
   model got better; the product got worse.** Latency is a feature.
4. **Feedback loops** — online, the model changes user behaviour; offline it can't.
5. **Novelty and primacy effects** — users react to *change* itself. Something new gets clicks for being
   new; a redesign gets resisted for being different. **Both fade** — which is why you don't call an A/B test
   on day two.
6. **Position/presentation effects** that offline data can't capture.

---

## 4. Online evaluation

### 4.1 A/B testing (the gold standard)
Randomly split users: control gets v1, treatment gets v2. Compare business metrics. **This is the only way
to know if the model actually helped.**

**The things that actually matter in practice:**
- **⚠️ Randomize by *user*, not by request.** Otherwise the same person sees both versions, the experience is
  incoherent, and your units aren't independent.
- **Power/sample size** — decide *before* you start how long it must run to detect the effect you care
  about. Small effects need enormous traffic.
- **⚠️ Don't peek.** Checking daily and stopping when it goes significant **massively inflates false
  positives.** Fix the duration up front (or use sequential-testing methods designed for it).
- **Run at least 1–2 weeks** — to cover weekly seasonality and let novelty effects decay (§3.5).
- **Guardrail metrics** — the launch decision isn't one number. *Engagement up 2%, but latency +50ms and
  complaints +5%?* **Don't ship.**
- **A/A tests** — run the same version against itself. If it shows a "significant" difference, **your
  experiment infrastructure is broken.** Cheap, humbling, essential.
- **Multiple comparisons** — test 20 metrics and one will be "significant" by chance. Correct for it.

### 4.2 Safer rollouts (MLOps topic 07, in design clothes)
- **Shadow** — run the new model on live traffic, serve the old one's answers, compare. **Zero user risk;
  validates the engineering** (latency, crashes) before any behavioural bet.
- **Canary** — 1% → 5% → 25% → 100%, watching guardrails at each step. **Limits the blast radius.**
- **Interleaving** — ⭐ **a ranking-specific gem:** instead of showing user A list-1 and user B list-2,
  **blend both models' results into a single list for the same user** and see which model's items get clicked.
  Because it's *within-user*, it's dramatically more **sensitive** — needs far less traffic to detect a
  difference. Great answer for "you don't have millions of users."

### 4.3 Bandits
When you have many variants and want to **exploit while you explore**, multi-armed bandits shift traffic
toward winners automatically instead of waiting for a fixed A/B to finish. Better for many-variant
optimization (thumbnails, copy); worse when you need a clean, interpretable causal estimate.

---

## 5. The full evaluation ladder

The honest end-to-end process:
```
   1. Offline metric        → is this even worth testing?         (a cheap filter)
   2. Shadow deployment     → does it run correctly at scale?     (zero risk)
   3. Interleaving / canary → is it broken? is ranking better?    (small blast radius)
   4. A/B test              → did the BUSINESS improve?           (the truth)
   5. Long-term holdout     → did it still help after 3 months?   (the honest truth)
```

**Step 5 is the one almost nobody does and everyone should mention.** Short-term engagement wins can be
long-term losses (clickbait works... until users leave). A **long-term holdout** — a slice of users kept out
of aggressive optimization — is how you catch that. **It's the direct antidote to topic 02's proxy problem.**

---

## 6. Key Takeaways

- **Offline is a cheap filter; online is the truth.** They disagree constantly, and that's normal.
- **Ranking metrics: NDCG@k is the default** — it handles **graded relevance** and applies a **positional
  discount.** MRR when there's one right answer; Precision@k when order within k doesn't matter.
- ⚠️ **Split by time, never randomly.** Random splits leak the future.
- ⭐ **Your offline data only contains what your current system chose to show** — so you **cannot properly
  evaluate a genuinely different model offline**, and offline gains shrink online. Fixes: **counterfactual/
  off-policy estimation (IPW)** and **random holdout traffic** for unbiased eval.
- **Why they diverge:** distribution shift · proxy metrics · **system effects (a slower model can lose even
  while being more accurate — latency is a feature)** · feedback loops · **novelty/primacy effects that
  fade.**
- **A/B testing:** randomize **by user** · fix the duration and **don't peek** · run ≥1–2 weeks · **guardrail
  metrics decide launches, not one number** · run **A/A tests** to validate your infra · correct for multiple
  comparisons.
- **Safer rollouts:** **shadow** (zero risk, validates engineering) → **canary** (limits blast radius) →
  **interleaving** (⭐ within-user blending; far more sensitive — great when traffic is limited).
- **The ladder: offline → shadow → interleave/canary → A/B → long-term holdout.** The last one is the
  antidote to proxy gaming, and almost nobody does it.

---

## 7. Check Your Understanding

1. What is offline evaluation *for*, if it isn't the verdict?
2. Why is NDCG@10 the default ranking metric? Name its two properties. When would you use MRR instead?
3. Why must you split by time? What earlier ATLAS concept is this?
4. Explain why you cannot fairly evaluate a genuinely different model on your existing logs. What is the
   root cause, and which topic-03 idea is it?
5. Name two partial fixes for logging-policy bias, and what each costs.
6. List five reasons offline and online disagree. Which one involves the model being *more accurate but
   worse*?
7. What are novelty and primacy effects, and what do they imply about test duration?
8. Why randomize by user rather than by request?
9. Why is peeking at an A/B test and stopping early a problem?
10. What's an A/A test and what does a "significant" result in one tell you?
11. Explain interleaving. Why is it so much more sensitive, and when is that decisive?
12. What is a long-term holdout, why does almost nobody run one, and which earlier problem does it solve?
13. Order the full evaluation ladder and say what each rung answers.

**Try it hands-on:**
- Take a ranking model and compute Precision@10 *and* NDCG@10. Construct two orderings with identical
  Precision@10 but very different NDCG. **Now you understand what the positional discount buys.**
- Design an A/B test on paper for a real change: the hypothesis, the primary metric, the **guardrails**, the
  randomization unit, the required duration, and **the decision rule you commit to in advance.** Writing the
  decision rule *before* seeing data is the whole discipline.

---

### What's next
→ **07 · Serving, Latency & Scale** — the engineering half: how the prediction actually reaches the user in
200ms, and why that constraint reshapes the design.

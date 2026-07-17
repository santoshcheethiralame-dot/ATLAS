# 05 · Model Selection & Training Strategy

> **Read top to bottom.** This is the topic candidates *want* to start with, and it's deliberately the
> fifth. Now that you have a framing (02), labels (03), and features (04), the model question becomes
> answerable — and the answer is usually **more boring than you'd like.** That boringness is the lesson.

---

## 1. Rule #4: keep the first model simple

Google's Rule #4 is blunt: **keep the first model simple and get the infrastructure right.**

**Why this isn't laziness — it's sequencing.** Your first launch has to prove that the *pipeline* works: data
flows in, features compute, training runs, the model deploys, predictions serve, logs come back, metrics
move. **If all of that works, a mediocre model still ships value.** If any of it is broken, a brilliant model
ships nothing.

So the honest progression:

```
   1. HEURISTIC          popularity + recency, or a hand-written rule
        ↓                (ships in a week; gives you a BASELINE and working infra)
   2. SIMPLE ML          logistic regression / gradient boosting on good features
        ↓                (usually captures most of the achievable lift)
   3. COMPLEX ML         neural nets, embeddings, two-tower, multi-task
                         (only once 1 & 2 are exhausted and the infra is solid)
```

> **The interview line:** *"I'd ship popularity+recency first to validate the pipeline and establish a
> baseline. Then logistic regression on the features from step 4 — that's typically most of the lift. Then
> I'd justify neural complexity against that number."*
>
> That sounds unambitious. **It reads as senior**, because everyone experienced has watched a fancy model
> lose to a well-tuned simple one — or worse, watched it never ship because the plumbing wasn't there.

---

## 2. Choosing the model class

### 2.1 The honest defaults
- **Tabular / structured features → gradient boosting (XGBoost/LightGBM).** ML topic 09 already told you:
  **it beats deep learning on tabular data**, trains in minutes, needs no scaling, and is hard to
  misconfigure. **For CTR/ranking on structured features, this is a genuinely strong production answer**,
  not a compromise. Say so.
- **Sparse, high-cardinality IDs + interactions → neural.** Once "which user × which item" matters and IDs
  are in the millions, embeddings (topic 04) beat feature-crossing by hand. This is where DL earns its keep.
- **Unstructured input (text/image/audio) → deep learning**, almost always via a **pretrained** model
  (DL topic 03's transfer learning — you're not training from scratch).
- **Sequences (session history) → sequence models.** RNN/transformer over the last N interactions
  (DL topics 04–07). Strong when *current intent* dominates.

### 2.2 The named architectures worth knowing
- **Wide & Deep** — the **wide** part (linear on crossed features) **memorizes** specific combinations
  ("users who bought X also buy Y"); the **deep** part **generalizes** via embeddings. **Memorization +
  generalization in one model** — a genuinely useful mental frame, and a great name to drop.
- **Two-tower** — separate user and item encoders, scored by a dot product. **Its whole point is that item
  embeddings can be precomputed and ANN-indexed** → it's a *retrieval* architecture (topic 08).
- **DLRM / DeepFM / DCN** — the CTR-prediction family: embeddings + explicit feature interactions.
- **Multi-task** — one model, several heads (P(click), P(watch), P(like)). **What real rankers converge on**
  (topic 02's multi-objective) — and it's cheaper than several models *and* the tasks regularize each other.

> **The trade-off to state:** more complex model ⇒ better ceiling, **worse latency, worse debuggability,
> more infra, slower iteration.** Justify complexity against the baseline number, not against fashion.

---

## 3. The training strategy questions

**Retraining cadence** — the question people forget:
- How fast does the world move? News: hourly. Movies: weekly. **Fraud: as fast as you can, because
  adversaries adapt** (but topic 03: your labels are 90 days old — an uncomfortable tension worth naming).
- **Full retrain vs incremental/warm-start?** Full is simpler and safer; incremental is cheaper and fresher
  but can drift and accumulate weirdness.
- Trigger: schedule, new data volume, or **drift detection** (MLOps topics 05/08).

**Training data window** — how much history? **Recent data is more relevant; old data is more plentiful.**
Options: a sliding window, or **time-decay weighting** (recent examples count more). Seasonality argues for
keeping a full year.

**Negative sampling** (⭐ specific to retrieval/CTR): with 1M items and one positive, you can't use all
999,999 as negatives.
- **Random negatives** — easy; the model learns "not obviously irrelevant."
- **Hard negatives** — items that *were* shown/retrieved but not clicked. **Much more informative** — this is
  what forces the model to make fine distinctions.
- **The standard recipe: mix random + hard negatives.** All-hard is unstable; all-random is too easy.
  ⚠️ **And remember topic 03's calibration point** — heavy negative downsampling skews your predicted
  probabilities, so recalibrate if you need real ones (ads bidding does).

**Calibration** — do you need a **probability** or just an **ordering**?
- **Ranking** → only the order matters. Calibration is irrelevant.
- **Ads bidding / expected-value decisions** → you need P(click) to *mean* 0.03. **Calibration is
  essential** (Platt scaling / isotonic regression).
- Knowing which case you're in — and saying it — is a strong signal.

---

## 4. Cold start (name it before they ask)

Cold start is often *most* of the interesting traffic, and it's where designs are won.

**New user:**
- Fall back to **popularity** (the non-personalized baseline you already built in §1 — nice payoff).
- **Onboarding**: ask for a few preferences explicitly.
- **Context-only** personalization: location, device, time, referrer — you know *something*.
- Use **demographic/lookalike** priors, then blend into personalized as signal accrues.

**New item:**
- **Content-based features** (category, text/image embeddings — topic 04's fallback). You can place a new
  item in embedding space *before anyone has touched it.*
- **Forced exploration** — deliberately give new items impressions to gather signal. ⭐ **Note this is
  topic 03's feedback loop, appearing as a design requirement:** without exploration, a new item never gets
  shown, never gets data, and never gets shown. **You must spend a little engagement to buy information.**

**The framing that impresses:** *"I'd design the system as a blend that degrades gracefully — full
personalization when signal exists, context-only when it doesn't, popularity as the floor. Cold start isn't
a special case bolted on; it's the default the system falls back to."*

---

## 5. Worked example: a video ranker

- **Framing (02):** P(watch ≥ 50%) → binary classification, rank by score.
- **v0 — heuristic:** popularity × recency. Ships in a week. **Baseline established, pipeline proven.**
- **v1 — LightGBM** on the topic-04 features (user rate, item popularity, user×creator affinity,
  time-of-day). Beats v0 by X%. **This is a real, shippable, production system.**
- **v2 — two-tower retrieval + a neural ranker**, once the catalogue makes exhaustive scoring impossible
  (topic 08).
- **v3 — multi-task** heads (click, watch, like, report) combined with tuned weights — because v1/v2
  optimizing clicks alone produced clickbait (topic 02's proxy problem, arriving on schedule).
- **Retraining:** daily full retrain; hourly incremental for trending items.
- **Cold start:** popularity floor + content embeddings + 5% exploration traffic.

**That progression — with a reason for each step — is a better answer than any single architecture.**

---

## 6. Key Takeaways

- ⭐ **Rule #4: keep the first model simple and get the infrastructure right.** A mediocre model on a working
  pipeline ships value; a brilliant model on a broken pipeline ships nothing. Progress:
  **heuristic → simple ML → complex ML**, justifying each step against the last one's number.
- **Defaults:** tabular → **gradient boosting** (genuinely beats DL here — a strong answer, not a
  compromise) · sparse IDs + interactions → **neural embeddings** · unstructured → **pretrained** deep
  models · sequences → sequence models.
- **Names to know:** **Wide & Deep** (memorization + generalization), **two-tower** (built for precomputed
  ANN retrieval), DLRM/DeepFM (CTR family), **multi-task** (what real rankers become).
- **Training strategy:** **retraining cadence** matched to how fast the world moves · **data window**
  (recent vs plentiful; time-decay) · ⭐ **negative sampling** — mix **random + hard negatives** (hard ones
  force fine distinctions) · and **calibration** — needed for **bidding/expected value**, irrelevant for
  pure **ranking**. Know which you're in.
- **Cold start is not an edge case — it's the default the system falls back to.** New user → popularity /
  onboarding / context-only. New item → **content features** + **forced exploration** (which is topic 03's
  feedback loop appearing as a requirement: spend engagement to buy information).
- **Always state the complexity trade-off:** better ceiling vs worse latency, debuggability, infra, and
  iteration speed.

---

## 7. Check Your Understanding

1. State Rule #4 and explain why it's sequencing rather than laziness.
2. Why does "I'd ship popularity+recency first" read as *senior*?
3. When is gradient boosting the right production answer? Why isn't that a compromise?
4. When do neural nets genuinely earn their keep over GBDT?
5. Explain Wide & Deep. What does each half contribute?
6. What is the two-tower architecture *for*, structurally? (Hint: what can you precompute?)
7. Why do real rankers become multi-task? Name two benefits beyond the metric.
8. What are hard negatives, why are they more informative, and why not use only them?
9. When does calibration matter and when is it irrelevant? Give a concrete example of each.
10. Give three strategies each for new-user and new-item cold start.
11. How is forced exploration connected to topic 03's feedback loop? What's being traded?
12. Sketch the v0→v3 progression for a ranker, with a *reason* for each step.

**Try it hands-on:**
- Take a dataset and build the actual ladder: popularity baseline → logistic regression → LightGBM → a small
  neural net. **Record the metric at each step and the time it took you.** You'll usually find the jump from
  heuristic→GBDT is huge and GBDT→neural is small. **That experience is what makes Rule #4 believable
  instead of just quotable.**
- Train a model with random negatives, then with hard negatives, and compare. Feel the difference.

---

### What's next
→ **06 · Evaluation: Offline & Online** — the gap between "my AUC went up" and "the business got better,"
and why only one of those is real.

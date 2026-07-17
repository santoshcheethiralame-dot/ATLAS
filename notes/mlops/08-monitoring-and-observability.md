# 08 · Monitoring & Observability

> **Read top to bottom.** This is the note that **closes the MLOps loop** (topic 01) and, honestly, the
> most important one in the track. Here's the whole reason it exists: **your model will get worse over
> time, silently, while every dashboard stays green and no error is ever thrown.** Regular software breaks
> loudly. ML rots quietly. Explained plainly.

---

## 1. The core problem: silent decay

Deploy a web app and leave it alone: it does exactly the same thing in five years. Code doesn't age.

Deploy a **model** and leave it alone: it gets **worse every month.** Not because anything broke — because
**the world moved and the model didn't.** Your model is a photograph of the world as it was when you
trained it. The world keeps going.

**Real examples:**
- A fraud model trained pre-2020 never saw pandemic-era spending patterns. Overnight, "normal" changed.
- A recommender trained on last year's catalogue doesn't know this year's products exist.
- A pricing model trained before an inflation spike systematically under-prices everything.
- A competitor launches, your user mix shifts, and your churn model's assumptions quietly expire.

**And here is the terrifying part:** in *every* one of those cases, your API returns HTTP 200. Latency is
fine. No exception. No alert. The model is confidently, fluently wrong — and you find out from a business
metric three months later, or from a customer.

> **The line to remember: "no errors" ≠ "working."** For ML, uptime monitoring is necessary and nowhere
> near sufficient.

---

## 2. What decays: the two kinds of drift

### 2.1 Data drift (covariate shift) — *the inputs changed*
The **distribution of your input features** changes. `P(X)` shifts.

> Your loan model was trained when the average applicant was 45. Post-marketing-campaign, the average
> applicant is 25. The *relationship* between age and default hasn't changed — but you're now getting
> inputs from a region of the space your model barely saw in training, so it's extrapolating.

**Detect it by:** comparing today's feature distribution against the training distribution. **You don't
need labels for this** — which is why it's your first line of defence.

### 2.2 Concept drift — *the relationship changed*
The **mapping from inputs to output** changes. `P(y|X)` shifts. **This is the nastier one:** your inputs
can look completely normal while the meaning of them changes underneath you.

> "Spending ₹50,000 in one day" meant *fraud* in 2019 and might mean *a normal electronics purchase*
> today. The feature value is identical; the correct answer flipped.

Flavours: **sudden** (a pandemic, a policy change), **gradual** (tastes shift over years), **seasonal**
(December is not like July — your model isn't broken, it's a Tuesday), and **recurring**.

**Detect it by:** watching actual model *performance* — which needs labels (§4).

### 2.3 The other silent killers
- **Training/serving skew** (topic 03) — not drift at all; the model was *born* wrong because features are
  computed differently in production. **Symptom: bad from day one, not degrading over time.** That's how
  you tell them apart.
- **Data quality breaks** — an upstream schema change, a null flood, a unit change ($ → cents). Usually
  the *actual* cause when metrics fall off a cliff overnight. (Topic 03's validation catches these.)
- **Feedback loops** (topic 01) — the model's own predictions shape the data it learns from next.

---

## 3. The monitoring layers (what to actually watch)

Think of it as four layers, cheapest and fastest to detect at the top:

**Layer 1 — Operational (does it run?)** *— normal software monitoring*
- Latency (p50/**p95/p99** — averages lie), throughput, error rate, CPU/memory/GPU, uptime.
- **Tools:** Prometheus + Grafana, or your cloud's built-in.
- ⚠️ *This layer is 100% green while the model rots. Necessary, not sufficient.*

**Layer 2 — Data quality (is the input sane?)** *— topic 03, at runtime*
- Schema conformance, null rates, ranges, cardinality, volume.
- **This catches the majority of real "the model broke" incidents** — because they're usually data
  incidents.

**Layer 3 — Drift (has the world moved?)**
- Feature distributions vs the training baseline; prediction distribution too (§4.2).
- No labels needed → **your early-warning system.**

**Layer 4 — Model performance (is it actually right?)** *— the truth, when you can get it*
- Accuracy/F1/RMSE on live data; **per-slice** (topic 06) — aggregates hide the failures that matter.
- Plus **business metrics**: conversions, revenue, complaints. **The only metrics that truly count.**

---

## 4. The hard part: you usually don't have labels

Here's what makes ML monitoring genuinely difficult, and it's the thing tutorials skip.

To compute accuracy you need the **ground truth**. In production you often get it:
- **Late** — did this loan default? *Ask again in 2 years.*
- **Partially** — you only learn the outcome for loans you *approved*. (You never find out what the
  rejected ones would have done. This is **selection bias** baked into your feedback.)
- **Never** — nobody tells you whether that recommendation was actually a good one.

So you can't just watch accuracy. Your options:

### 4.1 Proxy signals
Use whatever correlates with correctness and arrives fast: click-through, user corrections/edits,
complaints, escalations to a human, returns, downstream conversion.

### 4.2 Prediction drift (the clever free one)
**Watch the distribution of your model's own outputs.** No labels needed! If your fraud model flagged
0.5% of transactions every day for a year and today it's flagging 8% — **something is very wrong**, and
you know it *now*, not in six weeks. This is one of the highest-value, cheapest alarms you can build. Set
it up early.

### 4.3 Performance estimation without labels
Tools like **NannyML** *estimate* what your performance probably is, using the model's confidence and the
observed drift, before labels arrive. Genuinely useful when labels are slow.

### 4.4 Deliberate labelling
Sample a small slice of production traffic and have a human label it, continuously. It costs money and
it's boring — and it's often the **only** way to know the truth. Budget for it.

---

## 5. Detecting drift (the statistics, gently)

You're asking: *"are these two distributions — training vs production — meaningfully different?"*

- **PSI (Population Stability Index)** — the industry favourite (from credit scoring). Bins both
  distributions and measures divergence. Rule of thumb: **< 0.1** = stable · **0.1–0.25** = moderate shift,
  investigate · **> 0.25** = significant shift, act.
- **KS test (Kolmogorov–Smirnov)** — a statistical test for "do these two samples come from the same
  distribution?" Good for continuous features.
- **Chi-square** — the categorical equivalent.
- **KL / Jensen-Shannon divergence** — information-theoretic distribution distance.
- **Wasserstein ("earth mover's") distance** — how much "work" to reshape one distribution into the other;
  handles the magnitude of the shift nicely.

> ⚠️ **The trap everyone hits: statistical significance ≠ practical importance.** With 10 million rows,
> a KS test will flag *everything* as "significantly different" — including shifts far too small to affect
> your model at all. You'll drown in alerts, start ignoring them, and then miss the real one. **Alert on
> *effect size* (PSI thresholds) and on the features that actually matter (use feature importance from ML
> topic 07), not on p-values.** Monitoring only works if you trust the alerts.

---

## 6. Responding to drift (the loop closing)

You got an alert. **Do not reflexively retrain.** Diagnose first:

1. **Is it a data bug?** Check topic 03's validations. A "drifted" feature is very often an upstream
   pipeline change or a unit change. **Fix the pipeline, not the model.** (This is the most common cause.)
2. **Is it seasonality?** December shopping isn't drift — it's December. Retraining on it may make things
   *worse*. Compare against the same period last year.
3. **Is performance actually affected?** Drift ≠ decay. A feature can drift while accuracy is unchanged
   (especially if it's an unimportant feature). **Don't act on drift alone if you have performance
   signals.**
4. **If it's real:** retrain on recent data (**Continuous Training**, topic 05) → **evaluate against the
   current production model** → promote only if better (topic 05/06) → deploy via **canary** (topic 07).

**And that's the loop from topic 01 closing:** `monitor → detect → retrain → evaluate → deploy → monitor`.
Everything in this track exists to make that circle turn safely and without a human in the middle of the
night.

---

## 7. Observability vs monitoring (the distinction worth knowing)

- **Monitoring** = watching *known* metrics for *known* problems. "Alert me if latency > 500ms." It answers
  **"is something wrong?"**
- **Observability** = having enough recorded detail to investigate **unknown** problems you didn't
  anticipate. It answers **"*why* is it wrong?"**

For ML that means **logging every prediction with its inputs, its output, the model version, and a
request ID** (topic 04 told you to do this — this is why). When someone asks "why did the model reject
*this* customer on Tuesday?", observability is the difference between a five-minute answer and a shrug.

**Tools:** **Evidently** (open-source drift/quality reports — start here), **NannyML** (performance
estimation), **Arize / WhyLabs / Fiddler** (commercial ML observability), **Prometheus + Grafana**
(operational), plus your MLflow run/lineage (topic 02) to connect a bad prediction back to the model, the
data, and the commit that made it.

---

## 8. Code

```python
# Evidently: compare a production window against the training baseline
from evidently.report import Report
from evidently.metric_preset import DataDriftPreset, DataQualityPreset

report = Report(metrics=[DataDriftPreset(), DataQualityPreset()])
report.run(reference_data=train_df, current_data=production_df_last_7d)
report.save_html("drift_report.html")          # run this on a schedule (topic 05!)

drift = report.as_dict()
n_drifted = drift["metrics"][0]["result"]["number_of_drifted_columns"]
if n_drifted > 3:
    alert("Data drift detected — investigate before retraining")   # §6: diagnose, don't reflex-retrain
```

```python
# The cheapest high-value alarm you can build: PREDICTION DRIFT (no labels needed)
BASELINE_FLAG_RATE = 0.005          # historically we flag ~0.5% of transactions

today_rate = predictions_today.mean()
if abs(today_rate - BASELINE_FLAG_RATE) / BASELINE_FLAG_RATE > 0.5:   # >50% relative change
    alert(f"Prediction rate moved: {BASELINE_FLAG_RATE:.3%} → {today_rate:.3%}")
# This one check catches an enormous share of real incidents. Build it on day one.
```

```python
# Log every prediction so you can monitor AND investigate later (observability)
logging.info({
    "request_id": rid, "timestamp": ts,
    "features": features,               # → drift detection needs these
    "prediction": proba,                # → prediction drift needs this
    "model_version": "v3",              # → which model said it (topic 02 lineage)
})
```

---

## 9. Key Takeaways

- **Models rot silently.** The world moves; the model doesn't. **"No errors" ≠ "working"** — operational
  monitoring stays green while the model gets steadily wronger.
- **Two drifts:** **data drift** (`P(X)` — the inputs changed; **no labels needed** to detect) and
  **concept drift** (`P(y|X)` — the *meaning* changed; needs performance signals). Distinguish both from
  **training/serving skew** (bad from day one, not degrading) and **data quality breaks** (the usual real
  culprit).
- **Monitor four layers:** operational → **data quality** (catches most real incidents) → **drift**
  (early warning) → **performance + business metrics** (the truth). Watch **p95/p99, not averages**, and
  **per-slice, not just aggregate**.
- **The hard part is missing labels** (late/partial/never). Use **proxy signals**, **performance
  estimation**, deliberate **sampled labelling**, and above all **prediction drift** — watching your own
  output distribution is nearly free and catches a huge share of incidents.
- **Detect with effect size, not p-values** — PSI thresholds (0.1 / 0.25), on the features that matter.
  Alert fatigue kills monitoring.
- **On alert: diagnose before retraining** — data bug? seasonality? is performance even affected? Then
  retrain → evaluate vs production → canary. **That's the MLOps loop closing.**
- **Observability** (log every prediction with inputs, version, request id) answers ***why*** it's wrong,
  not just *that* it is.

---

## 10. Check Your Understanding

1. Why does a deployed model get worse over time when a deployed web app doesn't?
2. Explain "no errors ≠ working" for ML. Why is uptime monitoring insufficient?
3. Define data drift and concept drift, each with an example. Which needs labels to detect?
4. How would you tell training/serving skew apart from concept drift, just from the symptom pattern?
5. Name the four monitoring layers. Which one catches the most real incidents in practice?
6. Why can't you just monitor accuracy in production? Give three ways labels fail you.
7. What is prediction drift, why is it nearly free, and what can it catch?
8. Why is a KS test with p < 0.05 on 10M rows a bad alerting rule? What should you alert on instead?
9. You get a drift alert. List the diagnostic questions you ask *before* retraining.
10. Monitoring vs observability — what question does each answer, and what must you log to have the second?

**Try it hands-on:**
- Take a dataset, split it by time, and run an Evidently drift report of "recent" vs "old." Read the
  report. Now you've seen drift.
- Simulate drift: shift one feature's mean by 20% and re-run. Compute PSI yourself and see where it lands
  against the 0.1/0.25 thresholds.
- Build the prediction-drift alarm above for any model you serve. It's ~5 lines and it's the highest
  value-per-line monitoring you will ever write.
- Take a model you trained months ago, score it on the newest data you have, and compare against its
  original test score. That gap is decay — and most people have never once measured it.

---

### What's next
→ **09 · Cloud ML Platforms** — the managed shortcut: getting most of topics 02–08 out of the box from
SageMaker, Vertex AI, or Azure ML (and when that's a bad idea).

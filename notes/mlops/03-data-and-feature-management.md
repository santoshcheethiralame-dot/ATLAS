# 03 · Data & Feature Management

> **Read top to bottom.** Topic 02 said reproducibility needs five things pinned, and that **data** is the
> one people always miss. This note fixes that — plus the bigger truth behind it: **in production, your
> data is the most dangerous moving part.** Code fails loudly. Data fails *silently*. Explained plainly.

---

## 1. Why data needs its own discipline

In regular software, your inputs are whatever the user types, and your code validates them. In ML, **the
data *is* the logic.** The model is just a compressed summary of the data it saw. So:

- **Change the data → change the model**, even with identical code.
- **Bad data doesn't crash anything.** A column silently changes from dollars to cents. Your pipeline runs
  green. Your model quietly becomes wrong. Nobody notices for six weeks. **There is no stack trace for
  bad data.**

That's the whole reason this topic exists. Three jobs to do:
1. **Version it** — so you can reproduce and roll back (§2).
2. **Validate it** — so bad data fails *loudly and early* (§3).
3. **Manage features** — so training and serving agree (§4).

---

## 2. Data Versioning

### 2.1 Why git alone doesn't work
Your instinct: "just commit the CSV." That breaks fast:
- Git stores a **full copy of every version** of a file. A 2GB dataset changed 10 times = a 20GB repo that
  takes an hour to clone.
- GitHub rejects files over 100MB.
- Git diffs are line-based — meaningless for binary files (images, parquet, model weights).

**Git is built for text you edit; datasets are big blobs you replace.** Different problem, different tool.

### 2.2 The solution: pointers (how DVC works)
**DVC (Data Version Control)** — and the whole family of tools like it — uses one elegant idea:

> **Keep the *data* in cheap storage (S3, GCS, a network drive). Keep a tiny *pointer file* in git.**

When you run `dvc add data/train.csv`, DVC:
1. Moves the real file into a content-addressed cache (named by its **hash**),
2. Uploads it to your remote storage,
3. Leaves behind a **small text file** (`train.csv.dvc`) containing the hash — and *that* goes in git.

```
     git repo (tiny)                    remote storage (big)
   ┌──────────────────┐               ┌───────────────────────┐
   │ train.csv.dvc  ──┼── hash ──────▶│  a3f9c1... (2GB file) │
   │   md5: a3f9c1... │               │  b7e2d4... (2GB file) │
   │ train.py         │               └───────────────────────┘
   └──────────────────┘
```

Now the magic: **`git checkout <old-commit>` + `dvc checkout`** gives you the *exact* code **and** the
*exact* data from that moment. Data versioning solved, with git staying tiny.

**The analogy:** git stores the *library card* (small, versioned, diffable); the warehouse stores the
*book* (big). The card tells you exactly which book — you don't photocopy the book into your filing
cabinet every time it changes.

### 2.3 The alternatives
- **DVC** — git-native, tool-agnostic, also does pipelines. **The default open-source choice.**
- **Git LFS** — general-purpose large-file storage for git. Simpler, less ML-aware.
- **lakeFS** — "git for your whole data lake" (branch/commit/merge on object storage). For serious data
  platforms.
- **Table formats (Delta Lake, Apache Iceberg)** — versioned tables with "time travel" (query the table
  *as of* a date). This is often how versioning actually works at companies with a data warehouse.
- **The pragmatic minimum:** immutable, **date-partitioned snapshots** (`s3://data/train/2026-07-17/`),
  never overwritten. Crude but it works, and it beats nothing by a mile.

> **The rule regardless of tool: data should be immutable and addressable.** Never overwrite a dataset in
> place. Write a *new* version. Then "which data trained this model?" always has an answer — the thing
> topic 02 told you to log.

---

## 3. Data Validation — making bad data fail loudly

This is the highest-value idea in this note.

**The insight: treat data like code — write tests for it.** You already write unit tests asserting your
function returns the right thing. Write **assertions about your data** and run them *every time data
arrives*, before it reaches training or serving.

**What to assert:**
- **Schema** — the expected columns exist, with the expected types. (Someone renamed `user_id` to `uid`?
  Fail now, not in production.)
- **Ranges** — `age` between 0 and 120; `price` ≥ 0.
- **Nulls** — `email` is never null; `income` is <5% null.
- **Uniqueness** — `transaction_id` is unique.
- **Categories** — `country` is in your known set (a new value = a new category your encoder has never
  seen → topic 02 of the ML track).
- **Volume** — today's batch has roughly the expected number of rows. (Got 100 rows instead of 1,000,000?
  An upstream job failed — catch it here.)
- **Distributions** — the mean/std of a key column is within expected bounds (this shades into drift
  detection — topic 08).

**The payoff:** instead of a silently-degrading model that someone notices in six weeks, you get an alert
in six minutes: *"`price` has 40% nulls today — pipeline halted."*

**Tools:** **Great Expectations** (the well-known one — you literally write "expectations"),
**Pandera** (lightweight, pandas/pydantic-style schemas — lovely for smaller projects),
**Evidently** (overlaps with monitoring, topic 08), or plain `assert` statements in your pipeline (start
here if nothing else!).

```python
# Pandera — data validation as a typed schema. Fails loudly and early.
import pandera as pa
from pandera import Column, Check

schema = pa.DataFrameSchema({
    "user_id": Column(int, unique=True, nullable=False),
    "age":     Column(int, Check.between(0, 120)),
    "income":  Column(float, Check.ge(0), nullable=True),
    "country": Column(str, Check.isin(["IN", "US", "UK", "DE"])),   # unseen category → fail
})

schema.validate(df)   # raises immediately on violation → your pipeline stops here, not in production
```

> **Where to put it:** validate **on ingestion** (is the raw data sane?) *and* **before training** (is the
> feature table sane?) *and* **at serving** (is this request's payload sane?). Each catches different bugs.

---

## 4. Feature Management & the Feature Store

### 4.1 The problem: training/serving skew
Here's a classic, brutal production bug.

Your **training** code computes a feature in pandas:
```python
df["avg_purchase_30d"] = df.groupby("user")["amount"].rolling("30d").mean()
```
Your **serving** code (a different service, maybe a different language, written by a different person)
recomputes the same feature live from the database... slightly differently. Maybe it uses 30 days
*inclusive*. Maybe it handles nulls differently. Maybe it's in a different timezone.

Now the model is fed subtly different numbers in production than it saw in training. Accuracy tanks. **Your
tests all pass. Your monitoring shows no errors.** This is **training/serving skew**, and it is one of the
most common and hardest-to-find production ML bugs.

**The root cause: the same feature logic implemented twice.**

### 4.2 The other problem: point-in-time correctness (data leakage, again)
Training on historical data, you must use feature values **as they were at that moment** — not as they are
now. If you're predicting whether a user churned on March 1st, and you join their *current* (July)
`total_lifetime_spend`, you've leaked the future into the past. Your offline metrics look amazing; your
production model is garbage. (This is the **temporal leakage** from ML track topic 02, wearing a
production costume.)

Getting this right by hand — reconstructing exactly what every feature's value was at every historical
moment — is genuinely hard. It's called a **point-in-time correct join**.

### 4.3 The solution: a Feature Store
A **feature store** is a central system where features are **defined once** and served to both training
and inference.

```
                    ┌──── feature definitions (ONE definition, in code) ────┐
                    │                                                       │
                    ▼                                                       ▼
        ┌────────────────────────┐                        ┌────────────────────────┐
        │   OFFLINE store        │                        │   ONLINE store         │
        │  (warehouse/parquet)   │                        │  (Redis/DynamoDB)      │
        │  big history           │                        │  latest values         │
        │  → TRAINING            │                        │  → SERVING (low-latency)│
        │  point-in-time correct │                        │  millisecond lookups    │
        └────────────────────────┘                        └────────────────────────┘
```

What it buys you:
- **One definition → no skew.** Training and serving read the *same* computed feature. The bug in §4.1
  becomes structurally impossible.
- **Point-in-time correct joins** for training data — handled for you.
- **Low-latency serving** — at inference you *look up* precomputed features (milliseconds) instead of
  recomputing them.
- **Reuse & discovery** — the fraud team's `avg_purchase_30d` is available to the recommendations team.
  No duplicate work, no duplicate bugs.

**Tools:** **Feast** (open-source, the standard to learn), **Tecton** (managed), and built-ins in
SageMaker/Vertex/Databricks (topic 09).

> **⚠️ The honest advice:** a feature store is **real infrastructure** and a common over-engineering trap.
> **You probably don't need one** for a single model, a batch use-case, or a small team. You need one when:
> multiple models/teams share features, you need **low-latency online** features, and skew is actually
> hurting you. **Until then, the cheap version — a shared feature-computation library imported by both
> your training and serving code — solves 80% of the skew problem for 5% of the effort.** Do that first.

---

## 5. Key Takeaways

- **In ML, the data is the logic** — and unlike code, **bad data fails silently.** No stack trace, no
  alert, just a quietly wrong model.
- **Git can't version datasets** (full copies, size limits, useless diffs). **DVC** solves it elegantly:
  **big data in cheap storage, a tiny hash-pointer in git** — so `git checkout` + `dvc checkout` restores
  the exact code *and* data. (Alternatives: Git LFS, lakeFS, Delta/Iceberg time travel; minimum viable:
  **immutable date-partitioned snapshots**.)
- **Data should be immutable and addressable** — never overwrite in place.
- **Validate data like you test code:** assert schema, ranges, nulls, uniqueness, categories, volume, and
  distributions — **on ingestion, before training, and at serving.** Tools: Great Expectations, Pandera,
  or plain asserts. This converts silent decay into a loud, early alert.
- **Training/serving skew** — the same feature computed twice, slightly differently — is a top production
  ML bug. **Point-in-time correctness** is temporal leakage in disguise.
- A **feature store** (Feast) fixes both by defining features **once** and serving an **offline store for
  training** + an **online store for low-latency inference**. But it's heavy infrastructure — **start with
  a shared feature library**, and adopt a store only when multiple teams/models and online latency demand
  it.

---

## 6. Check Your Understanding

1. Why is bad data more dangerous than bad code in an ML system?
2. Give three concrete reasons you can't just commit your dataset to git.
3. Explain how DVC works using the "library card vs the book" analogy. What do `git checkout` +
   `dvc checkout` together give you?
4. What does "data should be immutable and addressable" mean in practice?
5. List six things you'd assert about a dataset. Where in the system should validation run?
6. What is training/serving skew? Describe how it happens and why it's so hard to catch.
7. What is a point-in-time correct join, and which ML-track concept is it protecting you from?
8. Draw the feature store's two halves. What does each serve, and what problem does "define once" solve?
9. When do you actually need a feature store — and what's the cheaper 80% solution?

**Try it hands-on:**
- Add DVC to a project: `dvc init`, `dvc add data/train.csv`, `git commit`. Now change the data, commit
  again, then `git checkout` the old commit + `dvc checkout` — watch the old data reappear. That's
  reproducibility (topic 02's missing piece) actually working.
- Write a Pandera schema for a dataset you know. Then feed it deliberately broken data (a null in a
  non-null column, an out-of-range age) and watch it fail loudly. That's the whole point.
- Find a feature in one of your projects that's computed in two places. That's your skew risk — refactor
  it into one shared function.

---

### What's next
→ **04 · Model Packaging & Serving** — turning a trained model file into something that actually answers
requests: Docker, APIs, and the batch-vs-real-time decision.

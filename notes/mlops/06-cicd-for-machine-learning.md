# 06 · CI/CD for Machine Learning

> **Read top to bottom.** Topic 05 automated *training*. This note automates **shipping** — testing and
> deploying your code and pipelines without a human doing the ritual. It's the jump to **maturity Level 2**
> (topic 01). The interesting part isn't CI/CD itself (borrowed from software engineering) — it's how ML
> **breaks** the normal rules. Explained plainly.

---

## 1. CI/CD in 60 seconds (if you're new to it)

- **CI — Continuous Integration:** every time you push code, an automated system **builds it and runs the
  tests.** If anything breaks, you find out in minutes, not in production. It stops "it worked on my
  branch" from becoming everyone's problem.
- **CD — Continuous Delivery/Deployment:** if the tests pass, the change is **automatically packaged and
  shipped** (to staging, or all the way to production).

**The point:** turn deployment from a scary manual ritual into a boring, frequent, reversible non-event.
The tooling is generic: **GitHub Actions** (the default these days), GitLab CI, Jenkins, CircleCI.

---

## 2. Why ML breaks normal CI/CD

Recall topic 01: an ML system is **code + data + model**, not just code. That single fact breaks three
assumptions CI/CD was built on:

| Normal software | Machine learning |
|---|---|
| Tests are **deterministic** — pass or fail | Model quality is **statistical** — "is 0.87 F1 good?" |
| You test **code** | You must also test **data** and the **model** |
| A build is **reproducible** from source | Training depends on data + randomness |
| CI runs in **seconds/minutes** | Training can take **hours** and need a **GPU** |
| You deploy a **binary** | You deploy a **model artifact + code + preprocessing** |

So MLOps adds a third letter you'll see everywhere:

> **CI / CD / CT** — Continuous Integration, Continuous Delivery, and **Continuous Training** (topic 05).

And crucially: **the thing you put under CI/CD is the *pipeline*, not just the model.** At Level 2, a
change to your training code triggers CI → which tests the pipeline → which CD then deploys → and the
deployed *pipeline* retrains the model. You're shipping a **factory**, not a single product.

---

## 3. Testing ML systems (the genuinely different part)

This is the heart of the note. There are **four** things to test, and most people only do the first.

### 3.1 Test the code (normal software testing)
Unit-test your feature engineering, data loaders, and utils. **These are ordinary deterministic tests** —
and they catch a shocking number of real bugs.
```python
def test_age_bucketing():
    assert bucket_age(5)  == "child"
    assert bucket_age(70) == "senior"
    assert bucket_age(-1) is None      # test the edges and the nonsense
```
Also test the **serving code**: does `/predict` return the right shape for a valid payload? Does it reject
a bad one (topic 04)?

### 3.2 Test the data (topic 03, run in CI)
Run your schema/range/null/volume assertions **as a CI step**. If the data contract is violated, the build
fails. This is where "bad data fails loudly" (topic 03) gets enforced automatically.

### 3.3 Test the model (the ML-specific part)
You can't `assert model.is_good()`. Instead:

- **A minimum-quality gate.** `assert f1 >= 0.85` on a fixed test set. Blunt but effective — it stops an
  obviously-broken model from shipping.
- **Compare against the current production model** — the promotion gate from topic 05. *"Is the new model
  better than the one already live?"* This is more meaningful than an absolute threshold.
- **Compare against a dumb baseline** (predict-the-majority-class). If you can't beat it, something is
  deeply wrong. (ML track, topic 01!)
- **Behavioural tests** — the underrated one. Borrowed from the "CheckList" idea in NLP, these test
  *capabilities*, not aggregate accuracy:
  - **Invariance:** changing something irrelevant must NOT change the prediction. ("This movie was great"
    vs "This film was great" → same sentiment. Swapping a name shouldn't flip a loan decision — this is
    also a **fairness** test.)
  - **Directional:** changing something relevant must move the prediction the expected way. (Adding "and
    the ending was terrible" should push sentiment *down*.)
  - **Minimum functionality:** trivially easy cases must be right. ("I love it" → positive.) If your 0.94-F1
    model fails this, your test set is lying to you.
- **Slice-based tests** — overall accuracy hides disasters. Assert quality **per segment** (new users vs
  returning, each country, each device). A model at 92% overall can be at 40% on mobile users — and that's
  the bug that matters.

> **The mental model:** aggregate metrics tell you if the model is *broadly* okay. **Behavioural and slice
> tests tell you if it's *specifically* broken** — which is what actually hurts people.

### 3.4 Test the pipeline
Run the whole pipeline end-to-end on a **tiny sample dataset** in CI. It won't tell you the model is good,
but it proves the plumbing works — which is exactly the 2am failure you want to catch at 2pm.

---

## 4. What a real ML CI/CD flow looks like

```
  push / pull request
        │
        ▼
   ┌─────────────────── CI (minutes, on every PR) ───────────────────┐
   │ lint + unit tests (code)                                        │
   │ data validation tests (topic 03)                                │
   │ pipeline smoke test on a tiny sample                            │
   │ behavioural + slice tests on the CURRENT model                  │
   └──────────────────────────┬──────────────────────────────────────┘
                              │ merged to main
                              ▼
   ┌─────────────── CT: the training pipeline runs (hours, GPU) ─────┐
   │ full train → evaluate → compare vs production model             │
   │        └── worse? STOP. Report. Do not promote.                 │
   │        └── better? register the model (topic 02)                │
   └──────────────────────────┬──────────────────────────────────────┘
                              ▼
   ┌─────────────────── CD (deploy) ─────────────────────────────────┐
   │ build the Docker image (topic 04) → deploy to STAGING           │
   │ integration tests against staging                               │
   │ → production, gradually (canary/shadow — topic 07)              │
   └─────────────────────────────────────────────────────────────────┘
```

**The critical design point:** **separate the fast lane from the slow lane.** Never put a 4-hour GPU
training job in the PR-check path — nobody will merge anything. PRs get seconds-to-minutes of tests;
training runs *after* merge, on a schedule, or on demand.

---

## 5. CML — CI/CD that speaks ML

A neat tool worth knowing: **CML (Continuous Machine Learning)** from the DVC team. It plugs into GitHub
Actions and lets your CI **post ML results directly into the pull request** as a comment — metrics tables,
confusion-matrix plots, and a comparison against `main`.

**Why that matters:** it makes model changes **reviewable like code changes.** Instead of "trust me, it's
better," the PR itself shows: *"F1 went 0.86 → 0.89, but recall on the `mobile` slice dropped 4%."* Now a
human can actually review a model change. That's a genuinely different (and better) workflow.

---

## 6. Code

```yaml
# .github/workflows/ci.yml — the FAST lane, on every PR
name: CI
on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.11", cache: pip }
      - run: pip install -r requirements.txt

      - name: Lint
        run: ruff check .

      - name: Unit tests (code)
        run: pytest tests/unit -v

      - name: Data validation (topic 03)
        run: pytest tests/data -v            # Pandera/GE schema checks

      - name: Behavioural + slice tests (topic 06)
        run: pytest tests/model -v           # invariance, directional, min-functionality, per-slice

      - name: Pipeline smoke test on a tiny sample
        run: python -m pipeline.run --config configs/ci_sample.yaml
```

```python
# tests/model/test_behaviour.py — the ML-specific tests
def test_minimum_functionality(model):
    assert model.predict("I love this product") == "positive"     # trivially easy must pass

def test_invariance_to_paraphrase(model):
    assert model.predict("This movie was great") == model.predict("This film was great")

def test_invariance_to_name(model):                                # a fairness check
    assert model.predict("Priya applied for a loan") == model.predict("John applied for a loan")

def test_directional_expectation(model):
    base = model.predict_proba("The food was good")
    worse = model.predict_proba("The food was good but the service was awful")
    assert worse < base                                            # must move the right way

def test_slice_quality(model, data):                               # aggregate metrics hide disasters
    for segment in ["mobile", "desktop", "new_user"]:
        assert f1_on(model, data[data.segment == segment]) >= 0.80
```

---

## 7. Key Takeaways

- **CI** = auto-test every push; **CD** = auto-ship what passes; **CT** = auto-retrain (topic 05). MLOps
  needs all three.
- ML breaks normal CI/CD because quality is **statistical not binary**, you must test **data and models**
  (not just code), builds aren't deterministic, and training is **slow and GPU-hungry**.
- **At Level 2 you put the *pipeline* under CI/CD** — you ship a factory, not a product.
- **Test four things:** the **code** (normal unit tests), the **data** (topic 03 assertions in CI), the
  **model**, and the **pipeline** (end-to-end smoke test on a tiny sample).
- Model testing means: a **minimum-quality gate**, **comparison vs the production model** and vs a **dumb
  baseline**, plus the underrated ones — **behavioural tests** (invariance, directional, minimum
  functionality) and **slice tests** (per-segment quality). *Aggregate metrics hide the failures that
  actually hurt.*
- **Separate the fast lane from the slow lane** — never put hours of GPU training in the PR check.
- **CML** posts metrics/plots into the pull request, making **model changes reviewable like code changes.**

---

## 8. Check Your Understanding

1. Define CI, CD, and CT in one line each. Why does ML need the third?
2. Give three reasons standard CI/CD assumptions break for ML.
3. What does "you put the *pipeline* under CI/CD, not the model" mean?
4. Name the four categories of things to test in an ML system. Which does everyone skip?
5. Why can't you write `assert model.is_good()`? What do you do instead — name three model-level checks.
6. Explain invariance, directional, and minimum-functionality tests, with an example of each.
7. Why are slice-based tests so important? Give a scenario where 92% overall accuracy hides a real failure.
8. Why must the fast lane and slow lane be separated? What goes in each?
9. What does CML add, and why does it change the review workflow?

**Try it hands-on:**
- Add a GitHub Actions CI workflow to any ML repo that runs lint + unit tests on every push. That alone is
  a huge upgrade — 20 minutes.
- Write three behavioural tests for a model you've built (one invariance, one directional, one minimum
  functionality). **Expect at least one to fail** — that's the lesson.
- Add a slice test on a segment of your data. Compare the slice metric against the overall metric and see
  the gap you didn't know about.

---

### What's next
→ **07 · Deployment Strategies & Infrastructure** — shipping *safely* (shadow, canary, blue-green) and
running it at scale on Kubernetes.

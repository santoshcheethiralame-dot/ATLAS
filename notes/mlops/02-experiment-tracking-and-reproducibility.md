# 02 · Experiment Tracking & Reproducibility

> **Read top to bottom.** This is the **highest return-on-effort practice in all of MLOps** and the
> easiest to adopt — you can add it to a project in 15 minutes. It solves the two most embarrassing
> questions in ML: *"which run was the good one?"* and *"can you rebuild that model from three months
> ago?"*

---

## 1. The pain (you have felt this)

You're tuning a model. You try `learning_rate=0.01`. Then `0.001`. Then you add a feature. Then you change
the architecture. Then it's 11pm and you have:

```
model_final.pkl
model_final_v2.pkl
model_final_v2_ACTUALLY_FINAL.pkl
model_final_v2_ACTUALLY_FINAL_use_this_one.pkl
```

...and **you have no idea which hyperparameters produced which file**, or which one scored 0.91. Your
notebook has been re-run 40 times; the cells that produced the good number are long overwritten.

Then your manager asks: *"the model from March was better — can we go back to it?"* And you can't. Not
"it'll take a while" — you **literally cannot**, because that information no longer exists anywhere.

**That's the problem this topic solves.** It's not a tooling nicety; it's the difference between science
and guessing.

---

## 2. Reproducibility — what it actually requires

**Reproducibility = given the same inputs, you can produce the same model again.** Sounds trivial. It's
not, because **five** things must be pinned, and people usually pin only the first:

1. **Code** — the exact commit. (git — you're probably fine here.)
2. **Data** — the exact dataset version. (Usually *not* pinned! "I trained on the data as it was in
   March" is not a thing you can reconstruct if the table has been updated since. → **topic 03**.)
3. **Environment** — exact library versions. (`scikit-learn 1.3` vs `1.4` can genuinely change results.)
4. **Hyperparameters & config** — every knob you set.
5. **Randomness** — the random seeds (weight init, shuffling, dropout, train/test split).

**Miss any one and reproducibility breaks.** The classic silent killer is #2 and #5.

### 2.1 Seeds — the cheap fix everyone forgets
ML is full of randomness. Set your seeds and you convert "different every run" into "identical every run":

```python
import random, numpy as np, torch
SEED = 42
random.seed(SEED); np.random.seed(SEED)
torch.manual_seed(SEED); torch.cuda.manual_seed_all(SEED)
# sklearn: pass random_state=SEED to train_test_split, models, CV splitters — everywhere
```
> ⚠️ **Caveat, so you're not surprised later:** GPU operations aren't always bit-for-bit deterministic
> even with seeds (parallel float arithmetic reorders). You can force determinism
> (`torch.use_deterministic_algorithms(True)`) at a speed cost. For most purposes, seeds get you "close
> enough to identical."

### 2.2 Environment
Pin it. In increasing order of rigour: `requirements.txt` with **exact** versions (`==`, not `>=`) →
a lockfile (`poetry.lock`, `uv.lock`, `conda env export`) → **a Docker image** (topic 04), which pins the
OS and system libraries too. Docker is the only one that truly ends "works on my machine."

---

## 3. Experiment tracking — the practice

**Experiment tracking = automatically recording, for every training run:** what you ran, with what, and
what happened. Instead of your memory and a filename, you get a searchable database.

**What to log — every single run:**
- **Parameters** — hyperparameters, model type, feature set, data version.
- **Metrics** — accuracy/RMSE/F1 (train *and* validation), loss curves over epochs.
- **Artifacts** — the model file itself, plots (confusion matrix, ROC), sample predictions.
- **Code version** — the git commit hash (log this automatically!).
- **Data version** — a hash/version/pointer to the exact dataset (topic 03).
- **Environment** — library versions.
- **Metadata** — who ran it, when, on what hardware, how long it took.

**The analogy:** a **lab notebook**, but automatic and searchable. Real scientists don't trust memory —
they write down every experiment, its conditions, and its result. ML is an *empirical* science; you're
running experiments. Act like it.

**What you get out of it:**
- **Compare runs** — sort 200 runs by validation F1 and see *exactly* what made the best one best.
- **Never lose the good run.** The 0.91 model is retrievable forever.
- **Debug** — "accuracy dropped last Tuesday" → diff the runs → "someone changed the feature set."
- **Collaborate** — your teammate sees what you already tried (and stops re-trying it).
- **Audit/compliance** — prove how a production model was built. In regulated industries this is
  mandatory, not nice-to-have.

---

## 4. The tools

| Tool | What it is | Best for |
|---|---|---|
| **MLflow** | open-source; tracking + model registry + packaging. Runs locally with one line, or as a server | **the default** — self-hosted, no vendor lock-in |
| **Weights & Biases (W&B)** | hosted (free tier); gorgeous UI, live dashboards, sweeps, collaboration | teams, deep learning, beautiful visualizations |
| **Neptune / Comet / ClearML** | similar hosted trackers | alternatives with their own strengths |
| **DVC** | git-centric; versions data + pipelines, plus experiment tracking | git-purists, data versioning first (topic 03) |
| **TensorBoard** | visualizes training curves | quick DL training visuals (not full tracking) |
| **A spreadsheet** | ... genuinely better than nothing | day 1, if the alternative is nothing |

**Recommendation: start with MLflow.** It's free, open-source, runs locally (`mlflow ui`), and the concepts
transfer everywhere. Use **W&B** if you want a polished hosted UI and team collaboration.

---

## 5. The Model Registry — from "a run" to "*the* model"

Tracking captures **experiments**. A **model registry** manages the **lifecycle of the ones that matter.**

Think of it as **git tags/releases, but for models.** It gives you:
- **A named, versioned model** — `fraud-detector` v1, v2, v3 (not `model_final_v2_FINAL.pkl`).
- **Stages** — each version is in `Staging`, `Production`, or `Archived`.
- **Promotion** — an explicit, logged act: "promote v4 to Production." Reviewable, auditable.
- **Lineage** — every registered version links back to the run, code commit, data, and metrics that
  produced it. **This is the killer feature:** for any model in production, you can answer "where did this
  come from?"
- **Rollback** — production is broken? Re-point to v3. Instantly. (Compare with: "uhh, let me retrain
  and hope.")

The registry is the **handoff point** between experimentation and deployment (topics 04, 06–07). Your
serving code shouldn't load `/home/me/model.pkl` — it should load
`models:/fraud-detector/Production` and let the registry decide which artifact that is.

---

## 6. Code

```python
import mlflow, mlflow.sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import f1_score

mlflow.set_experiment("fraud-detection")

with mlflow.start_run(run_name="rf-baseline"):
    params = {"n_estimators": 300, "max_depth": 8, "random_state": 42}   # 42 = reproducible

    model = RandomForestClassifier(**params).fit(X_train, y_train)
    f1 = f1_score(y_val, model.predict(X_val))

    mlflow.log_params(params)                     # what you ran
    mlflow.log_metric("val_f1", f1)               # what happened
    mlflow.log_artifact("plots/confusion.png")    # evidence
    mlflow.set_tag("data_version", "v3-2026-07")  # WHICH DATA (topic 03) — don't skip this
    mlflow.sklearn.log_model(model, "model")      # the artifact itself
    # MLflow auto-logs the git commit if you run inside a git repo ✓

# `mlflow ui` → browse, sort, and compare every run in a browser.

# Autologging: one line, logs params/metrics/model for supported libraries automatically
# mlflow.autolog()

# --- Registry: promote a good run to a named, versioned, deployable model ---
# mlflow.register_model("runs:/<run_id>/model", "fraud-detector")
# Then serving code loads: mlflow.pyfunc.load_model("models:/fraud-detector/Production")
```

---

## 7. Practical habits (the whole discipline in six rules)

1. **Track from run #1**, not "once things get serious." The runs you fail to log are exactly the ones
   you'll wish you had.
2. **Log more than you think you need.** Storage is cheap; re-running a lost experiment is not.
3. **Always set seeds** and always log the **data version** and **git commit**.
4. **Use `autolog()`** — the less manual effort, the more you'll actually do it.
5. **Name runs meaningfully** (`rf-baseline`, `rf-more-features`), and use tags so you can filter later.
6. **Register the models that matter** and load from the registry, never from a local path.

> **The test of whether you've got this right:** someone asks about your best model from three months
> ago. You should be able to say *"run `a3f9c1`, git commit `4b2e`, data v3, val F1 0.91 — here's the
> artifact, here's the plot"* — in under a minute.

---

## 8. Key Takeaways

- Experiment tracking is the **cheapest, highest-payoff MLOps practice** — it turns "which pickle was the
  good one?" into a searchable record.
- **Reproducibility needs five things pinned: code, data, environment, config, and seeds.** Most people
  pin only code. The silent killers are **data version** and **random seeds**.
- **Track every run:** params, metrics, artifacts, **git commit**, **data version**, environment. It's an
  automatic **lab notebook** — ML is an empirical science, so act like a scientist.
- **MLflow is the default** (free, local, no lock-in); **W&B** for a polished hosted/team experience.
  Use **`autolog()`** to make it effortless.
- A **model registry** is git-releases-for-models: named versions, `Staging`/`Production` stages,
  auditable promotion, **lineage back to the exact run**, and **instant rollback**. Serving code should
  load from the **registry**, not a file path.
- **Start tracking on run #1.**

---

## 9. Check Your Understanding

1. Describe the "model_final_v2_ACTUALLY_FINAL.pkl" problem and what it costs you.
2. Name the five things that must be pinned for reproducibility. Which two do people usually forget?
3. Why do random seeds matter? What's the caveat about GPUs?
4. Rank these by rigour for pinning an environment: Docker, `requirements.txt` with `==`, a lockfile. Why
   is Docker strongest?
5. What should you log for every run? Why are the git commit and data version especially important?
6. What's the difference between experiment *tracking* and a model *registry*?
7. What does "lineage" mean, and why is it the registry's killer feature?
8. Why should serving code load `models:/fraud-detector/Production` instead of `./model.pkl`?
9. Your production model is misbehaving today. How does a registry let you respond in minutes?

**Try it hands-on:**
- Add MLflow to any past project: wrap training in `start_run()`, call `mlflow.autolog()`, run it with 5
  different hyperparameter settings, then open `mlflow ui` and sort by your metric. That's the whole
  practice — 15 minutes.
- Deliberately break reproducibility: remove the seeds and run the same training twice. Compare the
  metrics. Then put the seeds back and confirm they match.
- Register your best run as a named model and load it back by name.

---

### What's next
→ **03 · Data & Feature Management** — pinning the hardest of the five: versioning the data itself, and
catching bad data *before* it silently poisons your model.

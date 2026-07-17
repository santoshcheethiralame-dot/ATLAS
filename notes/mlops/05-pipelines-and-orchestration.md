# 05 · Pipelines & Orchestration

> **Read top to bottom.** This is the note where you graduate from **maturity Level 0 to Level 1**
> (topic 01): the training process stops being "a person re-running notebook cells" and becomes **an
> automated pipeline a machine runs on its own.** It's the single biggest structural upgrade in this
> track. Explained plainly.

---

## 1. The problem: the notebook doesn't scale (as a *process*)

Right now your training probably looks like this:
1. Open the notebook.
2. Run the "load data" cell. Wait.
3. Run the "clean data" cell. Oops, error — fix it, re-run.
4. Run the "train" cell. Go get coffee.
5. Run the "evaluate" cell. Eyeball the number.
6. Manually save the model somewhere.

**This works exactly once, for exactly one person.** Now ask:
- What happens when new data arrives every night? *(You re-run it. By hand. At night. Forever.)*
- What if step 3 fails at 2am? *(Nobody knows until morning.)*
- What if step 4 succeeded but step 5 crashed? *(Re-run all of it, including the 3-hour training.)*
- Can a colleague run it? *(Only if they replicate your entire laptop.)*
- Is there a record of what ran when? *(No.)*

**A pipeline turns those cells into a program that a computer runs reliably, on a schedule, forever.**

---

## 2. What a pipeline is: the DAG

An ML pipeline is a sequence of **steps** with **dependencies**. Formally, it's a **DAG** — a **D**irected
**A**cyclic **G**raph. Don't be scared by the name:

- **Graph** — boxes (tasks) connected by arrows.
- **Directed** — the arrows have a direction (this must happen *before* that).
- **Acyclic** — no loops back on themselves (otherwise it would never finish).

```
   ┌──────────┐   ┌──────────┐   ┌───────────┐   ┌──────────┐   ┌──────────┐
   │ ingest   │──▶│ validate │──▶│ transform │──▶│  train   │──▶│ evaluate │──▶ register
   │  data    │   │  data    │   │ features  │   │  model   │   │  model   │    (if good)
   └──────────┘   └──────────┘   └───────────┘   └──────────┘   └──────────┘
                    (topic 03)     (topic 03)                     (topic 02)     (topic 02)
```

**The orchestrator's job** is to look at that graph and: run the steps in the right order, run independent
steps **in parallel**, **retry** a step that fails, **skip** steps whose work is already done, **schedule**
the whole thing (nightly / on new data / on demand), and **tell you when it breaks**.

**The analogy: a recipe vs a kitchen manager.** Your notebook is a recipe *you* follow. An orchestrator is
the **head chef** who knows the order, keeps several stations going at once, notices when the sauce
burns, redoes just that pan (not the whole meal), and rings the bell when dinner's late.

> **The key mental shift:** you stop *executing* the steps and start *declaring* them. You describe the
> graph; the orchestrator decides how and when to run it. That's what makes it automatable.

---

## 3. What makes a step *pipeline-ready*

Refactoring notebook cells into pipeline tasks isn't just copy-paste. Good steps are:

- **Modular** — one clear job per step (`train.py`, not `do_everything.py`).
- **Parameterized** — take config as input (data path, hyperparameters), don't hardcode.
- **Idempotent** — running it twice with the same inputs gives the same result and doesn't corrupt
  anything. (Critical, because **retries will happen.** If a retry double-appends rows to a table, your
  pipeline is a bomb.)
- **Deterministic where possible** — seeds set (topic 02).
- **Communicating through storage, not memory.** This trips everyone up: pipeline steps typically run in
  **separate processes, often on separate machines.** They can't pass a pandas DataFrame in RAM. Step A
  **writes** to S3/a table; step B **reads** it. (You pass *pointers*, not objects.)
- **Logging** what they did (→ topic 02, topic 08).

---

## 4. The tools

| Tool | Philosophy | Best for |
|---|---|---|
| **Apache Airflow** | the incumbent standard; Python DAGs, huge ecosystem, mature scheduler | **general data + ML orchestration**; what most companies already run |
| **Prefect** | modern, Pythonic; decorate normal functions, dynamic flows, nicer local dev | teams who find Airflow heavy |
| **Dagster** | **asset**-oriented: you declare the *data assets* you want, not just tasks; strong typing & lineage | data-platform-minded teams; excellent ML fit |
| **Kubeflow Pipelines** | Kubernetes-native; each step is a container | K8s shops, heavy/GPU ML workloads |
| **Metaflow** (Netflix) | designed for data scientists; local→cloud with minimal ceremony | DS-friendly, AWS-leaning |
| **DVC pipelines** | git-native, defined in a YAML file; brilliant caching | small teams, reproducibility-first (pairs with topic 03) |
| **Cloud-native** | SageMaker Pipelines / Vertex AI Pipelines | if you're already all-in on a cloud (topic 09) |
| **A cron job + a Python script** | ...genuinely where you should start | **your first automation.** Don't skip this rung. |

> **Honest advice:** **do not install Airflow for your first pipeline.** Start with a **script + cron**
> (or GitHub Actions on a schedule — topic 06). Adopt a real orchestrator when you have several
> interdependent steps, need retries/parallelism/backfills, and want a UI to see what failed. Airflow is
> powerful *and* a genuine operational burden.

---

## 5. Two concepts worth understanding properly

### 5.1 Caching / skipping (why pipelines beat notebooks on iteration speed)
Good pipeline tools **hash the inputs of each step**. If nothing changed, they **skip it and reuse the
previous output.**

Concretely: you tweak the evaluation code. The pipeline **doesn't** re-download the data or re-run the
3-hour training — it reuses those cached outputs and runs only `evaluate`. This turns a 3-hour loop into a
30-second one. DVC and Dagster are especially good at this; it's a bigger deal in practice than it sounds.

### 5.2 Continuous Training (CT) — the ML-specific one
**CT is what makes this MLOps rather than plain data engineering.** Once training is a pipeline, you can
**trigger it automatically:**
- **On a schedule** — retrain weekly.
- **On new data** — a new batch lands → retrain.
- **On drift** — monitoring detects decay (topic 08) → **automatically retrain.** ← *this is the loop from
  topic 01 closing.*
- **On code change** — new training code merged → retrain (that's CI/CD, topic 06).

⚠️ **Automatic retraining needs a guard rail:** the pipeline must **evaluate the new model against the
current production model and refuse to promote it if it's worse.** Blind auto-retraining on drifting or
poisoned data is how you automate your way into a disaster. The `evaluate → promote only if better` gate
is not optional.

---

## 6. Code

```python
# ---- Airflow: declare the DAG; the scheduler runs it ----
from airflow.decorators import dag, task
import pendulum

@dag(schedule="0 2 * * *",                          # every night at 2am
     start_date=pendulum.datetime(2026, 1, 1),
     catchup=False,
     default_args={"retries": 2})                   # retry failed tasks automatically
def training_pipeline():

    @task
    def ingest() -> str:
        # ... write raw data to storage; RETURN A POINTER, not a DataFrame
        return "s3://bucket/raw/2026-07-17.parquet"

    @task
    def validate(path: str) -> str:
        # Pandera/Great Expectations checks (topic 03) — fail loudly here
        return path

    @task
    def transform(path: str) -> str:
        return "s3://bucket/features/2026-07-17.parquet"

    @task
    def train(features: str) -> str:
        # log params/metrics to MLflow (topic 02); return the run/model URI
        return "runs:/abc123/model"

    @task
    def evaluate_and_register(model_uri: str):
        # ⚠️ compare against CURRENT production model — only promote if better
        ...

    evaluate_and_register(train(transform(validate(ingest()))))

training_pipeline()
```

```yaml
# ---- DVC pipeline (dvc.yaml): git-native, brilliant caching ----
stages:
  prepare:
    cmd: python src/prepare.py
    deps: [src/prepare.py, data/raw]      # if none of these change...
    outs: [data/prepared]                 # ...this stage is SKIPPED on the next run
  train:
    cmd: python src/train.py
    deps: [src/train.py, data/prepared]
    params: [train.lr, train.epochs]      # re-runs if a hyperparameter changes
    outs: [models/model.joblib]
    metrics: [metrics.json]
# `dvc repro` → runs only what's actually stale.
```

---

## 7. Key Takeaways

- A pipeline turns "a person re-running notebook cells" into **a program a machine runs reliably** — this
  is the jump to **MLOps maturity Level 1** (topic 01).
- Pipelines are **DAGs** (steps + dependencies, no loops). The **orchestrator** handles ordering,
  parallelism, **retries**, scheduling, caching, and alerting — it's the **head chef**, not the recipe.
- Pipeline-ready steps are **modular, parameterized, idempotent** (retries *will* happen), and
  **communicate through storage, not memory** — they pass pointers, not DataFrames.
- **Tools:** Airflow (the standard), Prefect (lighter), Dagster (asset/lineage-oriented), Kubeflow (K8s),
  DVC (git-native + great caching). **Start with a script + cron** — don't install Airflow on day one.
- **Caching/skipping** makes iteration dramatically faster (change eval code → don't re-run 3h of
  training).
- **Continuous Training (CT)** is the ML-specific payoff: retrain automatically on a schedule, on new
  data, on drift (topic 08), or on code change (topic 06) — **but always gate promotion on "is the new
  model actually better than production?"**

---

## 8. Check Your Understanding

1. List four things that break when your training process is "run the notebook by hand."
2. What does DAG stand for, and what does each letter mean in plain terms?
3. Name five jobs an orchestrator does for you. Explain with the head-chef analogy.
4. Why must pipeline steps be **idempotent**? Give an example of a step that isn't, and the damage it does.
5. Why can't step A just hand a pandas DataFrame to step B? What do you pass instead?
6. Explain caching/skipping and why it changes your iteration speed.
7. What is Continuous Training, and what are four things that could trigger it?
8. Why is automatic retraining dangerous without an evaluation gate? What exactly should the gate check?
9. When should you *not* reach for Airflow?

**Try it hands-on:**
- Refactor a notebook into 4 scripts (`ingest.py`, `prepare.py`, `train.py`, `evaluate.py`) that pass data
  via files. Chain them with a `dvc.yaml`. Run `dvc repro`, change **only** `evaluate.py`, and run it
  again — watch it skip the expensive steps. That's the "aha."
- Schedule it with cron (or a GitHub Actions cron — topic 06) and let it run overnight. Congratulations:
  Level 1.
- Make one step fail deliberately and watch the orchestrator retry it.

---

### What's next
→ **06 · CI/CD for Machine Learning** — automatically testing and shipping your code *and* your pipelines.
This is the jump to maturity Level 2.

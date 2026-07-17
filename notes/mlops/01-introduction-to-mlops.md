# 01 · Introduction to MLOps

> **Start here, read top to bottom.** This is the note that makes the other nine make sense. MLOps is the
> discipline of getting ML models **out of notebooks and into the real world — reliably, repeatedly, and
> without 3am panic.** Everything in the ML/DL/GenAI tracks was about *building* models. This track is
> about *shipping and operating* them, which turns out to be the harder half.

---

## 1. The problem: most models never ship

Here's an uncomfortable, widely-repeated industry observation: **a large share of ML models never make it
to production**, and many that do quietly rot afterwards. Not because the modelling was wrong — the data
scientist's notebook worked beautifully! — but because of everything *around* the model.

**The gap looks like this:**

| In the notebook | In production |
|---|---|
| a static CSV you downloaded once | live data that changes shape without warning |
| runs on your laptop, "works for me" | must run on a server, reliably, for everyone |
| you eyeball the accuracy | it must be measured continuously, automatically |
| you re-run cells by hand | it must retrain and redeploy without you |
| one person, one machine | a team, many environments, real users |
| if it breaks, you shrug | if it breaks, the business loses money |

**MLOps is the bridge across that table.**

---

## 2. What MLOps actually is

**MLOps = DevOps for machine learning.**

**DevOps** was the movement that made shipping regular software fast and reliable: version control,
automated testing, CI/CD, monitoring, infrastructure-as-code. Before DevOps, deploying software was a
scary manual ritual. After, it became a boring button-press. **MLOps does the same thing for ML systems.**

But — and this is the crux — **ML is harder than regular software**, because an ML system has **three**
moving parts instead of one:

```
   Regular software:      CODE
   Machine learning:      CODE  +  DATA  +  MODEL
```

All three can change independently, and any of them can break you. That's why you can't just point
existing DevOps tools at ML and call it done:

- **Code changes** → you know this: git, tests, CI.
- **Data changes** → the world shifts. Your data drifts. Nothing in your code changed and yet the model
  is now wrong. **Regular software has no equivalent of this.**
- **Model changes** → retraining produces a *different* artifact with different behaviour. It's not a
  deterministic build.

**Three consequences that define this whole track:**
1. **You must version data and models, not just code** (topics 02, 03).
2. **Testing is different** — you can't unit-test "is the model good?" with an assert; you evaluate it
   statistically (topic 06).
3. **Deployment isn't the finish line** — models decay silently while your code stays green, so
   **monitoring is mandatory** (topic 08).

> **The one-line definition to remember:** *MLOps is the set of practices that makes ML systems
> reproducible, automated, monitored, and continuously improvable in production.*

---

## 3. The famous insight: ML code is the small box

The intellectual origin of MLOps is a 2015 Google paper, **"Hidden Technical Debt in Machine Learning
Systems."** Its most cited idea is a diagram: in a real ML system, the actual **ML code is a tiny box**
surrounded by much larger boxes — data collection, feature extraction, data verification, serving
infrastructure, monitoring, configuration, resource management.

```
 ┌────────────┐ ┌──────────────┐ ┌───────────────┐ ┌────────────────┐
 │   Data     │ │   Feature    │ │ Configuration │ │    Serving     │
 │ collection │ │  extraction  │ │               │ │ infrastructure │
 └────────────┘ └──────────────┘ └───────────────┘ └────────────────┘
 ┌───────────────┐ ┌──────────┐ ┌──────────────┐ ┌──────────────────┐
 │     Data      │ │ ██ ML ██ │ │   Process    │ │    Monitoring    │
 │ verification  │ │ ██ code ██│ │  management  │ │                  │
 └───────────────┘ └──────────┘ └──────────────┘ └──────────────────┘
                   ↑ the part everyone studies
```

**The lesson:** the thing you spent months learning (the model) is a small fraction of the actual system.
The rest — the unglamorous plumbing — is what this track teaches, and it's what decides whether your work
ever helps anyone.

The paper also names ML's special flavours of technical debt, and they're worth knowing because you'll
meet them all:
- **Entanglement (CACE)** — "**C**hanging **A**nything **C**hanges **E**verything." Tweak one feature and
  every weight shifts; ML models resist clean boundaries.
- **Hidden feedback loops** — your model influences the world, which produces the data that trains the
  next model. (A recommender teaches users what to click, then learns from those clicks.)
- **Data dependencies** — an upstream team silently changes a column's units, and your model degrades. No
  compiler catches this.
- **Pipeline jungles / glue code** — the scrappy scripts around the model become an unmaintainable
  thicket.
- **Configuration debt** — dozens of untracked knobs, none of them reviewed.

---

## 4. The MLOps maturity model (where are you?)

Google's canonical framing gives three levels. Locate yourself honestly — it tells you what to fix next.

### Level 0 — Manual process (where almost everyone starts)
- Everything is manual: a data scientist works in a notebook, trains a model, saves a `.pkl`, and hands it
  to engineering (maybe over Slack 😬).
- Deployments are rare (a few times a year), and there's no CI/CD for the model.
- **No monitoring** — nobody knows when the model rots.
- **This is fine** for a proof-of-concept or a model that genuinely never changes. It's a disaster if the
  world moves.

### Level 1 — ML pipeline automation
- The **training process is an automated pipeline** (topic 05), not a person clicking Run.
- You can therefore do **Continuous Training (CT)** — retrain automatically on new data or on a trigger.
- Components are modular and reusable; you version data and models; you validate data automatically.
- **The big win:** the model can refresh itself as data changes, without a human re-running notebooks.

### Level 2 — CI/CD pipeline automation
- The **pipeline itself** is built, tested, and deployed automatically (topic 06). Change the training
  code → CI tests it → CD ships the new pipeline.
- Full monitoring feeding back into automatic retraining.
- Rapid, reliable, frequent deployment. This is the mature end-state.

> **How to use this model:** don't leap to Level 2. **Most teams should aim for a solid Level 1.** The
> jump from 0 → 1 (automate training + start monitoring) delivers the vast majority of the value. Level 2
> is for teams shipping ML frequently at scale.

---

## 5. The MLOps lifecycle (and the map of this track)

MLOps is a **loop**, not a line — that's the whole point:

```
        ┌──────────────────────────────────────────────────────┐
        ▼                                                      │
   ┌─────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐   │
   │  DATA   │──▶│  TRAIN   │──▶│  DEPLOY  │──▶│ MONITOR  │───┘
   │ manage  │   │  track   │   │  serve   │   │  detect  │  (drift detected →
   │ version │   │ evaluate │   │ package  │   │  drift   │   retrain & redeploy)
   └─────────┘   └──────────┘   └──────────┘   └──────────┘
```

Here's how the rest of this track maps onto that loop, and why the order is what it is:

| # | Topic | Where it fits |
|---|---|---|
| 02 | **Experiment Tracking & Reproducibility** | make training *knowable* — what did you run, and can you redo it? |
| 03 | **Data & Feature Management** | version and validate the data the whole thing depends on |
| 04 | **Model Packaging & Serving** | turn a model file into a thing that answers requests |
| 05 | **Pipelines & Orchestration** | automate the steps so a machine runs them, not you (→ Level 1) |
| 06 | **CI/CD for ML** | test and ship code/pipelines automatically (→ Level 2) |
| 07 | **Deployment Strategies & Infrastructure** | ship safely (canary/shadow), and run it at scale |
| 08 | **Monitoring & Observability** | catch decay — the step that closes the loop |
| 09 | **Cloud ML Platforms** | the managed shortcut for all of the above |
| 10 | **LLMOps** | how all of this changes for LLMs |

**Start with 02 and 08.** Tracking (so you know what you did) and monitoring (so you know it's still
working) give the fastest return on effort in almost any team.

---

## 6. Who does MLOps? (and why it exists as a role)

Recall the roles from ML track topic 01. MLOps sits in the seam between them:
- **Data Scientist** — builds the model. Cares about accuracy.
- **ML Engineer / MLOps Engineer** — makes it run reliably in production. Cares about latency, cost,
  uptime, reproducibility, and *whether it's still accurate next month*.
- **Data Engineer** — builds the data pipelines the whole thing eats.
- **DevOps/SRE** — the infrastructure underneath.

In a startup, that's **one person: you.** In a large company they're separate teams, and MLOps is largely
about making the **handoffs** between them not-terrible. (The classic failure: "the data scientist threw a
notebook over the wall and engineering couldn't reproduce it.")

**The mindset shift that matters:** a data scientist asks *"is this model accurate?"* An MLOps engineer
asks *"can I rebuild this exact model six months from now, prove it's still accurate, ship a new version
safely on a Tuesday, and know within an hour if it breaks?"*

---

## 7. Key Takeaways

- **Most models never ship**, and MLOps is the discipline that closes the gap between a working notebook
  and a reliable production system.
- **MLOps = DevOps for ML**, but harder — because you have **three** moving parts (**code + data +
  model**) instead of one. Hence: version data & models, test statistically, and **monitor forever**.
- **"ML code is a tiny box"** — the model is a small fraction of a real ML system; the surrounding
  plumbing is the job. Beware ML's special debts: **CACE/entanglement, hidden feedback loops, data
  dependencies, pipeline jungles.**
- **Maturity levels: 0 (manual) → 1 (automated training pipeline + continuous training) → 2 (automated
  CI/CD for the pipeline).** Aim for a **solid Level 1** — that's where most of the value is.
- The lifecycle is a **loop**: data → train → deploy → **monitor → back to data**. Deployment is not the
  finish line; **models decay while your code stays green.**
- **Fastest wins to start:** experiment tracking (topic 02) and monitoring (topic 08).

---

## 8. Check Your Understanding

1. Give three concrete differences between a model in a notebook and a model in production.
2. Why isn't ML just "DevOps with extra steps"? Explain using the three moving parts.
3. What does "ML code is a tiny box" mean, and what's the practical lesson for your career?
4. Explain CACE ("Changing Anything Changes Everything") and why it makes ML systems hard to modularize.
5. Give an example of a hidden feedback loop.
6. Describe MLOps maturity levels 0, 1, and 2. Which level is your last project at? What's the single
   next thing to fix?
7. Why is monitoring mandatory for ML but optional-ish for a static website?
8. What's the mindset difference between a data scientist and an MLOps engineer?

**Try it now (10 minutes):**
- Take your last ML project and audit it honestly: Could you **rebuild the exact model** today (same data,
  same code, same params)? Could someone **else**? Would you **know** if it got worse? Whatever you
  answered "no" to is your starting point in this track.

---

### What's next
→ **02 · Experiment Tracking & Reproducibility** — the fastest-payoff practice in MLOps: never lose track
of what you ran, and always be able to run it again.

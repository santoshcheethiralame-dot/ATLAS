# ML System Design — Detailed Notes

Study notes for the ML System Design track — the "design YouTube recommendations in 45 minutes" skill.
Assumes the ML track fundamentals; pairs closely with **MLOps** (system design says *what to build*; MLOps
says *how to operate it*). One file per topic, mapped 1:1 to the app's `categorizedMLSysDesignContent.js`
sections. Each note carries: the framework → the reasoning → code → pitfalls → "check your understanding"
quiz + timed practice.

> **This track cannot be learned by reading.** The bottleneck is fluency under time pressure. Every note
> ends with a timed, out-loud exercise. Do those.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [The ML System Design Interview](01-the-ml-system-design-interview.md) | **The 5-step framework**, what's actually assessed, the junior/senior rubric, proxy metrics |
| 02 | [Problem Framing & Requirements](02-problem-framing-and-requirements.md) | The **framing ladder**, "does this need ML?", the clarifying checklist, **labels as a design decision**, multi-objective & guardrails |
| 03 | [Data & Labelling Strategy](03-data-and-labelling-strategy.md) | **Natural labels**, label delay, log impressions!, ⭐**the feedback loop & presentation bias**, active learning, weak supervision |
| 04 | [Feature Engineering at Scale](04-feature-engineering-at-scale.md) | Feature categories (**user×item** & sequence), the freshness axis, ⚠️**training/serving skew** & **Rule #29**, point-in-time correctness, embeddings & cold start |
| 05 | [Model Selection & Training Strategy](05-model-selection-and-training-strategy.md) | ⭐**Rule #4**, GBDT vs neural, Wide & Deep / two-tower / multi-task, **hard negatives**, calibration, **cold start as the default** |
| 06 | [Evaluation: Offline & Online](06-evaluation-offline-and-online.md) | **NDCG@k**, split by time, ⭐**you can't evaluate a different model on your own logs**, why offline≠online, A/B discipline, **interleaving**, long-term holdouts |
| 07 | [Serving, Latency & Scale](07-serving-latency-and-scale.md) | **The latency budget reshapes the design**, p99, precompute vs real-time, caching/distillation, ⭐**graceful degradation**, logging as the data source |
| 08 | [Retrieval & Ranking Systems](08-retrieval-and-ranking-systems.md) | ⭐ **The two-stage pattern** — the most reusable idea in the track. Recall vs precision, **two-tower's shape**, learning-to-rank, re-ranking & MMR |
| 09 | [Case Studies & Common Pitfalls](09-case-studies-and-common-pitfalls.md) | Fraud (where the pattern **doesn't** apply) & feed ranking worked end-to-end, **the pitfalls catalogue**, the five senior sentences |

**Recurring threads across the track:** **clarify before designing** (requirements determine architecture) ·
**start simple, justify complexity** (Rule #4) · **every metric is a proxy and every proxy is gameable**
(Goodhart, again) · **the system creates its own training data** (the feedback loop — the deepest idea here) ·
**reason from the numbers, don't recite patterns** · **state the trade-off, every time** — that's the rubric.

# MLOps — Detailed Notes

Beginner-friendly study notes for the MLOps track — written like a patient teacher. Assumes the ML
fundamentals; the LLMOps note pairs with the GenAI track. One file per topic, mapped 1:1 to the app's
`categorizedMLOpsContent.js` sections. Each note carries: plain-language intuition + analogies →
mechanisms explained in words → code → gotchas → "check your understanding" quiz + hands-on exercises.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [Introduction to MLOps](01-introduction-to-mlops.md) | Why models never ship, **code + data + model**, "ML code is the tiny box", technical debt (CACE, feedback loops), **maturity levels 0/1/2**, the lifecycle loop |
| 02 | [Experiment Tracking & Reproducibility](02-experiment-tracking-and-reproducibility.md) | The `model_final_v2_FINAL.pkl` problem, **the 5 things to pin**, seeds, MLflow/W&B, the **model registry** & lineage |
| 03 | [Data & Feature Management](03-data-and-feature-management.md) | Why git can't version data, **DVC's pointer trick**, **data validation** (Pandera/GE), **training/serving skew**, point-in-time correctness, **feature stores** |
| 04 | [Model Packaging & Serving](04-model-packaging-and-serving.md) | Serialization & pickle's dangers, **Docker as the shipping container**, **batch vs real-time**, FastAPI, **dynamic batching**, BentoML/Triton |
| 05 | [Pipelines & Orchestration](05-pipelines-and-orchestration.md) | **DAGs**, the head-chef analogy, idempotency, storage-not-memory, Airflow/Prefect/Dagster/DVC, **caching**, **Continuous Training** |
| 06 | [CI/CD for Machine Learning](06-cicd-for-machine-learning.md) | Why ML breaks CI/CD, **CI/CD/CT**, testing **code + data + model + pipeline**, **behavioural & slice tests**, fast lane vs slow lane, CML |
| 07 | [Deployment Strategies & Infrastructure](07-deployment-strategies-and-infrastructure.md) | Why offline ≠ online, **canary / shadow / blue-green / A-B**, Kubernetes essentials, readiness probes, KServe, scaling & GPU economics |
| 08 | [Monitoring & Observability](08-monitoring-and-observability.md) | **Silent decay**, **data vs concept drift**, the 4 monitoring layers, **the missing-labels problem**, **prediction drift**, PSI/KS, responding to drift |
| 09 | [Cloud ML Platforms](09-cloud-ml-platforms.md) | SageMaker/Vertex/Azure ML, managed training jobs & endpoints, **lock-in and the portable pattern**, cost surprises, build vs buy |
| 10 | [LLMOps](10-llmops.md) | What changes (**prompts are code**, evals as the core discipline, inverted cost model, vendor drift) and **what stays the same** |

**Recurring threads across the track:** ML = **code + data + model** · the ML code is the tiny box ·
**bad data and model decay fail silently** — convert silence into loud, early alerts · deployment is where
the loop *starts* · always gate promotion on "is it actually better?" · **use the simplest thing that
works** (script+cron before Airflow, Cloud Run before Kubernetes).

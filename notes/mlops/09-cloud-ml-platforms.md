# 09 · Cloud ML Platforms

> **Read top to bottom.** Topics 02–08 taught you to build MLOps from parts: MLflow for tracking, DVC for
> data, Docker for packaging, Airflow for pipelines, K8s for serving, Evidently for monitoring. That's a
> lot of things to run. **Cloud ML platforms sell you all of it, pre-assembled.** This note is about when
> that's a great deal and when it's a trap. Explained plainly.

---

## 1. The pitch: MLOps as a product

Look at what you'd have to operate to do this yourself:

| You need | You'd run |
|---|---|
| experiment tracking + registry (topic 02) | MLflow server |
| data versioning (topic 03) | DVC + S3 |
| feature store (topic 03) | Feast + Redis |
| training compute | GPU VMs you provision |
| pipelines (topic 05) | Airflow |
| serving (topics 04, 07) | Docker + K8s + KServe |
| monitoring (topic 08) | Evidently + Prometheus + Grafana |

That's **seven systems** to install, secure, upgrade, and debug — before you've trained anything. For a
small team, that *is* the project.

**Cloud ML platforms — AWS SageMaker, GCP Vertex AI, Azure ML — bundle all of it** behind one integrated
service. **The pitch: stop being a platform team and go back to doing ML.**

**The analogy:** self-hosting is **building your own kitchen** — you pick every appliance, and it's exactly
what you want, and you also fix the plumbing at midnight. A cloud platform is a **fully-equipped
commercial kitchen you rent** — everything's there, connected, and maintained; you just cook. You pay
rent, and you cook the way the kitchen is laid out.

---

## 2. The three platforms

They are **more alike than different.** Every one has: notebooks, managed training jobs, experiment
tracking, a model registry, pipelines, endpoints, a feature store, and monitoring. Learn one and the
concepts transfer.

| | **AWS SageMaker** | **GCP Vertex AI** | **Azure ML** |
|---|---|---|---|
| Feel | the most **feature-complete** and the most sprawling | the most **coherent/integrated**; strong on BigQuery + TPUs | best if you're a **Microsoft/enterprise** shop |
| Notebooks | SageMaker Studio | Vertex Workbench (Colab Enterprise) | Azure ML Studio |
| Pipelines | SageMaker Pipelines | Vertex AI Pipelines (Kubeflow-based) | Azure ML Pipelines |
| Serving | Endpoints (real-time, serverless, batch, async) | Endpoints | Managed endpoints |
| Monitoring | Model Monitor | Model Monitoring | Data drift monitors |
| Pick it if | you're already on AWS | you're on GCP / love BigQuery | you're an Azure/enterprise org |

> **How to actually choose: pick whichever cloud your data already lives in.** Moving terabytes between
> clouds is slow and expensive (egress fees are the tax nobody budgets for), and your data gravity beats
> every feature-comparison table. This decision is usually already made for you — and that's fine.

**Also worth knowing:** **Databricks** (a strong cross-cloud alternative; it *created* MLflow and is
excellent if your data is in a lakehouse) and lighter tools like Modal / Replicate / Hugging Face
Inference Endpoints, which do one slice (serving/compute) really well without the whole platform.

---

## 3. What you actually get (mapped to what you learned)

Every concept in topics 02–08 has a platform-native version. **Recognizing them is most of the learning
curve:**

- **Managed notebooks** — a hosted JupyterLab attached to cloud storage/GPUs. Convenient; still a notebook,
  so all of topic 01's warnings apply.
- **Managed training jobs** — you submit a container + a script; the platform **provisions a GPU machine,
  runs it, saves the artifact, and shuts the machine down.** ⭐ **This is genuinely one of the best
  features:** you pay for 40 minutes of a big GPU, not for a node you forgot to turn off. It's also where
  **hyperparameter tuning** (ML topic 07) becomes trivial — the platform runs 50 trials in parallel for
  you.
- **Experiment tracking + model registry** — topic 02, hosted. (Often literally MLflow underneath.)
- **Feature store** — topic 03, managed (offline + online halves handled for you).
- **Pipelines** — topic 05, managed. Vertex's is Kubeflow-based; SageMaker Pipelines is its own flavour.
- **Endpoints** — topic 04/07, without touching Kubernetes: autoscaling, A/B traffic splitting, **canary
  and shadow deployments as configuration.** This is a real chunk of work you get for free.
  Flavours: real-time · **serverless** (scale-to-zero, watch cold starts) · **batch transform** (topic 04's
  "prefer batch") · async (for long-running inference).
- **Model monitoring** — topic 08's drift detection, wired in.
- **AutoML** — point it at a table, get a decent model. Honestly useful as a **baseline** (ML topic 01!):
  if your hand-built model can't beat AutoML, that's important information.

> **The key insight for your learning: none of this is new.** They're the same concepts you already know,
> with different names and a bill. That's exactly why topics 02–08 came first — **the platform is an
> implementation detail; the concepts are the skill.**

---

## 4. The honest trade-offs

### ✅ The real wins
- **Speed to production.** Weeks of platform work → an afternoon.
- **No ops burden.** No upgrading Airflow at 11pm.
- **Elastic GPUs** you rent by the minute and never forget about.
- **Integration.** IAM/permissions, logging, VPC, audit trails — done, and consistent with the rest of your
  cloud.
- **Compliance.** Audit trails and lineage out of the box matter enormously in regulated industries.

### ❌ The real costs
- **Vendor lock-in.** This is the big one. SageMaker-specific pipeline code doesn't move to GCP. **The
  mitigation: keep your ML code in plain Python/Docker containers and use the platform only as the
  *runner*.** If your training script is a normal script in a normal container, you can leave. If it's
  woven through proprietary SDK calls, you can't.
- **Cost.** A managed endpoint costs meaningfully more than the raw VM under it, and **ML costs are spiky
  and easy to get wrong** — a forgotten always-on GPU endpoint is the classic five-figure surprise. Set
  budget alerts on **day one**, not after.
- **Complexity/abstraction leaks.** SageMaker in particular has a *lot* of surface area and its own
  vocabulary. Debugging a failing managed job can be worse than debugging your own script, because you can't
  see inside.
- **Less control.** You do it the platform's way. Fighting the platform is a losing game.

---

## 5. The actual decision (build vs buy)

**Use a cloud platform when:**
- You're a **small team without a platform engineer** (the most common case — and the pitch is real).
- You're **already on that cloud** with your data there.
- You need **GPUs occasionally** (renting beats owning by a mile).
- You need **compliance/audit** artifacts.
- You want to ship **now**.

**Self-host / assemble the parts when:**
- You have a **platform team** and enough scale that costs justify their salaries.
- You need **specific tools** the platform doesn't support, or deep customization.
- **Multi-cloud or on-prem** is a hard requirement (regulation, existing hardware).
- You genuinely need to **avoid lock-in** as a strategic matter.

> **The pragmatic middle — what most good teams actually do:** use **open, portable tools for the ML
> logic** (MLflow, Docker, plain Python) and the **cloud for the compute and the endpoints.** You get
> managed GPUs and serving without welding your code to one vendor's SDK. **Own your logic, rent the
> infrastructure.**

**And the beginner advice:** don't start here. Learn topics 02–08 with the free open-source tools **on your
laptop** first. If you learn MLOps as "clicking SageMaker buttons," you've learned SageMaker, not MLOps —
and you'll be lost the moment it breaks or you change jobs. **Concepts first, platform second.**

---

## 6. Code

```python
# The pattern that matters: your code stays PORTABLE; the platform is just the runner.
# `train.py` below is a normal script — it runs on your laptop AND on any cloud.

# --- SageMaker: run my normal script on a rented GPU, then shut it down ---
from sagemaker.pytorch import PyTorch

estimator = PyTorch(
    entry_point="train.py",          # ← plain Python. No SageMaker SDK inside it. This is the trick.
    source_dir="src/",
    role=ROLE,
    instance_type="ml.g5.xlarge",    # a GPU, rented by the minute
    instance_count=1,
    framework_version="2.1",
    py_version="py310",
    hyperparameters={"epochs": 10, "lr": 1e-3},
)
estimator.fit({"train": "s3://bucket/data/train/"})   # provisions → runs → saves → tears down

predictor = estimator.deploy(initial_instance_count=1, instance_type="ml.m5.large")
# ⚠️ This endpoint bills 24/7 until you delete it. THE classic surprise invoice.
# predictor.delete_endpoint()

# --- Vertex AI: same idea, different vocabulary ---
# from google.cloud import aiplatform
# job = aiplatform.CustomTrainingJob(display_name="train", script_path="train.py",
#                                    container_uri=IMAGE, requirements=["scikit-learn"])
# model = job.run(replica_count=1, machine_type="n1-standard-8", accelerator_type="NVIDIA_TESLA_T4")
# endpoint = model.deploy(machine_type="n1-standard-4")
```

Notice: **`train.py` is untouched.** It logs to MLflow, reads from S3/GCS, and doesn't import a vendor SDK.
That single discipline is what keeps your exit door open.

---

## 7. Key Takeaways

- Cloud ML platforms (**SageMaker / Vertex AI / Azure ML**) sell you **topics 02–08 pre-assembled** —
  tracking, registry, feature store, pipelines, endpoints, monitoring — so a small team can stop being a
  platform team. *(The rented commercial kitchen.)*
- **The three are more alike than different.** **Choose the one where your data already lives** — data
  gravity and egress fees beat feature tables.
- The standout wins: **managed training jobs** (rent a GPU by the minute, auto-shutdown, parallel HPO) and
  **endpoints** (autoscaling + canary/shadow **as config**, no Kubernetes).
- **None of it is new** — it's the same concepts with new names and a bill. That's why you learned the
  concepts first: **the platform is an implementation detail; the concepts are the skill.**
- The real costs: **vendor lock-in**, **spiky costs** (the forgotten always-on GPU endpoint — set budget
  alerts on day one), abstraction leaks, and less control.
- **The pragmatic middle: own your logic, rent the infrastructure.** Keep ML code in plain
  Python/Docker/MLflow; let the platform be the *runner*, not the framework.
- **Beginners: learn with the free tools locally first.** Learning "SageMaker buttons" is not learning
  MLOps.

---

## 8. Check Your Understanding

1. What's the pitch for a cloud ML platform? Use the "rented commercial kitchen" analogy.
2. List the seven systems you'd otherwise self-host, and which topic each came from.
3. How should you actually choose between SageMaker, Vertex AI, and Azure ML? Why is that the deciding
   factor?
4. Why are managed training jobs such a good deal? What does "rent by the minute" change?
5. Name four platform features and the topic (02–08) each corresponds to.
6. What is vendor lock-in here, and what's the concrete discipline that mitigates it?
7. What's the classic cloud ML cost surprise, and how do you prevent it?
8. Give three situations where self-hosting genuinely beats a platform.
9. Why shouldn't a beginner learn MLOps by starting with SageMaker?

**Try it hands-on:**
- Take a `train.py` you already have and run it as a **managed training job** on any cloud's free tier —
  **without changing the script**. That's the portable pattern; feel how the platform is just a runner.
- Deploy it to an endpoint, call it once, and then **delete the endpoint**. Then go look at the billing
  console and see what one hour cost. That number will teach you more than any article.
- Compare: run the same training locally vs as a managed job. Note the difference in setup time, cost, and
  how much you had to think about the machine.

---

### What's next
→ **10 · LLMOps** — the final topic: how everything in this track changes (and what stays exactly the same)
when the model is a large language model.

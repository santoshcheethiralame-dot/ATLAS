# 04 · Model Packaging & Serving

> **Read top to bottom.** You have a trained model file. Nobody can use it. This note is about the gap
> between `model.pkl` and *"a thing my company's app can actually call."* Two halves: **packaging** (making
> it run anywhere) and **serving** (making it answer requests). Explained plainly.

---

## 1. The problem: a `.pkl` file is not a product

Your model lives as a file on your laptop, loadable only inside your notebook, with your exact Python
version and library set. To be useful it must:
- **Run somewhere else** (a server), not just your machine → **packaging**.
- **Answer requests** from other software → **serving**.
- **Be reliable, reasonably fast, and reproducible** → both.

This note walks that path in order: **serialize → containerize → wrap in an API → serve at scale.**

---

## 2. Serialization — saving the model itself

**Serialization** = turning your in-memory model object into a file.

- **Pickle / joblib** (scikit-learn) — the default. **`joblib` is preferred** for sklearn (faster with big
  NumPy arrays).
  > ⚠️ **Two real dangers.** (1) **Pickle is not secure** — unpickling runs arbitrary code, so *never*
  > load a pickle from an untrusted source. (2) **Pickle is fragile** — it stores references to your
  > classes/library versions, so loading it with a different sklearn version can break or, worse, *silently
  > behave differently*. This is exactly why you pin the environment (topic 02).
- **ONNX** — an *open, framework-neutral* format. Export from sklearn/PyTorch/TF and run it anywhere with
  ONNX Runtime, often much faster. Great for escaping Python at inference time.
- **Framework-native** — `torch.save` / SavedModel (TF). Fine within that ecosystem.
- **MLflow Models** — a wrapper format that stores the model *plus* its environment (conda/pip
  requirements) and a standard interface (`predict`). This is why MLflow's registry (topic 02) is a good
  handoff point — the artifact carries its own environment spec.

> **The rule:** a saved model without its environment is a liability. Pair every artifact with its
> dependency versions — or better, a container.

---

## 3. Containerization (Docker) — "it works on my machine" ends here

### 3.1 The idea
A **Docker container** packages your code, your model, your Python, your libraries, *and* the OS-level
bits into **one image that runs identically anywhere** — your laptop, a colleague's Mac, a cloud server.

**The analogy — shipping containers.** Before them, cargo was loaded loose and chaotically; every port
handled every item differently. The standard steel box changed everything: **the port doesn't care what's
inside**, it just moves boxes. Docker is that for software: the server doesn't care what's inside your
image, it just runs it.

**Why it matters for ML specifically:** ML dependency stacks are notoriously fragile (CUDA versions, glibc,
numpy/scipy pins, that one package that only builds on Linux). Docker pins *all* of it — this is the
strongest form of the "environment" pin from topic 02.

**Key words:**
- **Dockerfile** — the recipe (how to build the image).
- **Image** — the built, immutable artifact (like a class).
- **Container** — a running instance of an image (like an object).
- **Registry** — where images live (Docker Hub, ECR, GCR).

### 3.2 A real ML Dockerfile
```dockerfile
FROM python:3.11-slim                    # a pinned, minimal base

WORKDIR /app

# Copy requirements FIRST and install — this layer caches, so code edits
# don't force a slow re-install of torch every build. (Big practical win.)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY ./app ./app                         # your serving code
COPY ./models/model.joblib ./models/     # the model artifact

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```
**Practical notes:** use `-slim` (or distroless) base images to keep them small; **order layers
cheapest-changing → most-changing** for caching; `.dockerignore` your data and `.git`; don't bake secrets
in (pass env vars at runtime); for GPUs, start from an NVIDIA CUDA base image.

> **Should the model be *inside* the image?** Two schools: **bake it in** (fully immutable and
> reproducible — the image *is* the deployment; my default) or **load it at startup from the registry/S3**
> (one image, swap models without rebuilding). Baking-in is simpler and safer; loading-at-startup is
> better when models change far more often than code.

---

## 4. The big architectural decision: batch vs real-time

**Decide this before writing any serving code** — it shapes everything.

| | **Batch (offline) inference** | **Real-time (online) inference** |
|---|---|---|
| How | run predictions on a schedule (nightly), store results | a live API answers per request |
| Latency | hours are fine | milliseconds matter |
| Example | nightly churn scores for all users → a table | fraud check *during* a transaction |
| Complexity | **low** — it's just a scheduled job (topic 05) | high — servers, scaling, uptime, latency |
| Cost | cheap; use big efficient batches | pay for always-on capacity |
| Serving | a database lookup! | a model call |

**The advice everyone learns the hard way: use batch if you possibly can.** If your app can read a
precomputed score from a table, you've reduced a hard distributed-systems problem to a `SELECT`. Real-time
is *necessary* only when the prediction depends on information that exists **only at request time** (this
transaction, this session, this photo the user just uploaded).

**Streaming** sits between: process events continuously as they arrive (Kafka + a stream processor).
Needed for near-real-time features and event-driven scoring.

---

## 5. Serving — wrapping the model in an API

For real-time, you expose the model over HTTP. The standard Python tool is **FastAPI** (fast, async,
automatic validation via Pydantic, auto-generated docs).

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field
import joblib, logging

app = FastAPI(title="Fraud Detector")
model = joblib.load("models/model.joblib")     # ← load ONCE at startup, not per request!

class Txn(BaseModel):                          # schema validation = topic 03's rules, at the edge
    amount: float = Field(gt=0)
    hour: int = Field(ge=0, le=23)
    country: str

@app.get("/health")                            # liveness probe — every orchestrator needs this
def health():
    return {"status": "ok"}

@app.post("/predict")
def predict(txn: Txn):
    features = [[txn.amount, txn.hour, hash(txn.country) % 100]]
    proba = float(model.predict_proba(features)[0][1])
    logging.info({"amount": txn.amount, "proba": proba})    # log inputs+outputs → topic 08!
    return {"fraud_probability": proba, "model_version": "v3"}
```

**The non-obvious things that matter:**
1. **Load the model once at startup** (module level / lifespan handler), never inside the request
   handler. Loading a model per request is *the* classic beginner performance disaster.
2. **Validate the input** (Pydantic) — this is topic 03's data validation applied at the serving edge.
   Reject nonsense before it reaches the model.
3. **Expose `/health`** — Kubernetes and load balancers need it to know if you're alive (topic 07).
4. **Log inputs and predictions** — you cannot monitor drift (topic 08) on data you didn't save.
5. **Return the model version** — essential for debugging "which model said that?"
6. **Beware the GIL / CPU-bound work** — a synchronous `predict` blocks the event loop; run multiple
   workers (`uvicorn --workers 4`) or use `def` (threadpool) rather than `async def` for CPU-bound
   handlers.

---

## 6. Dedicated serving frameworks (when FastAPI isn't enough)

FastAPI is perfect to start. But you'll hand-roll batching, versioning, and GPU management. Dedicated
servers give you those for free:

| Tool | What it gives you | Best for |
|---|---|---|
| **BentoML** | packages model + code + deps into a "Bento"; adaptive batching, easy containerization | **the pragmatic all-rounder**; great DX |
| **NVIDIA Triton** | multi-framework, GPU-optimized, dynamic batching, model ensembles, concurrent models | **serious GPU serving at scale** |
| **TorchServe** | PyTorch-native serving | PyTorch shops |
| **TF Serving** | TensorFlow-native, battle-tested | TensorFlow shops |
| **KServe / Seldon** | serving *on Kubernetes* — autoscaling, canaries, standard inference protocol | K8s-native platforms (topic 07) |
| **vLLM** | LLM-specific (PagedAttention, continuous batching) | **LLMs** (topic 10) |

**The one concept that justifies all of them: dynamic/adaptive batching.** GPUs are massively parallel —
predicting on 1 item wastes almost all the chip. A serving framework **waits a few milliseconds, gathers
the requests arriving in that window, and predicts on them as one batch.** You trade ~5ms of latency for
several-fold throughput. Hand-rolling this correctly is genuinely hard; frameworks give it to you as a
config flag.

> **Progression:** FastAPI (learn + ship v1) → BentoML/Triton (when you need throughput/GPU) → KServe
> (when you're on Kubernetes and want autoscaling + canaries).

---

## 7. Optimizing inference (making it fast and cheap)

Same ideas as GenAI topic 10, generalized:
- **Batching** (above) — the single biggest throughput lever.
- **Quantization** — lower-precision weights (fp32 → fp16/int8): smaller, faster, small accuracy cost.
- **ONNX Runtime / TensorRT** — compile the model into an optimized graph; often 2–5× faster with no
  accuracy change. Cheapest real win available.
- **Distillation / pruning** — train a smaller model to mimic the big one, or cut redundant weights.
- **Caching** — identical inputs are common in the real world; cache the results.
- **Right-size the hardware** — many classical models are *faster on CPU* than GPU (the data transfer
  dominates). Don't rent a GPU reflexively; **measure**.

---

## 8. Key Takeaways

- The path from artifact to product: **serialize → containerize → API → serve at scale.**
- **Serialization:** `joblib` for sklearn, but **pickle is insecure and version-fragile** — never load
  untrusted pickles, always pin the environment. **ONNX** frees you from the framework; **MLflow Models**
  bundle the environment with the artifact.
- **Docker is the shipping container of software** — it pins code + model + libs + OS so it runs
  identically everywhere. Order layers for caching, keep images slim, never bake in secrets.
- **Decide batch vs real-time first.** **Prefer batch** whenever the prediction doesn't need
  request-time information — it turns a hard serving problem into a database lookup.
- **FastAPI** is the default real-time server. **Load the model once at startup**, validate inputs,
  expose `/health`, **log inputs + predictions** (monitoring depends on it), and return the model version.
- **Dedicated servers** (BentoML, Triton, KServe, vLLM) exist mainly for **dynamic batching**, GPU
  efficiency, and versioning — trade a few ms of latency for large throughput gains.
- **Cheapest speed wins:** ONNX/TensorRT compilation, quantization, batching, caching — and *measure*
  before assuming you need a GPU.

---

## 9. Check Your Understanding

1. Why isn't a `.pkl` file a product? Name the three things it must gain.
2. Give the two dangers of pickle. What's the fix for each?
3. Explain Docker with the shipping-container analogy. Why is it *especially* valuable for ML?
4. Why should `COPY requirements.txt` come before `COPY ./app` in a Dockerfile?
5. Batch or real-time for each: (a) nightly churn scores, (b) fraud check during checkout,
   (c) a recommendation carousel on a homepage, (d) detecting objects in a user's just-uploaded photo.
   Justify.
6. Why is "prefer batch" such common advice?
7. What's the classic beginner mistake in a FastAPI serving script, and why does it destroy performance?
8. Why must you log inputs *and* predictions at serving time?
9. Explain dynamic batching. What does it trade, and why does it help GPUs so much?
10. Name three ways to make inference faster, and one reason a GPU might be the *wrong* choice.

**Try it hands-on:**
- Take any trained sklearn model → save with joblib → wrap in the FastAPI app above → write the Dockerfile
  → `docker build` → `docker run` → hit `/predict` with curl. **That end-to-end loop is the core skill of
  this topic.**
- Deliberately move `joblib.load()` *inside* the request handler and benchmark it against loading at
  startup. Feel the difference.
- Export the same model to ONNX and benchmark ONNX Runtime vs the native predict. Free speed.

---

### What's next
→ **05 · Pipelines & Orchestration** — automating the steps so a machine runs your training, not you
clicking cells. This is the jump to MLOps maturity Level 1.

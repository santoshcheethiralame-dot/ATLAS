# 10 · LLMOps

> **The final topic — read top to bottom.** LLMs broke a lot of MLOps assumptions, and a whole vocabulary
> ("LLMOps") grew up around the difference. This note answers two questions honestly: **what actually
> changes**, and **what stays exactly the same** (more than the hype suggests). It ties this track to the
> GenAI track — especially **GenAI topics 09 (Evaluation) and 10 (Deployment)**, which are the same story
> from the model-builder's side.

---

## 1. What is LLMOps, really?

**LLMOps = MLOps for systems built on large language models.**

The honest framing: it is **not** a new discipline. It's MLOps where a few variables changed so drastically
that the practices had to bend. The loop from topic 01 — **data → build → deploy → monitor → repeat** — is
unchanged. What changed is *what lives in each box.*

**The single biggest shift:** in classical MLOps you **train the model**, so most of your rigour goes into
training (tracking runs, versioning data, retraining on drift). In LLMOps, **someone else trained the
model** — you *adapt* and *orchestrate* it. So the centre of gravity moves from **training** to
**prompting, retrieval, evaluation, and cost**.

```
   Classical MLOps: your data → YOUR TRAINING → your model → serve → monitor
   LLMOps:          someone else's giant model → YOUR PROMPT + YOUR DATA (RAG) → serve → monitor
                                                 └── this is where your engineering now lives
```

---

## 2. What genuinely changes (and why)

| | **Classical ML** | **LLMs** |
|---|---|---|
| **The model** | you train it | **pretrained** — you adapt (prompt/RAG/fine-tune) |
| **Your main artifact** | model weights | **the prompt + the retrieval pipeline** |
| **Versioning** | data + model | **prompts** (!), retrieval config, model *vendor version* |
| **Output** | a number/class — comparable | **free text — no single right answer** |
| **Evaluation** | accuracy/F1 vs labels | **LLM-as-judge, rubrics, human review** (GenAI 09) |
| **Cost driver** | training compute (one-off) | **inference tokens (forever)** |
| **Latency** | milliseconds | **seconds** — streaming becomes a UX requirement |
| **Failure mode** | wrong prediction | **fluent, confident hallucination** |
| **Security** | data leakage | **prompt injection**, jailbreaks, the lethal trifecta |
| **The model changes** | when *you* retrain | **when the vendor updates it, silently** |

Six things deserve their own attention:

### 2.1 Prompts are code — version them
Your prompt *is* application logic. A one-word change can swing behaviour dramatically. So it needs
everything code gets: **git, review, versioning, tests, and staged rollout.** A prompt sitting untracked in
a notebook (or worse, pasted into a UI) is unversioned production logic. (GenAI topic 03 said this; here's
its MLOps home.)

### 2.2 Evaluation is the hard problem, and it's now central
In classical ML, evaluation is a solved-ish step (accuracy on a test set). With LLMs there's **no single
right answer**, so evaluation becomes the **core engineering discipline** — build your own eval set,
deterministic checks where possible, LLM-as-judge with rubrics, human calibration. **This is the #1 thing
that separates an LLM demo from an LLM product.** (All of GenAI topic 09.)

### 2.3 The cost model inverts
Classical ML: expensive to *train* once, cheap to *serve* forever. LLMs: free to "train" (someone else
paid), **expensive to serve forever** — you pay per token, per request, for the life of the product. So
cost engineering moves from a footnote to a daily concern: **prompt caching, model routing, output caps,
semantic caching** (GenAI topic 10).

### 2.4 You don't control the model
An API model can **change under you** with no code change on your side. Your evals are the only thing that
notices. Mitigations: **pin model versions** where the vendor allows, run your eval set on a schedule
(regression testing against the *vendor*), and keep a fallback provider.

### 2.5 Non-determinism is the default
Same input, different output (temperature/sampling — GenAI topic 02). This breaks "assert output ==
expected" testing and makes debugging harder. Set `temperature=0` for anything you need to test
deterministically — and accept that even then it's not a guarantee.

### 2.6 New security surface
**Prompt injection** (GenAI topics 03/07) has no clean fix and becomes a production concern the moment
untrusted text meets tools or private data. Plus PII leaving your infra to a third-party API. This belongs
in your deployment checklist, not a footnote.

---

## 3. What stays exactly the same (the reassuring part)

Hype says "forget everything you knew." Wrong. Most of this track transfers directly:

- **The loop** (topic 01) — build → deploy → **monitor** → improve. Identical.
- **Containers & serving** (topic 04) — it's still a Docker image behind an API.
- **Pipelines & orchestration** (topic 05) — your RAG indexing job is *exactly* a scheduled pipeline
  (chunk → embed → upsert). Airflow doesn't care that it's an LLM.
- **CI/CD** (topic 06) — test on every push; the tests just changed shape (evals instead of `assert
  accuracy > 0.85`).
- **Deployment strategies** (topic 07) — **canary and shadow are *more* valuable here**, not less, because
  offline eval predicts online quality even *worse* for LLMs than for classical ML.
- **Monitoring & observability** (topic 08) — still mandatory, still about drift and silent decay. **Log
  every request/response.**
- **Data management** (topic 03) — your RAG corpus is a dataset. It needs versioning and validation like
  any other. (Re-indexed with a different embedding model? That's a data version change — GenAI topic 05.)
- **Cloud platforms** (topic 09) — same build-vs-buy calculus.

> **The line worth internalizing: LLMOps is MLOps with a different centre of gravity — not a different
> universe.** If you know this track, you're ~70% of the way to LLMOps already.

---

## 4. The LLMOps stack (what's actually different in the toolbox)

| Job | Classical (this track) | LLM equivalent |
|---|---|---|
| Track experiments | MLflow, W&B | LangSmith, Langfuse, W&B Weave, MLflow (has LLM support) |
| Version the artifact | model registry | **prompt registry** + model/vendor version pinning |
| The "training data" | your dataset (DVC) | **your RAG corpus** (still needs versioning!) |
| Serve it | FastAPI, Triton, KServe | an API vendor, or **vLLM/TGI** if self-hosting |
| Evaluate | sklearn metrics | **evals**: RAGAs, LLM-as-judge, your own eval set |
| Monitor | Evidently (drift) | **tracing** (Langfuse/LangSmith): prompts, retrievals, tool calls, tokens, cost, user feedback |
| Optimize cost | right-size the instance | **prompt caching, routing, output caps, quantization** |
| Guardrails | input validation | injection filters, PII detection, output validation, refusals |

**The thing to notice:** the *jobs* are identical (track, version, serve, evaluate, monitor, optimize).
Only the tools changed. That's the proof it's the same discipline.

---

## 5. The LLMOps loop in practice

```
   ┌────────────────────────────────────────────────────────────────┐
   ▼                                                                │
 PROMPT/RAG  →  EVAL SET  →  CI (evals on every change)  →  CANARY  │
 (versioned)     (your 20-50    ↓ regression?              (1% traffic)
                  real cases)   BLOCK the merge                │
                                                               ▼
                                              TRACE in production (Langfuse)
                                              ↓ cost, latency, thumbs-down, bad answers
                                              └──► every failure becomes a NEW EVAL CASE ──┘
```

**That final arrow is the whole game.** In classical MLOps, the loop closes with *retraining on drifted
data*. In LLMOps, it closes with **production failures becoming permanent eval cases**. Your eval set is
the asset that compounds — it's the moat. (GenAI topic 09 said the same thing; this is its operational
form.)

**And the self-hosting question** (GenAI topic 10, in MLOps terms): APIs are cheap at low volume and
brutal at scale; a GPU costs the same whether you send it 10 requests or 10 million. Self-host when
privacy, steady high volume, deep customization, or vendor-stability demand it — and then everything in
topics 04–07 (containers, serving, K8s, canaries) is suddenly *your* problem again. **That's when this
whole track pays for itself.**

---

## 6. Code

```python
# LLMOps in miniature: versioned prompt + tracing + evals in CI.

# 1) The prompt is CODE — versioned in git, not pasted in a UI.
# prompts/support_agent_v3.txt  (git-tracked, reviewed in PRs, referenced by version)
PROMPT_VERSION = "support_agent_v3"

# 2) Trace EVERYTHING in production — this is topic 08's observability, LLM-shaped.
from langfuse.decorators import observe

@observe()                     # captures inputs, outputs, latency, tokens, cost per call
def answer(question: str) -> str:
    chunks = retriever.invoke(question)             # log WHAT WAS RETRIEVED (GenAI 04:
    context = "\n".join(c.page_content for c in chunks)   # 80% of RAG bugs are retrieval bugs)
    resp = client.messages.create(
        model="claude-sonnet-5",                    # PIN the version — vendors change models
        temperature=0,                              # deterministic-ish → testable
        max_tokens=400,                             # cap cost + latency
        system=load_prompt(PROMPT_VERSION),
        messages=[{"role": "user", "content": f"<context>{context}</context>\n\n{question}"}],
    )
    return resp.content[0].text
```

```yaml
# 3) CI: run your eval set on every prompt change — this is topic 06, LLM-shaped.
# .github/workflows/evals.yml
name: LLM Evals
on:
  pull_request:
    paths: ["prompts/**", "src/rag/**"]       # prompt changes trigger evals, like code changes trigger tests
jobs:
  eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pip install -r requirements.txt
      - name: Run eval set
        run: pytest tests/evals -v            # deterministic checks + LLM-as-judge (GenAI 09)
        env: { ANTHROPIC_API_KEY: "${{ secrets.ANTHROPIC_API_KEY }}" }
      # CML-style: post the eval scores + a diff vs main into the PR (topic 06)
```

---

## 7. Key Takeaways

- **LLMOps = MLOps with a different centre of gravity**, not a different universe. The loop (build →
  deploy → monitor → improve) is unchanged; **someone else trained the model**, so your engineering moves
  from **training** to **prompting, retrieval, evaluation, and cost**.
- **What changes:** **prompts are code** (version/review/test them) · **evaluation becomes the core
  discipline** (no single right answer) · **the cost model inverts** (cheap to train, expensive to serve
  *forever*) · **you don't control the model** (vendors update it silently — pin versions, run evals on a
  schedule) · **non-determinism** breaks exact-match testing · **prompt injection** is a new security
  surface.
- **What stays the same:** containers, serving, pipelines (your RAG indexer *is* an Airflow DAG), CI/CD,
  **canary/shadow (more valuable here, not less)**, monitoring/observability, data versioning (your RAG
  corpus is a dataset), and the build-vs-buy calculus.
- **The tools changed, the jobs didn't** — track/version/serve/evaluate/monitor/optimize, with
  LangSmith/Langfuse/RAGAs/vLLM in place of MLflow/Evidently/Triton.
- **The loop closes differently:** classical MLOps retrains on drift; **LLMOps turns every production
  failure into a permanent eval case.** Your eval set is the compounding asset.

---

## 8. Check Your Understanding

1. In one sentence, how is LLMOps different from MLOps? What single fact drives most of the differences?
2. Why are prompts "code"? What should they get that a notebook cell doesn't?
3. How does the cost model invert between classical ML and LLMs? What does that change day-to-day?
4. "You don't control the model." What can go wrong, and what are two mitigations?
5. Name four things from topics 01–09 that transfer to LLMOps completely unchanged.
6. Why is your RAG indexing job just an ordinary pipeline (topic 05)? Why is your RAG corpus just a dataset
   (topic 03)?
7. Why are canary and shadow deployments *more* valuable for LLMs than for classical ML?
8. How does the improvement loop close in classical MLOps vs LLMOps?
9. Why is your eval set described as "the moat"?

**Try it hands-on:**
- Take any LLM app you've built: move the prompt into a **git-tracked file with a version name**, add
  **tracing** (Langfuse — ~2 lines), and add a **GitHub Action that runs a 20-case eval set on every PR
  that touches the prompt**. That's LLMOps, complete, in an afternoon.
- Change one word in your prompt and watch the eval scores move in CI. You've just made prompt changes
  reviewable — which almost nobody does.
- Look at your traces after a day of use. Find the worst answer. **Add it to your eval set.** That's the
  loop turning.

---

## 🎓 MLOps Track — Complete!

You've gone from "my model works in a notebook" to running ML systems in production:

**why MLOps exists → experiment tracking → data & features → packaging & serving → pipelines → CI/CD →
deployment strategies → monitoring → cloud platforms → LLMOps.**

The threads that tie the whole track together:
1. **ML = code + data + model.** Every difference between MLOps and DevOps flows from those two extra
   moving parts.
2. **The ML code is the tiny box.** The plumbing around it is the job — and the career.
3. **Bad data and model decay fail *silently*.** Everything here — validation, tracking, monitoring, evals
   — exists to convert silent failure into a loud, early alert.
4. **Deployment is not the finish line; it's where the loop starts.** Monitor → detect → retrain →
   evaluate → deploy → monitor.
5. **Always gate promotion on "is it actually better?"** — never blind-retrain, never blind-ship. Canary
   what you can't be sure of.
6. **Use the simplest thing that works:** script + cron before Airflow, Cloud Run before Kubernetes, a
   shared feature library before a feature store. Complexity should be *earned*.

→ **You've now completed ML → Deep Learning → Generative AI → MLOps.** The remaining tracks are
**Prerequisites** (the math foundations) and **Research Papers** (the primary sources behind everything
above).

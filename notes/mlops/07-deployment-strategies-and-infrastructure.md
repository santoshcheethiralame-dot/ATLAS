# 07 · Deployment Strategies & Infrastructure

> **Read top to bottom.** You have a containerized model (topic 04), an automated pipeline (topic 05), and
> CI/CD (topic 06). Now: **how do you actually put a new model in front of real users without breaking
> anything?** This note is about shipping *safely* and running it *at scale*. Explained plainly.

---

## 1. The problem: "deploy" is where confidence goes to die

Your new model scored better offline. Every test passed. So you swap it into production… and conversions
drop 8%.

**How is that possible?** Because offline metrics are a *proxy*. The real world has:
- **Different data** than your test set (topic 03: drift, skew).
- **Behaviour your metrics didn't measure** — the model's mistakes might be concentrated exactly where
  they hurt (topic 06: slices).
- **Feedback loops** — your model changes user behaviour, which changes the data (topic 01).
- **Engineering realities** — the new model is 3× slower, so the page times out, so people leave. Accuracy
  went up; revenue went down.

> **The core lesson of this note: offline metrics predict online performance imperfectly.** So don't bet
> everything on a switch-flip. **Deploy gradually and measure in production.** Every strategy below is a
> way of buying information before you buy risk.

---

## 2. The deployment strategies (the important part)

### 2.1 Big Bang / Recreate — the one to avoid
Shut down v1, start v2. Everyone gets the new model instantly.
- ✅ Simple.
- ❌ Downtime, and **100% of users hit an unproven model at once.** If it's bad, everybody suffers, and
  your rollback is a panic.
- **Use for:** internal tools, non-critical batch jobs. Not for anything that matters.

### 2.2 Blue-Green — instant switch, instant rollback
Run **two identical production environments**: **Blue** (current, live) and **Green** (new). Deploy v2 to
Green, test it there, then **flip the load balancer** to send all traffic to Green. Keep Blue running.
- ✅ **Zero downtime, and rollback is instant** — flip the switch back to Blue.
- ❌ **Double the infrastructure cost**, and all users still switch at once (you just recover fast).
- **Use for:** when you need instant rollback and can afford 2× resources.

### 2.3 Canary — the workhorse ⭐
Send **a small slice of traffic** (1% → 5% → 25% → 100%) to the new model, watching metrics at each step.
Problems? Route that slice back to v1. Only a few users were affected.
- ✅ **Limits the blast radius.** Real production feedback, gradually.
- ❌ Slower; needs traffic routing and good monitoring to be worth anything.
- **Use for:** most real-world model deployments. **This is the default.**

> **The name:** a *canary in a coal mine* — miners carried a canary underground because it would react to
> toxic gas before the humans did. Your 1% of traffic is the canary: it detects the danger before it
> reaches everyone.

### 2.4 Shadow (dark launch) — the ML special ⭐
Send **100% of production traffic to *both* models**, but **only v1's answers are used.** v2 predicts in
the dark; you log its answers and compare.
- ✅ **Zero risk** — v2 can't affect a single user. You get **real production traffic** at full volume, and
  you also test the *engineering* (latency, memory, crashes) under real load.
- ❌ Double the compute; and you learn **what v2 *would* have said**, not what users would have *done*
  about it (no feedback on clicks/conversions).
- **Use for:** high-stakes models (fraud, medical, credit) and for validating a big architectural change
  before risking anyone.

**Shadow is uniquely valuable in ML** because it separates two questions: "does it run correctly at
production scale?" (shadow answers this) and "does it make the business better?" (only canary/A-B can).

### 2.5 A/B Testing — the one that answers the real question
Split users into groups: group A gets v1, group B gets v2. Then measure **the business metric** —
conversions, revenue, click-through — with statistical rigour.
- ✅ **The only way to know if the new model is actually *better for the business*.** Accuracy is a proxy;
  this is the truth.
- ❌ Needs enough traffic for significance, careful experiment design, and time.
- **Use for:** when the decision is "is this model worth shipping?" and you have the traffic.

> **The distinction people miss:** canary asks *"is it broken?"* A/B asks *"is it better?"* They're
> different questions and you often want both — canary first (safety), then A/B (value).

**Summary:**

| Strategy | Blast radius | Answers | Cost |
|---|---|---|---|
| Big bang | everyone | nothing until it's too late | cheap |
| Blue-green | everyone (but instant undo) | "can we roll back fast?" | 2× infra |
| **Canary** | 1–5% | **"is it broken?"** | low |
| **Shadow** | **nobody** | **"does it run right at scale?"** | 2× compute |
| **A/B** | a defined % | **"is it actually better for the business?"** | needs traffic + time |

---

## 3. Infrastructure: where does the container run?

Your Docker image (topic 04) needs a home. In roughly increasing order of power and pain:

- **A VM** (EC2 instance) + `docker run` — dead simple, you manage everything. Fine for one small service.
- **Serverless containers** (Cloud Run, AWS App Runner, Fargate) — you hand over a container, it
  autoscales (including to zero), you don't manage servers. **Massively underrated for ML APIs** —
  often the right answer.
  > ⚠️ **Cold starts** are the ML gotcha: scaling from zero means loading a large model into memory on the
  > first request → a slow first response. Mitigate with min-instances or smaller models.
- **Serverless functions** (Lambda) — great for tiny models/glue; awkward for big ones (size limits,
  cold starts, no GPU).
- **Kubernetes (K8s)** — the industry standard for running containers at scale.
- **Managed ML platforms** (SageMaker/Vertex endpoints) — the shortcut (topic 09).

### 3.1 Kubernetes — the concepts you actually need
K8s is huge, but you can be effective knowing a handful of ideas. **The one-line summary: you declare the
desired state, and K8s continuously works to make reality match.** (You say "I want 3 healthy replicas";
K8s notices when one dies and starts another. You don't do anything.)

- **Pod** — the smallest unit: one (or a few) running containers.
- **Deployment** — "keep N replicas of this pod running, and here's how to roll out a new version."
- **Service** — a stable network address + load balancing across the pods (they come and go).
- **Ingress** — routes outside traffic in.
- **HPA (Horizontal Pod Autoscaler)** — automatically add/remove pods based on CPU/latency/custom metrics.
- **Liveness/readiness probes** — K8s calls your `/health` endpoint (topic 04!). **Readiness** = "can it
  take traffic yet?" (crucial for ML: your model takes 30s to load — don't send traffic until it's
  actually loaded). **Liveness** = "is it stuck? restart it."
- **Resource requests/limits** — how much CPU/RAM/GPU your pod needs. ML pods are memory-hungry; get this
  wrong and you get OOM-killed.

**K8s-native ML serving:** **KServe** and **Seldon Core** build on K8s to give you, *as configuration*,
the things you'd otherwise hand-roll: autoscaling (including **scale-to-zero**), **canary rollouts**
(`trafficPercent: 10`), a standard inference protocol, and explainability/monitoring hooks. If you're
already on K8s, these save real work.

> **Honest advice: do not start with Kubernetes.** It's a genuine operational commitment — a full-time
> skill. Start with **serverless containers (Cloud Run)** or a managed endpoint. Adopt K8s when you have
> many services, a platform team, or specific scaling/GPU needs. "We used K8s for our one model API" is a
> very common, very expensive mistake.

---

## 4. Scaling & cost realities for ML

- **Horizontal** (more replicas) vs **vertical** (a bigger machine). Prefer horizontal — it's more
  resilient and elastic. But note: **each ML replica loads its own copy of the model into memory**, so 10
  replicas of a 4GB model = 40GB. Model size shapes your scaling economics.
- **Autoscale on the right signal.** CPU% is a poor proxy for an ML service; scale on **request latency**
  or **queue depth**.
- **GPUs are expensive and can't be shared naively.** Options: batch requests (topic 04), use Triton to run
  **multiple models per GPU**, or check whether you need a GPU at all — **many classical models are faster
  on CPU.**
- **Scale to zero** for spiky/internal traffic (Cloud Run, KServe) — pay nothing when idle, at the cost of
  cold starts.
- **Right-size**: the most common cloud waste is an over-provisioned always-on GPU node serving 4 requests
  an hour.

---

## 5. Code

```yaml
# Kubernetes Deployment for an ML API — the concepts made concrete
apiVersion: apps/v1
kind: Deployment
metadata: { name: fraud-api }
spec:
  replicas: 3                              # desired state: 3 healthy pods, always
  selector: { matchLabels: { app: fraud-api } }
  template:
    metadata: { labels: { app: fraud-api } }
    spec:
      containers:
        - name: api
          image: myregistry/fraud-api:v3   # the immutable image from topic 04
          ports: [{ containerPort: 8000 }]
          resources:                       # ML pods are memory-hungry — be explicit
            requests: { memory: "2Gi", cpu: "1" }
            limits:   { memory: "4Gi", cpu: "2" }
          readinessProbe:                  # "don't send traffic until the model is LOADED"
            httpGet: { path: /health, port: 8000 }
            initialDelaySeconds: 30        # model load takes ~30s
          livenessProbe:                   # "if it's wedged, restart it"
            httpGet: { path: /health, port: 8000 }
            periodSeconds: 20
---
# KServe: a canary rollout as one line of config
apiVersion: serving.kserve.io/v1beta1
kind: InferenceService
metadata: { name: fraud }
spec:
  predictor:
    canaryTrafficPercent: 10               # 10% to the new model, 90% to the old ⭐
    model:
      storageUri: "s3://models/fraud/v3"
```

---

## 6. Key Takeaways

- **Offline metrics predict online performance imperfectly** (different data, unmeasured slices, feedback
  loops, latency). So **deploy gradually and measure in production** — every strategy buys information
  before risk.
- **The strategies:** *big bang* (avoid) · **blue-green** (instant rollback, 2× infra) · **canary**
  (1–5% first — the default workhorse; limits blast radius) · **shadow** (traffic to both, only v1 used —
  **zero user risk**, validates engineering at real scale) · **A/B** (the only way to know if it's
  *actually better for the business*).
- **Canary asks "is it broken?"; A/B asks "is it better?"** Different questions — often do both.
- **Infrastructure:** VM → **serverless containers (Cloud Run — underrated, watch cold starts)** →
  **Kubernetes** → managed endpoints. **Don't start with K8s.**
- **K8s in one line:** declare the desired state; it reconciles reality. Know **Deployment, Service, HPA,
  and readiness/liveness probes** (readiness matters hugely for slow-loading models). **KServe/Seldon**
  give canaries + scale-to-zero as config.
- **Scaling realities:** each replica loads its own model copy; autoscale on **latency**, not CPU; GPUs are
  costly and often unnecessary — **measure first**.

---

## 7. Check Your Understanding

1. Give three reasons a model with better offline metrics can perform worse in production.
2. Explain canary deployment and where the name comes from. What does it protect you from?
3. Explain shadow deployment. What question does it answer that canary can't, and what can it *not* tell
   you?
4. What's the difference between blue-green and canary? When would you pick each?
5. Canary vs A/B testing — what different question does each answer?
6. Pick a strategy for each and justify: (a) a new fraud model where errors cost money, (b) a small copy
   tweak to a recommender, (c) a complete architecture rewrite of a medical triage model.
7. Explain Kubernetes in one sentence (desired state).
8. Why is the **readiness** probe especially important for an ML service? (Think about model load time.)
9. Why does model size affect your scaling costs so directly?
10. Why is "we used Kubernetes for our one model API" often a mistake? What would you use instead?

**Try it hands-on:**
- Deploy your Docker image from topic 04 to a serverless container platform (Cloud Run or similar). Note
  the cold-start latency on the first request after idling — then set min-instances to 1 and compare.
- Implement a poor-man's shadow deployment: in your API, call **both** the old and new model, return only
  the old one's answer, and **log both**. Compare their predictions over a day. Zero risk, real data.
- Write a K8s Deployment with readiness/liveness probes and deliberately set `initialDelaySeconds: 0` on a
  slow-loading model. Watch traffic hit a pod that isn't ready. Now you understand the probe.

---

### What's next
→ **08 · Monitoring & Observability** — the step that closes the MLOps loop: catching the silent decay
that happens *after* a successful deployment.

# 09 · Observability & Operations

> **Read top to bottom.** Topic 08 designed for failure. This one is about *seeing* it. The distinction in
> §1 is the whole note: **monitoring tells you *that* something is wrong; observability tells you *why*.**
> One is a dashboard. The other is a property of your system.

---

## 1. Monitoring vs Observability

**Monitoring** — watching **known** metrics for **anticipated** problems. *"Alert me if CPU > 90%."* You
decided in advance what could go wrong. It answers **"is something broken?"**

**Observability** — having recorded enough detail to investigate problems **you never anticipated**, without
shipping new code to find out. It answers **"why is it broken?"**

⭐ **The test that makes it concrete:** *"Why is checkout slow — but only for logged-in Android users in
Mumbai on the new pricing flow?"* Nobody built a dashboard for that. **If you can answer it from data you
already have, you're observable. If you have to add logging and redeploy, you're not.**

The difference is **high-cardinality data**: monitoring aggregates (`p99 = 300ms`), observability preserves
the dimensions (user, region, device, version, endpoint) so you can *slice* after the fact.

---

## 2. The three pillars

**Metrics** — numbers over time. Cheap, aggregatable, great for dashboards and alerts. **Bad at
"why"** — a p99 spike tells you *something* is slow, never *what*.

**Logs** — discrete events with detail. Great for "what happened to *this* request." ⚠️ Expensive at
volume, and useless if unstructured. ⭐ **Log structured JSON, not prose.** `logger.info("user %s failed", id)`
can't be queried; `{"event":"login_failed","user_id":42,"reason":"expired"}` can.

**Traces** — ⭐ **the one that actually answers "why."** A request gets a **trace ID** that propagates
through every service; each hop records a **span** with timing. You get a waterfall showing exactly where
the 800ms went.
```
   trace abc123  ──────────────────────────────────────────  820ms
     ├─ api-gateway            ▉                              20ms
     ├─ auth-service           ▉▉                             40ms
     ├─ product-service        ▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉       700ms  ← there it is
     │    └─ postgres          ▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉▉         680ms  ← no, THERE it is
     └─ render                 ▉▉▉                            60ms
```
**In a microservices architecture, tracing isn't optional** — without it, "the request was slow" is
unanswerable. **OpenTelemetry** is the vendor-neutral standard; use it.

> ⭐ **The unifying trick: correlate all three with the trace/request ID.** Log it, tag your metrics with it,
> span it. Then a spike on a dashboard leads to a trace leads to the exact log line. **Without a shared ID,
> you have three disconnected haystacks.**

---

## 3. What to actually measure

⭐ **The Four Golden Signals** (Google SRE) — if you monitor nothing else:
1. **Latency** — how long requests take. ⚠️ **Separate successful from failed** — fast errors will otherwise
   flatter your p99.
2. **Traffic** — demand (requests/sec).
3. **Errors** — rate of failures (including the "success" responses that are actually wrong).
4. **Saturation** — how full the system is (the constrained resource: CPU, memory, disk, connections). **The
   leading indicator** — saturation rises before latency does.

**The USE method** (for a resource): **U**tilization, **S**aturation, **E**rrors. Good for "the box is
slow."
**The RED method** (for a service): **R**ate, **E**rrors, **D**uration.

⭐ **And the statistical point that matters most: averages lie.** An average latency of 200ms is consistent
with everyone getting 200ms *or* with 90% getting 50ms and 10% getting 1.5s. **Always percentiles: p50, p95,
p99.** And note that **at 100K QPS, your p99 is 1,000 users per second having a bad time.**

⚠️ **The subtler trap: p99 of a *page* is not the p99 of its services.** If a page makes 10 backend calls,
it's slow if *any* of them is slow — so the page's p99 tracks each service's ~p90. **Fan-out amplifies tail
latency**, which is why "our services are all p99 = 100ms" can still mean a slow site.

---

## 4. Alerting (the part that burns people out)

⭐ **Alert on symptoms, not causes.**
- ❌ "CPU is 90%" — so what? Maybe that's fine.
- ✅ "Checkout error rate > 1% for 5 minutes" — **a user is being harmed.**

⭐ **The rule: every page must be urgent, actionable, and real.** If someone gets woken up and the answer is
"yeah, that happens, ignore it" — **delete that alert.** It is actively harmful.

⚠️ **Alert fatigue is the actual failure mode.** Too many alerts → people stop reading them → the real one
is missed. **A noisy alert is worse than no alert**, because it trains humans to ignore your monitoring.
(This is the same argument as the drift-alerting point in the MLOps track — statistical significance without
practical significance produces noise, and noise destroys trust.)

**SLI / SLO / SLA:**
- **SLI** — the measurement ("99.3% of requests succeeded").
- **SLO** — your internal target ("99.9%").
- **SLA** — the contractual promise, with money attached ("99.5% or we refund").
- ⭐ **Error budget** — the elegant part: a 99.9% SLO means **0.1% of requests are *allowed* to fail** —
  ~43 minutes/month. That budget is a *resource you're meant to spend* on shipping. Budget intact → ship
  faster. Budget exhausted → **stop feature work and fix reliability.** It turns "how much reliability?"
  from a shouting match into arithmetic, and it's a genuinely good idea to be able to explain.

---

## 5. Operations

- **Deployment:** blue-green, canary, rolling (MLOps topic 07 covers these — same mechanics). **Deploy
  small and often**; big-bang releases are where outages come from.
- **Feature flags** ⭐ — decouple *deploy* from *release*. Ship the code dark, turn it on for 1%, turn it off
  instantly if it's bad. **A kill switch beats a rollback** — it's seconds, not a redeploy.
- **Runbooks** — for each alert: what it means, how to diagnose, what to do. **The alert should link to
  it.** 3am-you is not clever.
- ⭐ **Blameless postmortems** — the culture point. Ask *"what about the system let a good engineer make this
  mistake?"* not *"who broke it?"* Blame produces hiding; hiding produces repeat outages. **The output is
  action items, not a culprit.**
- **Toil** — manual repetitive work. SRE's core idea: **cap it and automate it**, or it grows until the team
  does nothing else.

---

## 6. Code

```python
# Structured logs + trace correlation. The ID is the thread that ties everything together.
import structlog
from opentelemetry import trace

log = structlog.get_logger()
tracer = trace.get_tracer(__name__)

async def checkout(user_id: str, cart_id: str):
    with tracer.start_as_current_span("checkout") as span:
        span.set_attribute("user.id", user_id)        # ⭐ high-cardinality dimensions =
        span.set_attribute("cart.id", cart_id)        #    the thing that makes you observable
        trace_id = format(span.get_span_context().trace_id, "032x")

        logger = log.bind(trace_id=trace_id, user_id=user_id)   # ⭐ same ID in the logs
        logger.info("checkout_started", item_count=len(cart))

        try:
            with tracer.start_as_current_span("charge_payment"):
                await payments.charge(cart)            # a child span → its own bar in the waterfall
        except PaymentError as e:
            logger.warning("checkout_failed", reason=str(e))   # structured → queryable
            span.record_exception(e)
            raise

        logger.info("checkout_completed")

# Now: dashboard spike → find the trace → read the logs for that exact request. One ID, three pillars.
```

---

## 7. Key Takeaways

- ⭐ **Monitoring = "is something wrong?" (known problems). Observability = "why?" (unknown ones).** The test:
  *can you answer a question nobody built a dashboard for, without redeploying?* The enabler is
  **high-cardinality** data.
- **Three pillars: metrics** (cheap, aggregate, bad at *why*) · **logs** (⭐ **structured JSON**, not prose) ·
  ⭐ **traces** (the one that answers *why* — mandatory in microservices; use **OpenTelemetry**).
  ⭐ **Correlate all three with one trace ID** or you have three disconnected haystacks.
- ⭐ **Four Golden Signals: latency, traffic, errors, saturation** (saturation leads). ⭐ **Averages lie —
  always p50/p95/p99**, and remember p99 at 100K QPS = 1,000 unhappy users/sec. ⚠️ **Fan-out amplifies tail
  latency**: a 10-call page's p99 tracks each service's p90.
- ⭐ **Alert on symptoms, not causes.** Every page must be **urgent, actionable, real** — ⚠️ **a noisy alert
  is worse than none** because it trains people to ignore you.
- ⭐ **Error budgets** turn reliability into arithmetic: 99.9% = ~43 min/month you're *allowed* to spend.
  Intact → ship. Exhausted → stop and fix.
- **Ops:** deploy small and often · ⭐ **feature flags** (a kill switch beats a rollback) · runbooks linked
  from alerts · ⭐ **blameless postmortems** (ask what let a good engineer err) · cap **toil**.

---

## 8. Check Your Understanding

1. **Monitoring vs observability** — state the difference, then the test question that distinguishes them.
2. What property of your data makes observability possible, and what does aggregation destroy?
3. Name the three pillars and what each is bad at. Which one answers "why", and why is it non-negotiable in
   microservices?
4. What single thing ties the three pillars together? What happens without it?
5. Recite the Four Golden Signals. Which is the leading indicator, and why?
6. Why do averages lie? Make p99 concrete at 100K QPS.
7. ⚠️ Why can every service have a p99 of 100ms while the page is still slow?
8. Why alert on symptoms rather than causes? Give a bad alert and its good equivalent.
9. **Why is a noisy alert worse than no alert?**
10. Explain error budgets. Why do they make the reliability argument tractable?
11. Why does a feature flag beat a rollback?
12. What question does a blameless postmortem ask instead of "who broke it", and why does blame make outages
    *more* likely?

**Try it hands-on:**
- Take any service and add **structured logging with a request ID** propagated through every function. Then
  try to answer "what happened to request X?" — the difference from grepping prose logs is night and day.
- **Compute the p50/p95/p99 of an endpoint you own and compare to the average.** The gap will surprise you.
  That gap is the users you weren't thinking about.
- Look at your last project's alerts (or imagine them): how many would you actually want to be woken by?
  Delete the rest.

---

### What's next
→ **10 · Case Studies** — the whole track applied end to end, plus the design you've already built and
should be able to draw from memory.

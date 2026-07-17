# 01 · The ML System Design Interview

> **Start here, read top to bottom.** This track is different from the others: it's less about *learning a
> technique* and more about **thinking like a senior engineer under time pressure.** This note gives you
> the **framework** — the 45-minute structure that turns a terrifyingly open question ("design YouTube
> recommendations") into a conversation you can actually run.
>
> Useful even if you never interview: this is just *how to design an ML system*, compressed.

---

## 1. What's actually being tested

The prompt is deliberately enormous:
> *"Design a system to recommend videos to users."*

You could spend a year on that. You have 45 minutes. **So the question isn't "do you know the answer?" —
there isn't one.** What's being tested is:

- **Can you scope an ambiguous problem?** (Do you ask questions, or do you start talking about
  transformers?)
- **Do you know what a real system contains?** (Data, features, training, serving, evaluation, monitoring —
  not just "a model.")
- **Can you justify trade-offs?** ("I'd use X because Y, though it costs Z.")
- **Do you connect ML to the business?** (Does your metric relate to anything anyone cares about?)
- **Do you know what breaks?** (Feedback loops, skew, cold start, drift.)
- **Can you communicate?** (Can a colleague follow your design?)

> **The most important reframe: it's a conversation, not an exam.** The interviewer is simulating a design
> review with a colleague. Silence, a monologue, or "the answer" are all failure modes. **Think out loud
> and check in.**

**And the single most common failure:** candidates jump straight to the model. *"I'd use a two-tower neural
network with..."* — before asking who the users are, what success means, or how much traffic there is. **That
reads as junior**, because senior engineers know the model is the small box (MLOps topic 01!).

---

## 2. The framework (memorize this shape)

Here's a 45-minute structure that works. **Say it out loud at the start** — "let me structure this: I'll
clarify requirements, frame it as an ML problem, then walk through data, features, model, evaluation, and
serving, and end on failure modes." This alone signals seniority, and it buys you a map you can navigate.

```
   1. CLARIFY (5-8 min)      ← do NOT skip. The most important step.
        ↓
   2. FRAME as ML (3-5 min)  ← business goal → ML objective → metric
        ↓
   3. HIGH-LEVEL DESIGN (5 min) ← draw the boxes end-to-end
        ↓
   4. DEEP DIVE (20 min)     ← data · features · model · eval · serving
        ↓
   5. FAILURES & SCALE (5-8 min) ← what breaks, what you'd monitor, what's next
```

### Step 1 — Clarify (the step that separates candidates)
**Never start designing.** Spend 5–8 minutes asking questions. Real ones:

- **Scale:** How many users? Items? Requests/sec? (100 vs 100M changes *everything*.)
- **Latency:** Is this real-time (<100ms) or can it be precomputed nightly? (MLOps topic 04: **prefer
  batch** — and the answer here decides your whole architecture.)
- **The objective:** What are we *actually* optimizing? Watch time? Clicks? Revenue? Long-term retention?
  (These conflict! See §3.)
- **Data:** What do we have? Logged interactions? Labels? How much history?
- **Users & items:** Cold start? How often does the catalogue change?
- **Constraints:** Team size, budget, existing infra, privacy/regulatory limits?

Then **state your assumptions explicitly**: *"I'll assume 10M daily users, 1M items, ~200ms budget, and
that we log impressions and clicks. Sound right?"* Now you have a spec, and the interviewer has told you
what they care about.

> **Why this matters more than anything else:** requirements determine the design. A 200ms budget kills your
> heavyweight model. 1M items forces two-stage retrieval. No labels forces you to think about implicit
> feedback. **Every good decision downstream depends on this step.** Rushing it means designing the wrong
> system beautifully.

### Step 2 — Frame it as an ML problem
Translate business → ML (topic 02 goes deep):
- **Business goal:** "users watch more videos they enjoy."
- **ML objective:** "predict P(user watches video ≥ 50%)."
- **Type:** binary classification → ranked by predicted probability.
- **Also ask:** does this even need ML? (Google's Rule #1: *don't be afraid to launch without ML.* If
  popularity-sorting gets you 80%, say so — it's a *strong* signal, and it's your baseline.)

### Step 3 — High-level design
**Draw the boxes.** Get the whole pipeline on the board before diving anywhere:

```
   user request
        │
        ▼
   [ CANDIDATE GENERATION ]  1M items → ~500        (fast, cheap, high recall)
        │
        ▼
   [ RANKING ]               500 → ordered list      (slow, expensive, high precision)
        │
        ▼
   [ RE-RANK / business logic ]  diversity, freshness, filters
        │
        ▼
   response  ──► logging ──► training data ──► [ TRAINING PIPELINE ] ──► model registry
                                                                              │
                                                                    (back to serving)
```
**That two-stage shape is the single most reusable pattern in this whole track** (topic 08). Draw it and
you've shown you know how real systems are built. Then say: *"Let me go deep on ranking — that's where the
interesting choices are. Where would you like me to focus?"* — and let them steer.

### Step 4 — Deep dive
This is topics 03–07 of this track: **data & labels → features → model → evaluation → serving.** Don't try
to cover everything equally; go deep where invited, and **flag the trade-off at every choice.**

### Step 5 — Failures, scale & next steps
Reserve time for this — it's what senior sounds like:
- **Cold start** (new user, new item)
- **Feedback loops** (you recommend it → it gets clicks → it looks popular → you recommend it more).
  **Naming this unprompted is a strong signal.**
- **Training/serving skew** (MLOps topic 03)
- **Drift** and what you'd monitor (MLOps topic 08)
- **Bias, fairness, filter bubbles**
- **What I'd build first vs later** — showing you can ship an MVP, not just draw an ideal.

---

## 3. The idea that runs through everything: proxy metrics

You cannot optimize "user happiness." So you optimize a **proxy** — clicks, watch time, ratings.

**And every proxy is gameable** (**Goodhart's law** — the exact same idea as AI Safety topic 01 and ML
topic 01, arriving in a third context):
- Optimize **clicks** → **clickbait.** The model learned that shocking thumbnails get clicks. It's right.
- Optimize **watch time** → rage-bait and autoplay-traps. Also right.
- Optimize **short-term engagement** → long-term user burnout. Right again, and now your DAU is falling.

**Saying this out loud in an interview is a top-percentile move**, because it shows you understand the
actual hard part. And then propose the real fixes:
- **Multi-objective:** combine several predictions (click × watch-time × satisfaction × diversity) with
  tuned weights. This is what real systems do.
- **Guardrail metrics:** optimize engagement, but **hard-fail the launch** if user-reported satisfaction or
  retention drops.
- **Long-term holdouts:** a slice of users kept out of aggressive optimization to measure long-run effects.

---

## 4. The rubric (what "senior" sounds like)

| Junior signal | Senior signal |
|---|---|
| jumps to the model | clarifies requirements first |
| "I'd use a transformer" | "I'd start with logistic regression as a baseline, then justify complexity" |
| ignores scale | reasons from the numbers ("1M items ⇒ can't score them all ⇒ two-stage") |
| one metric | offline + online metrics, plus guardrails |
| "accuracy" | picks a metric that reflects the actual business cost |
| silent | thinks out loud, checks in, invites steering |
| perfect design | **MVP first**, then the roadmap |
| no failure discussion | names feedback loops, skew, cold start unprompted |

**The two rules that carry the most weight:**
1. **Always propose a simple baseline first.** *"Popularity + recency gets us a launch and a baseline; here's
   what a model buys on top."* This is Google's Rule #4 and it reads as *experienced*, not unambitious.
2. **Say the trade-off out loud, every time.** *"Two-tower gives cheap ANN retrieval, but it can't model
   user-item interactions — that's what the ranker is for."* **Every choice you justify with a trade-off is
   a point.**

---

## 5. Common questions you'll get

The classics — they're all the same shape underneath (§3's two-stage pattern + topic 08):
- Design **YouTube / TikTok video recommendations**
- Design **Twitter/X feed ranking**
- Design **Google/Amazon search ranking**
- Design an **ads click-through-rate (CTR) prediction system**
- Design **fraud detection** (⚠️ note how different: extreme imbalance, adversarial, recall-heavy, real-time)
- Design **Airbnb/Uber ETA or pricing** (regression, not ranking)
- Design **harmful content detection** (imbalance + precision/recall trade-off + human review loop)
- Design **Spotify's Discover Weekly** (batch! — a great chance to say "this doesn't need real-time")

**Practice tip:** do 3–4 of these end-to-end, out loud, on a whiteboard, with a timer. **You cannot learn
this by reading.** The bottleneck is *fluency under time pressure*, and the only fix is reps.

---

## 6. Key Takeaways

- The question is deliberately huge and **has no single right answer** — you're being tested on **scoping,
  system knowledge, trade-offs, business sense, failure awareness, and communication.**
- **It's a conversation, not an exam.** Think out loud, check in, let them steer.
- **The #1 failure is jumping to the model.** The model is the small box.
- **The framework: CLARIFY (5-8m) → FRAME (3-5m) → HIGH-LEVEL DESIGN (5m) → DEEP DIVE (20m) → FAILURES &
  SCALE (5-8m).** Announce it at the start.
- **Clarifying is the highest-leverage step** — scale, latency, objective, data, constraints. **Requirements
  determine the design**; every downstream choice depends on them. State your assumptions explicitly.
- **Draw the two-stage shape** (candidate generation → ranking → re-rank, with a logging→training loop). It's
  the most reusable pattern in the track.
- **Proxy metrics are the deep idea:** clicks → clickbait, watch time → rage-bait. **Goodhart again.** Fix
  with **multi-objective**, **guardrail metrics**, and **long-term holdouts** — and *say it out loud*.
- **Two rules that carry the most weight: propose a simple baseline first, and state the trade-off at every
  choice.**
- **You cannot learn this by reading. Do reps, out loud, on a timer.**

---

## 7. Check Your Understanding

1. Why doesn't the ML system design question have a "right answer"? What's actually being assessed?
2. What's the single most common failure, and why does it read as junior?
3. List the five steps of the framework with their rough timings. Why announce the structure up front?
4. Name six things you'd clarify before designing anything. Why is this step the highest-leverage one?
5. Draw the two-stage architecture from memory, including the training loop.
6. Translate this into an ML problem: "help users find restaurants they'll like."
7. Explain the proxy metric problem with two concrete examples. Which law is it, and where else in ATLAS
   have you met it?
8. Give three real fixes for proxy gaming.
9. Why is "I'd start with logistic regression" a *strong* answer, not a weak one?
10. Rewrite these as senior signals: "I'd use a transformer." / "I'd measure accuracy." / "The design is
    done."

**Try it now:**
- Set a 45-minute timer. Design **Spotify's Discover Weekly** out loud, following the framework. Force
  yourself to spend the first 8 minutes *only* asking questions. Notice how much the design changes once you
  establish it can be **batch/offline** — that one clarification eliminates most of the hard parts.

---

### What's next
→ **02 · Problem Framing & Requirements** — going deep on the step that decides everything: turning a vague
business wish into a precise ML problem with a metric that actually matters.

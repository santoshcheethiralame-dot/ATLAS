# 02 · Problem Framing & Requirements

> **Read top to bottom.** Topic 01 said clarifying is the highest-leverage step. This note is that step,
> done properly. It's the least technical topic in the track and the one that decides whether everything
> downstream is worth building. **A perfectly-executed solution to the wrong problem scores zero** — in an
> interview and in a job.

---

## 1. The translation problem

Someone hands you a wish:
> *"We want users to be more engaged."*

That's not a problem you can solve. It's a **direction**. Your job is to translate it down a ladder until
it becomes something a model can actually be trained on:

```
   BUSINESS GOAL      "increase engagement"                   ← vague, unmeasurable
        ↓
   BUSINESS METRIC    "increase weekly watch time per user"   ← measurable, but not trainable
        ↓
   ML OBJECTIVE       "predict P(user watches video ≥ 50%)"   ← trainable!
        ↓
   ML METRIC          "AUC / NDCG@10 on held-out sessions"    ← optimizable offline
```

**Every rung down loses some fidelity.** Watch time isn't engagement. P(watch ≥ 50%) isn't watch time. AUC
isn't P(watch). **The gaps between these rungs are where systems go wrong** — and being explicit about them
is exactly what topic 01's "proxy metric" discussion was about.

**The discipline: name every rung out loud, and name what each one loses.**

---

## 2. Question zero: does this need ML?

Google's **Rule #1** is blunt: *don't be afraid to launch a product without machine learning.*

**ML is the right tool when:** the rules are unlearnable by hand, patterns exist in data you have, the
problem shifts over time, and you need personalization at scale (ML topic 01).

**ML is the wrong tool when:**
- **Simple rules get you most of the way.** Sorting by popularity + recency is a *shockingly* strong
  recommender baseline. If ML buys 3% over that and costs a team and a year, it's not obviously worth it.
- **You have no data** (especially no labels) — you'd be building the data flywheel first, and you should
  say so.
- **You need explanations** by law (credit, hiring) — this constrains you to interpretable models.
- **Mistakes are unacceptable** and the problem is deterministic. (Don't ML your billing system.)

> **Saying "we might not need ML here" in an interview is a strong signal, not a cop-out.** It shows you
> optimize for *outcomes*, not for using the fun tool. Follow it with: *"but here's where ML earns its
> keep..."*

---

## 3. What to actually clarify (the checklist)

Run this list. It's the difference between designing a system and designing *the* system.

### 3.1 The objective (ask first — it's the most important)
- **What are we optimizing, exactly?** Clicks? Watch time? Purchases? Retention? Revenue?
- **Whose interest?** The user's, the creator's, or the platform's? (These genuinely conflict — a
  marketplace has *multiple* customers.)
- **What's the time horizon?** Short-term engagement often trades against long-term retention.
- **What do we NOT want?** (Guardrails: don't tank satisfaction; don't promote harmful content.)

### 3.2 Scale (drives every architecture choice)
- **Users:** 10K, 10M, or 1B?
- **Items:** 1K, 1M, or 1B? ⚠️ **If items > ~10K, you cannot score them all per request → two-stage
  retrieval is forced** (topic 08).
- **QPS:** 10/sec or 100K/sec?
- **Data volume:** how much history, how fast is it growing?

### 3.3 Latency & freshness (drives batch vs real-time)
- **Response budget?** <100ms (an autocomplete) vs 500ms (a feed) vs "by tomorrow morning" (a weekly email).
- **How fresh must predictions be?** Must a click 5 seconds ago change the next recommendation?
- ⚠️ **This is THE architecture fork.** If predictions can be precomputed nightly, your "ML system" is a
  batch job and a database lookup (MLOps topic 04: **prefer batch**). If it must react to the current
  session, you need real-time features, an online store, and a serving stack. **Same problem, two
  completely different systems** — and candidates who don't ask this build the expensive one for no reason.

### 3.4 Data & labels
- **What's logged today?** Impressions? Clicks? Dwell time? Purchases?
- **Do labels exist, and how do we get them?** (Topic 03.)
- **How delayed are they?** (A "did they churn?" label takes 30 days.)
- **How imbalanced?** (Fraud: 0.1% positive. That changes everything about metrics and training.)

### 3.5 Users & items
- **Cold start:** new users with no history? New items with no interactions? How much of your traffic is
  cold? (This is often *most* of the interesting complexity.)
- **Catalogue churn:** is it news (items die in hours) or movies (items live for years)? **News forces
  freshness into the architecture.**

### 3.6 Constraints
- Privacy/regulatory (GDPR, can you even store this?), fairness requirements, explainability requirements,
  budget, team size, existing infrastructure.

**Then state your assumptions:**
> *"So: 10M DAU, 1M item catalogue, ~200ms budget, we log impressions and clicks, items refresh daily,
> optimizing for long-term retention with watch time as the proxy. I'll design for that — anything off?"*

**You've just converted an ambiguous prompt into a spec.** Everything after is now defensible.

---

## 4. Choosing the ML objective

### 4.1 Pick the framing
The same business goal admits several framings, and the choice matters:
- **Binary classification** — P(click), P(purchase). Simple, well-understood, great baselines. **Usually
  where to start.**
- **Regression** — predict watch-time minutes, predict ETA, predict price.
- **Learning to rank** — optimize the *ordering* directly (topic 08). More principled for ranking; more
  complex.
- **Multi-task** — predict click *and* watch-time *and* like, simultaneously. **What real systems converge
  on** (§5).

> **Interview move:** *"I'd frame this as binary classification on P(click) to start — it's simple and gives
> a strong baseline. Once that ships, I'd move to multi-task, because clicks alone drive clickbait."*
> That's framing + baseline + trade-off + the proxy problem in two sentences.

### 4.2 The label is a design decision, not a given
This is subtle and worth internalizing. "Positive example" isn't handed to you — **you define it**, and the
definition changes the system:
- **Click** = plentiful, immediate, and **gameable** (clickbait).
- **Watch ≥ 50%** = better signal of satisfaction, still cheap, slightly delayed.
- **Explicit like** = high quality, extremely sparse (most people never click like).
- **Purchase** = the real thing, very sparse, very delayed.

**The trade-off is always: signal quality vs signal volume.** Cheap labels are abundant and noisy; good
labels are rare and slow. Naming that tension is a senior move.

---

## 5. Multi-objective: what real systems do

Single objectives break (topic 01, §3). So production systems predict **several things** and combine them:

```
   score = w₁·P(click) + w₂·P(watch_50%) + w₃·P(like) − w₄·P(report) + w₅·freshness + w₆·diversity
```

- The weights are **tuned via online A/B tests** (topic 06), not learned offline — because they encode
  *business values*, not statistical facts.
- **The negative term matters** — explicitly penalizing bad outcomes (reports, unfollows, complaints) is
  what stops engagement-maximization from eating the product.
- This is genuinely how YouTube/Meta-scale rankers work. Saying it shows you know the real shape.

**Guardrail metrics:** *optimize* engagement, but **block the launch** if satisfaction, retention, or
creator diversity regress. This is how you use Goodhart-prone metrics safely: **optimize one, guard the
rest.**

---

## 6. Worked example: "recommend restaurants"

Watch the ladder in action:

- **Business goal:** more bookings, and users who come back.
- **Business metric:** bookings/user/month + 3-month retention.
- **Clarify:** ~1M users, ~50K restaurants *per city* (so retrieval is city-scoped — the catalogue is
  effectively small!) · 300ms budget · we log searches, views, bookings · heavy cold start (new users,
  new restaurants) · location and time-of-day matter enormously.
- **Does it need ML?** A baseline of "highly-rated + nearby + open now" is genuinely strong. **Ship that
  first.** ML earns its place on personalization.
- **ML objective:** P(user books restaurant | context) — binary classification, rank by score.
- **Label:** booking = positive (real signal, sparse, delayed); view = weak positive (abundant, noisy).
  Use both, weighted.
- **Metric:** offline NDCG@10; online booking rate + retention as guardrail.
- **The wrinkle worth naming:** 50K items per city means you may not even need two-stage — **a well-scoped
  problem can be smaller than it looks.** Saying that shows you reason from *your* numbers rather than
  reciting a pattern.

---

## 7. Key Takeaways

- **Translate down the ladder:** business goal → business metric → ML objective → ML metric. **Every rung
  loses fidelity — name what each one loses.**
- **Ask "does this need ML?" first.** Rule #1. Popularity+recency is a shockingly strong baseline. Saying
  "maybe not, but here's where it earns its keep" is a **strong** signal.
- **Clarify: objective (and whose, over what horizon) · scale (>10K items ⇒ two-stage is forced) ·
  latency & freshness (⚠️ THE architecture fork: batch vs real-time) · data & labels (existence, delay,
  imbalance) · cold start & catalogue churn · constraints.** Then **state your assumptions** — you've turned
  a prompt into a spec.
- **The label is a design decision**, not a given. **Signal quality vs signal volume** (click = cheap+
  gameable; purchase = true+sparse+delayed).
- **Start with binary classification and a baseline**, then justify complexity.
- **Real systems are multi-objective:** a weighted blend of several predictions, **with negative terms**,
  weights tuned by **online A/B tests** (they encode values, not facts), plus **guardrail metrics** that can
  block a launch. **Optimize one metric, guard the rest.**

---

## 8. Check Your Understanding

1. Draw the framing ladder for "we want users to be more engaged." What does each rung lose?
2. Give three situations where ML is the *wrong* tool. Why is saying so a strong interview signal?
3. Why is the items-count question architecture-defining? What's the rough threshold and what does crossing
   it force?
4. Why is latency/freshness "THE architecture fork"? Describe the two systems it produces.
5. "The label is a design decision." Explain with click vs watch-50% vs purchase, and name the core
   trade-off.
6. Write the multi-objective scoring formula. Why is the **negative** term important, and why are the
   weights tuned online rather than learned offline?
7. What's a guardrail metric? How does it let you safely optimize a Goodhart-prone metric?
8. For "detect fraudulent transactions," list six things you'd clarify — and say which answer would most
   change your design.
9. In the restaurant example, why might you *not* need two-stage retrieval? What's the lesson?

**Try it hands-on:**
- Take any product you use daily. Write its framing ladder — all four rungs — and name the fidelity lost at
  each. Then write down the proxy-gaming failure that its actual metric would produce. (You'll usually be
  able to *see* that failure in the real product. That's the exercise landing.)
- Pick a classic prompt ("design Twitter feed ranking") and write **only** the clarifying questions and
  assumptions. Don't design anything. Then notice how much of the design is already implied.

---

### What's next
→ **03 · Data & Labelling Strategy** — where the training data actually comes from, why the best systems get
labels for free, and the feedback loops that poison them.

# 03 · Data & Labelling Strategy

> **Read top to bottom.** Topic 02 decided *what* to predict. This note answers the question that
> immediately follows and that most candidates fumble: **where does the training data actually come from?**
> The best systems get labels for free — and the mechanism that gives them away is the same mechanism that
> poisons them.

---

## 1. The question nobody asks until it's too late

You've framed it: predict `P(user books restaurant)`. Lovely. Now — **who tells you the right answer?**

In a Kaggle dataset, labels arrive in a column. In a real system, **you have to design their production.**
That design decision shapes your data, your metrics, your feedback loops, and your failure modes.

Three sources, in descending order of how much you'd like them:

| Source | Cost | Volume | Quality | Reality |
|---|---|---|---|---|
| **Natural labels** (user behaviour) | free | enormous | biased | **what real systems run on** |
| **Human labelling** | expensive | small | high | for evaluation, and where behaviour gives nothing |
| **Weak/programmatic** | cheap | large | noisy | the bridge when you have neither |

---

## 2. Natural labels — the free lunch (with a catch)

### 2.1 The idea
A **natural label** falls out of the product working. Nobody annotates anything:
- User clicked the result → **positive**.
- User watched 90% → **positive**.
- User booked → **positive**.
- Transaction was charged back → **fraud, confirmed**.
- Delivery arrived at 14:32 → **the ETA label, exact**.

This is the flywheel every good ML product runs on: **use the product → generate labels → improve the model
→ better product → more use.** When someone asks "how do you get labels at scale?", the senior answer is
**"the product generates them"** — and if it doesn't, *designing the product so it does* is part of your
job.

> **Interview move:** *"I'd instrument the product so labels are a byproduct of usage — logging impressions,
> not just clicks, so I have negatives too."* That last clause is the tell (§2.3).

### 2.2 Label delay is a design constraint
Natural labels arrive **late**, and *how* late shapes your architecture:
- **Click:** seconds. You can retrain hourly.
- **Purchase:** minutes to days.
- **Chargeback/fraud:** 30–90 days. ⚠️ **Your fraud model is training on labels from three months ago while
  fraudsters adapt weekly.**
- **Churn:** by definition, 30+ days.

**Consequences to say out loud:** short delay → frequent retraining (MLOps topic 05's Continuous Training).
Long delay → you cannot measure live accuracy (MLOps topic 08's missing-labels problem), so you need proxy
signals and drift monitoring instead.

### 2.3 ⚠️ Where are the negatives?
The trap. Positives are obvious (they clicked). **What's a negative?**
- **Shown and not clicked** → a real negative. **This is why you must log impressions**, not just clicks. If
  you only log clicks, you have a dataset of exclusively positive examples and no way to train. **Candidates
  forget this constantly.**
- **Never shown** → unknown! Not a negative — the user never had the chance.

**Which produces the killer bias:**

### 2.4 The feedback loop / presentation bias (name this unprompted)
Your model decides what to show. Users can only interact with **what was shown**. Those interactions become
your **next training set.** So:

```
   model shows X → users click X → data says "X is good" → model shows more X → ...
                                                                       │
   items never shown ──────► no data ──────► never learned ◄───────────┘
```

**The model's beliefs become self-fulfilling.** A good item the model never surfaced generates no evidence
that it's good, so it's never surfaced. This is:
- **Presentation/position bias** — top results get clicked because they're on top, not because they're best.
  Your data confounds "good" with "was ranked highly."
- **A closed loop** — you're training on your own past decisions. The system stops learning about the world
  and starts learning about itself.

**The fixes** (know these — they're what separates a good answer from a great one):
- **Exploration** — deliberately show some random/uncertain items (ε-greedy, bandits). **You're paying a
  small amount of engagement to buy information.** That's the trade to name.
- **Position debiasing** — model the position effect explicitly and subtract it out (e.g. inverse
  propensity weighting).
- **Log the context** — record the position, the full slate shown, and the model version, so you can correct
  for it later. **If you didn't log it, you can't debias it.**
- **Random holdout traffic** — a small slice served randomly, giving you unbiased data for evaluation.

> **This is the deepest idea in the note.** ML systems that choose what users see *create* their own
> training data. Almost every recommender pathology (filter bubbles, popularity rich-get-richer, stale
> catalogues) traces back to this loop.

---

## 3. Human labelling — expensive but necessary

When behaviour gives you nothing (is this content harmful? is this translation good?), humans label.

**The realities to mention:**
- **Cost and latency** — real money, real time.
- **Agreement** — measure inter-annotator agreement. **If humans don't agree with each other, your model
  can't beat that ceiling** — and your "model accuracy" is bounded by label noise.
- **Guidelines drift** — annotators interpret rules differently over time; your label distribution shifts
  even though the world didn't.
- **Where to spend it:** ⭐ **use human labels for your evaluation set**, even if you train on natural
  labels. A small, clean, trusted test set is worth more than a big noisy one (AI Safety topic 08 / GenAI
  topic 09 said the same thing).

**Active learning** — the multiplier: instead of labelling randomly, **label the examples the model is most
uncertain about** (or that would most change it). You get far more model improvement per rupee. Say this
whenever the interviewer says "labelling budget."

---

## 4. Weak supervision — the bridge

**When you have no labels and can't afford many:** write **labelling functions** — cheap, noisy heuristics —
and combine them.

```python
# Snorkel-style weak supervision: noisy rules → a probabilistic label
def lf_keyword(x):   return SPAM if "free money" in x.text.lower() else ABSTAIN
def lf_links(x):     return SPAM if x.num_links > 5 else ABSTAIN
def lf_sender(x):    return HAM  if x.sender in x.user.contacts else ABSTAIN
# A label model learns each function's accuracy & correlations → probabilistic labels
# → train a real model on those. Beats any single rule; costs a fraction of hand-labelling.
```

**The insight:** individually these rules are mediocre. **Combined — with their disagreements modelled —
they produce training labels good enough to train a model that outperforms all of them.** Great answer for
"you have 10M unlabelled emails and no budget."

**Other bridges worth naming:** transfer learning / a pretrained model (DL topic 03 — often the *actual*
best answer to "we have little data"), an LLM as a labeller (increasingly the pragmatic default — cheap,
fast, decent, and *you should still validate it against a human-labelled set*), and semi-supervised methods.

---

## 5. The other data realities

**Class imbalance** (fraud 0.1%, ads CTR ~1%): don't touch accuracy (ML topic 04!). Use PR-AUC/recall,
`class_weight`, or resampling — and note that **downsampling negatives is standard practice in ads/fraud**
because it makes training tractable. ⚠️ **But it miscalibrates your probabilities** — if you need real
probabilities (ads bidding does!), you must **recalibrate** afterward. That detail is a strong signal.

**Train/test splitting** — ⚠️ **split by time, not randomly**, for anything with temporal structure.
Random splitting leaks the future into training (ML topic 02) and produces beautiful offline numbers that
evaporate in production. **Also split by *user*** where appropriate, so the same user isn't in both sets.

**Data volume:** how much do you need? Honest answer: *"I'd plot a learning curve"* (ML topic 07) — it tells
you whether more data or a better model is the constraint. That's the empirical answer, and it's better than
a number.

**Privacy:** what may you legally store? Retention limits? Right to deletion (which means being able to
*remove* a user's data from training sets — a real engineering constraint, not a footnote)?

---

## 6. Key Takeaways

- **Where labels come from is a design decision**, not a given. Three sources: **natural** (free, huge,
  biased — what real systems run on), **human** (costly, small, high-quality — **spend it on your eval
  set**), **weak/programmatic** (cheap, noisy, the bridge).
- **Natural labels are the flywheel:** the product generates its own training data. **Designing the product
  so it does is part of the job.**
- **Label delay is an architecture constraint** — seconds (retrain hourly) vs 90 days (fraud: you're
  training on stale labels while adversaries adapt, and you can't measure live accuracy).
- ⚠️ **Log impressions, not just clicks** — otherwise you have no negatives at all.
- ⭐ **The feedback loop is the deepest idea:** the model chooses what's shown → users can only respond to
  what's shown → that becomes the next training set → **beliefs become self-fulfilling**, and unshown items
  are never learned. Plus **position bias** confounds "good" with "ranked high." **Fixes: exploration
  (paying engagement to buy information), position debiasing, logging the full context, and random holdout
  traffic.** Name this unprompted.
- **Human labels:** watch inter-annotator agreement (it caps your model), guideline drift, and use **active
  learning** to spend the budget where it moves the model most.
- **Weak supervision:** noisy labelling functions + a label model that weighs their disagreements → labels
  good enough to beat every individual rule.
- **Imbalance:** PR-AUC not accuracy; downsampling negatives is standard **but miscalibrates — recalibrate
  if you need true probabilities.** **Split by time (and user), never randomly.**

---

## 7. Check Your Understanding

1. Name the three label sources with their cost/volume/quality trade-offs. Which do real systems run on?
2. What's a natural label? Give four examples. Why is "the product generates them" the senior answer?
3. How does label delay change your architecture? Contrast clicks with fraud chargebacks.
4. Why must you log impressions? What do you have if you only log clicks?
5. Explain the feedback loop with the diagram. Why do the model's beliefs become self-fulfilling?
6. What is position bias, and what does it confound?
7. Name four fixes for the feedback loop. What exactly does exploration trade?
8. Why does inter-annotator agreement cap your model's achievable accuracy?
9. Where should you spend a small human-labelling budget, and why?
10. Explain weak supervision. Why do several mediocre rules beat each individual rule?
11. Why is downsampling negatives standard in ads — and what must you do afterward if you need real
    probabilities?
12. Why split by time rather than randomly? What earlier ATLAS concept is this?

**Try it hands-on:**
- Take a recommender you use. **Find evidence of the feedback loop**: is it showing you a narrowing slice of
  the catalogue? Try deliberately engaging with something unusual and watch the loop respond within days.
  You're observing your own training data being generated.
- For a product you know, write down: what's the natural label, what's the delay, where do negatives come
  from, and what's the presentation bias? That's a data strategy, and it takes ten minutes.

---

### What's next
→ **04 · Feature Engineering at Scale** — what you actually feed the model, and the two problems that only
appear in production: skew and point-in-time correctness.

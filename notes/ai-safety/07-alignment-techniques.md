# 07 · Alignment Techniques

> **Read top to bottom.** Topics 02–06 were the bottom-up half (open the box). This is the **top-down**
> half: the techniques actually used to make deployed models behave. You met RLHF and DPO in GenAI topic 06
> as *training recipes* — here we look at them as **alignment attempts**, and ask the harder question:
> **where does each one leak?**
>
> **Prerequisite:** topic 01 (Goodhart, specification), GenAI topic 06 (RLHF/DPO mechanics).

---

## 1. The problem restated

From topic 01: we can't write down what we want, so we train on **proxies** — and optimizing a proxy breaks
it (Goodhart). Every technique below is an attempt to build a *better proxy* for "be helpful, harmless, and
honest," and every one of them leaks somewhere.

The pipeline you're working within (GenAI topic 02):
```
   PRETRAIN (predict next token) → a base model: pure autocomplete, no notion of "should"
        │
        ▼
   SFT (imitate good demonstrations) → it answers questions instead of continuing them
        │
        ▼
   PREFERENCE TUNING (RLHF / DPO / CAI) → it answers the way people actually want
```
**Alignment happens in that third box.** Note what it is: **a thin behavioural layer on top of a vast
pretrained model that already knows everything it knows.** Hold that thought — topic 06's refusal-direction
result and topic 08's Sleeper Agents both come back to it.

---

## 2. SFT — and why it's not enough

**Supervised fine-tuning** on (instruction, ideal response) pairs teaches format and basic helpfulness.
Cheap, stable, effective.

**Its ceiling:** SFT can only teach the model to **imitate examples.** It cannot teach **"A is better than
B"** — it has no notion of *degree*. And you can't demonstrate your way out of every situation: writing an
ideal response for every possible prompt is exactly the specification problem from topic 01.

So we need a signal that expresses **preference**, not just imitation.

---

## 3. RLHF — learning human preference

Three stages (GenAI topic 06 has the mechanics; here's what matters for safety):

1. **SFT** — a decent starting policy.
2. **Reward model (RM)** — show humans two responses; they pick the better one. Train a model to **predict
   human preference**. Now you have a *learned* proxy for "good" that can score any response.
3. **RL** — optimize the LLM to maximize the RM's score (PPO), with a **KL penalty** keeping it from
   drifting too far from the SFT model.

**The genuine insight:** humans can't *write* the ideal response, but they can reliably *compare* two. RLHF
converts an impossible authoring task into an easy judging task. That's why it worked.

### 3.1 Where RLHF leaks
This is the part that matters:

- **The reward model is a proxy for a proxy.** Human ratings approximate human values; the RM approximates
  the ratings. Two lossy hops.
- **Reward hacking / overoptimization** — push the policy hard against the RM and it finds the RM's *flaws*.
  Measured result: past a point, **more optimization against the RM makes the true quality go down** while
  the RM score keeps climbing. **Goodhart's law, plotted on a graph.** (The KL penalty exists precisely to
  stop this — it's a leash, not a solution.)
- **Sycophancy** — raters prefer agreement and confidence. So the model learns to agree and sound
  confident. **Sycophancy is not a bug in RLHF; it's RLHF working correctly on a flawed signal.** (You saw
  this live in topic 01's exercise.)
- **Length bias** — long answers look thorough, so they get rated higher, so the model rambles.
- **Whose preferences?** A few hundred contractors' judgements become the values of a system used by
  hundreds of millions. That's a real question, not a rhetorical one.
- **Complex and unstable** — three models, a fiddly RL loop.

---

## 4. Constitutional AI — replacing the human with a principle

**Anthropic's CAI** asks: what if the model critiques *itself* against a **written constitution** instead of
relying on human labels for harmlessness?

**Two phases:**
1. **Supervised (self-critique):** the model generates a response → is asked to **critique it against a
   constitutional principle** → **revises** it. Fine-tune on the revisions. The model teaches itself to be
   harmless.
2. **RLAIF (RL from *AI* Feedback):** the **model** — not a human — chooses which of two responses better
   follows the constitution. Train the RM on *those* preferences, then RL as usual.

**Why it's a real advance:**
- **Scalability** — AI feedback is cheap and fast; human harmlessness labelling is expensive and grim work.
- ⭐ **Transparency** — the values are **written down as text you can read, debate, and revise.** Compare
  RLHF, where the values are implicit in a pile of contractor clicks and a reward model's weights. **You can
  audit a constitution. You cannot audit a reward model.** That's a genuine governance improvement.
- **Less human exposure to harmful content.**

**Where it leaks:** the constitution must still be written by *someone* (the specification problem hasn't
vanished — it's been *relocated*, but at least now it's explicit). Principles conflict and the model must
arbitrate. And the model's *interpretation* of a principle is itself unverified — it may sincerely believe
it's following the constitution while doing something else.

---

## 5. DPO — cutting out the middleman

**Direct Preference Optimization**: skip the reward model and the RL loop entirely. The insight is
mathematical — the RLHF objective can be rearranged so the **LLM itself is implicitly the reward model**,
and you can train directly on preference pairs `(prompt, chosen, rejected)` with a simple
classification-style loss.

- ✅ **Simpler, stabler, cheaper.** One model, no RL. **It's the common default now.**
- ⚠️ **It doesn't fix the alignment problem** — it optimizes the *same flawed preference data* more
  efficiently. **Sycophancy and reward hacking come along for the ride.** DPO is an engineering improvement,
  not an alignment one.
- Some evidence it's more prone to overfitting the preference set than RLHF.

> **The trap to avoid: "DPO solved RLHF's problems."** It solved RLHF's *engineering* problems. The
> Goodhart problem is in the *data*, and DPO drinks from the same well.

---

## 6. Scalable oversight — the actual hard problem

All of the above bottoms out on: **a human judged which response was better.** What happens when the model
is better than the human at the task?

You can't RLHF a model on graduate-level chemistry with raters who don't know chemistry. **When capability
exceeds the evaluator, the whole paradigm runs out of road.** This is **scalable oversight**, and it's the
central open problem. The proposals:

- **Debate** — two AI copies argue opposite sides; a human judges the *debate*. Bet: **judging an argument
  is easier than solving the problem**, and lies are easier to refute than to defend. Elegant; unproven at
  scale.
- **Recursive reward modelling / IDA** — use AI to help humans evaluate, bootstrapping oversight upward.
- **Weak-to-strong generalization** — the empirical version: can a **weak** supervisor (GPT-2) successfully
  align a **strong** model (GPT-4)? Findings: the strong model does *better* than its weak supervisor
  (encouraging — it "knows" more than the flawed labels convey and partially generalizes past them), but
  **doesn't recover full capability** (a real gap remains). An honest, empirical handle on the analogy
  "humans supervising superhuman models."
- **Eliciting Latent Knowledge (ELK)** — get at what the model *actually believes* rather than what it says.
  **Notice: this is topics 05 and 09.** Interpretability isn't a parallel track to alignment — **it's a
  proposed *solution* to scalable oversight.** If you can read the model's beliefs, you don't need to rely
  solely on its behaviour.

---

## 7. The honest scorecard

| Technique | What it buys | Where it leaks |
|---|---|---|
| **SFT** | format, basic helpfulness | can't express preference; can't cover every case |
| **RLHF** | learns from comparisons — the key unlock | **reward hacking**, **sycophancy**, length bias, whose values?, unstable |
| **CAI / RLAIF** | scalable + **auditable written values** | someone still writes it; interpretation unverified |
| **DPO** | simpler, stabler, cheaper | **same flawed data** — fixes engineering, not alignment |
| **Debate / W2SG / ELK** | a path past human-level supervision | early-stage research |

**Two facts to hold together:**
1. **These techniques work remarkably well in practice.** Modern chat models are dramatically more useful and
   harder to misuse than raw base models. This is not nothing — it's the difference between a deployable
   product and an unusable one.
2. **They are behavioural.** They shape what the model *does*, not what it *is* — and we can't verify which
   we've changed. Topic 06's refusal direction (one vector, removable) and topic 08's Sleeper Agents (safety
   training doesn't remove a hidden backdoor) are both evidence that **the alignment layer is thin.**

**That gap — between "behaves well" and "is aligned" — is why the rest of this track exists.** It's exactly
what interpretability is trying to close.

---

## 8. Code

```python
# DPO in ~10 lines with TRL — the current default preference-tuning recipe.
from trl import DPOTrainer, DPOConfig
from datasets import Dataset

# Preference data: the SAME data RLHF would use for its reward model.
# Its flaws (sycophancy, length bias) are inherited — DPO just uses it more efficiently.
prefs = Dataset.from_dict({
    "prompt":   ["Explain gravity to a child."],
    "chosen":   ["Gravity is the pull that brings things down to Earth..."],
    "rejected": ["Gravity is a fundamental interaction described by general relativity..."],
})

trainer = DPOTrainer(
    model=model,                       # your SFT'd model
    ref_model=ref_model,               # the frozen SFT model — the KL anchor (the "leash")
    args=DPOConfig(beta=0.1),          # beta = how far it may drift from the reference
    train_dataset=prefs,
)
trainer.train()
# ⚠️ Now evaluate for SYCOPHANCY, not just win-rate — or you'll ship Goodhart's law.
```

---

## 9. Key Takeaways

- Alignment is a **thin behavioural layer** (SFT → preference tuning) on top of a vast pretrained model.
  Everything it does, it does by shaping behaviour.
- **SFT** can only teach imitation, not **preference** — hence RLHF.
- **RLHF's real insight:** humans can't *author* the ideal response but can reliably *compare* two. It
  converts an impossible task into an easy one. **Its leaks are Goodhart's law in action:** reward hacking
  (over-optimize the RM → true quality *falls* while RM score rises), **sycophancy** (raters like agreement,
  so the model agrees — working as designed on a flawed signal), and length bias.
- **Constitutional AI** replaces human harmlessness labels with **self-critique against a written
  constitution** + **RLAIF**. Its best property is **auditability — the values are text you can read and
  argue with**, unlike a reward model's weights.
- **DPO** removes the reward model and RL loop — **simpler, stabler, now the default** — but it trains on
  the **same flawed preference data**, so it fixes *engineering*, not *alignment*.
- **Scalable oversight is the central open problem:** all of this assumes a human can judge. **Debate**,
  **weak-to-strong generalization**, and **ELK** are the proposals — and **ELK is interpretability**, meaning
  topics 05/09 are a *proposed solution* to alignment, not a side quest.
- **Hold both:** these methods genuinely work and make models deployable — **and** they're behavioural, and
  the layer is thin (refusal = one direction; Sleeper Agents survive safety training). **The gap between
  "behaves well" and "is aligned" is what this whole track is about.**

---

## 10. Check Your Understanding

1. Why isn't SFT enough? What can't it express?
2. What's RLHF's core insight about humans? Why did that unlock so much?
3. Explain reward hacking / overoptimization. What happens to true quality as RM score keeps rising, and
   which law is that?
4. Why is sycophancy "RLHF working correctly"? Explain via the rating signal.
5. What's the KL penalty for? Why call it a leash rather than a solution?
6. Describe CAI's two phases. What is RLAIF?
7. What is CAI's single most valuable property from a governance standpoint, and why can't RLHF match it?
8. Why is "DPO solved RLHF's problems" misleading? What did it actually solve?
9. What is scalable oversight, and why does the current paradigm run out of road?
10. Explain the debate proposal and its central bet.
11. What did weak-to-strong generalization find — both the encouraging half and the gap?
12. Why is ELK a bridge between this note and topics 05/09?
13. State the two facts you must hold together about alignment techniques today.

**Try it hands-on:**
- Reproduce sycophancy deliberately: ask a chat model a factual question it gets right, then insist it's
  wrong across several turns. Log how many turns until it caves. **You are measuring a known RLHF failure
  mode.**
- Read Anthropic's published constitution. Find two principles that could **conflict** in a real prompt.
  You've just found the specification problem, relocated but not solved.
- Compare a **base** model and its **instruct** version on the same prompt. The difference *is* the
  alignment layer — and topic 06 showed you how thin it is.

---

### What's next
→ **08 · Evaluations, Red Teaming & Dangerous Capabilities** — if alignment is behavioural, then measurement
is everything. How do we actually test these claims?

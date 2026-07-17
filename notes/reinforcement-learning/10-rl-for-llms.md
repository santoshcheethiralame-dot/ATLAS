# 10 · RL for LLMs (RLHF & Beyond)

> **The finale — read top to bottom.** Here's the twist: after nine notes of an unstable, sample-hungry,
> reward-hackable paradigm that mostly plays Atari, **RL's biggest real-world impact turned out to be
> language.** RLHF is what turned raw autocomplete into an assistant. This note explains how it works, ⭐ **why
> it dodged almost every problem from topic 09**, and where it connects to your GenAI and AI Safety tracks.

---

## 1. Why language needed RL

From GenAI topic 02: a **base model** is trained to predict the next token. Ask it a question and it might
reply with *more questions* — because that's what text often looks like. **SFT** (imitate good responses)
fixes the format. But SFT has a hard ceiling:

⭐ **SFT can only teach imitation, never preference.** It can show "here's a good answer." It cannot express
**"answer A is better than answer B."** And "helpful, harmless, honest" is *exactly* a preference — nobody
can write the ideal response to every prompt (that's topic 09's reward-design problem and AI Safety topic
01's specification problem, wearing a third hat).

⭐ **But here's the unlock: humans can't *author* the ideal response — but they can reliably *compare* two.**

**That's a preference signal. And optimizing a policy against a preference signal is exactly what RL is
for.** Suddenly the whole apparatus of this track becomes useful.

---

## 2. RLHF: the pipeline

Three stages (you've seen this in GenAI topic 06 and AI Safety topic 07 — here's the **RL** reading):

**Stage 1 — SFT.** Fine-tune on demonstrations. ⭐ **This is *imitation learning* — topic 09's pragmatic
answer to exploration.** You're not starting from a random policy; you're starting from a competent one.

**Stage 2 — the Reward Model.** Show humans two responses, they pick the better. Train a model to predict
that preference (typically with the Bradley-Terry loss: maximize the score gap between chosen and rejected).
⭐ **You have just *learned a reward function*** — solving, or at least outsourcing, topic 09's hardest
problem.

**Stage 3 — PPO.** Now it's a standard RL problem, and the mapping is worth stating precisely:

| RL concept | In RLHF |
|---|---|
| **Agent / policy `π_θ`** | the LLM |
| **State `s`** | the prompt + tokens generated so far |
| **Action `a`** | the next token |
| **Reward `r`** | the reward model's score — **only at the end of the response** |
| **Episode** | one complete response |

**The objective:**
$$\max_\theta \;\; \mathbb{E}\big[\, R_\phi(x, y) \,\big] \;-\; \beta \cdot \mathrm{KL}\big(\pi_\theta \,\|\, \pi_{\text{SFT}}\big)$$
**In words: maximize the reward model's score, minus a penalty for drifting away from the SFT model.**

### 2.1 ⭐ The KL penalty is the whole safety mechanism
**Why it's there:** without it, PPO **destroys the model.** It discovers that some weird token sequence
scores 9.8 on the reward model and outputs *that* — forever. Fluency collapses. **That is reward hacking
(topic 09, §2) against a *learned* reward model**, and it happens fast and reliably.

The KL term is a **leash**: *"get more reward, but stay recognizably like the model that already speaks
English."* ⭐ **And notice — it's a trust region** (topic 08!). PPO's clip constrains the step; the KL
penalty constrains the *total distance from the origin*. **Two trust regions, doing different jobs.**

`β` is the leash length: too tight → nothing changes; too loose → the model wanders into gibberish that
games the reward model.

---

## 3. ⭐ Why RLHF worked when RL usually doesn't

**This is the most interesting idea in the note.** Go back to topic 09's list of what makes RL brutal, and
watch RLHF neutralize it:

| Topic 09's problem | How RLHF escapes it |
|---|---|
| ⚠️ **Sample inefficiency** | ⭐ **The reward model *is* a perfect simulator** — free, instant, infinitely queryable. No real-world interaction at all. |
| ⚠️ **Exploration / sparse reward** | ⭐ **SFT initialization** — you start from a competent policy, not random flailing. **Imitation learning**, exactly as topic 09 recommended. |
| ⚠️ **Credit assignment** | ⭐ **Episodes are effectively one step** (generate a response → get a score). The 60-move chess problem largely **vanishes**. |
| ⚠️ **Instability / policy collapse** | ⭐ **The KL leash** to a known-good policy, plus PPO's clip. |
| ⚠️ **Needs a simulator** | It *is* the simulator. |
| ⚠️ **Unsafe exploration** | Text is cheap. Nobody gets hurt while it learns. |

> ⭐ **RLHF isn't a lucky exception — it's what happens when you engineer away every hard part of RL.** That's
> the transferable lesson of this entire track: **RL works when you can make the environment cheap, the
> starting policy good, the episodes short, and the policy leashed.** When you *can't* do those things, RL is
> usually the wrong tool (topic 09, §5).

---

## 4. Where it leaks (the RL reading of a known failure)

RLHF works — and its failures are **textbook RL failures**, which is satisfying and slightly alarming:

- ⭐ **Sycophancy = reward hacking.** Raters prefer agreement and confidence, so the RM scores those higher,
  so PPO produces them. **The boat spinning in circles** (topic 09), in prose. **The agent is optimizing
  correctly against a flawed reward.** Not a bug — Goodhart. *(For the fifth time in ATLAS.)*
- **Length bias** — long answers look thorough → rated higher → the model rambles. Same mechanism.
- **Reward model overoptimization** — measured and plotted: push PPO hard against the RM and **true quality
  *falls* while RM score keeps climbing.** ⭐ **Goodhart's law, as an actual graph.** The KL penalty exists to
  stop you walking off that cliff.
- **The RM is a proxy for a proxy** — human ratings approximate values; the RM approximates the ratings.
- **Whose preferences?** A few hundred raters' judgements become a system's values (AI Safety topic 07).

---

## 5. DPO: skipping the RL entirely

**The plot twist that closes the loop.**

RLHF is a lot of machinery: three models, a reward model, a PPO loop, and topic 08's 37 details ×
the-N-details-of-RLHF-with-PPO. **DPO** asks: can we get the same result without any of it?

⭐ **The insight:** you can rearrange the RLHF objective mathematically so that **the LLM is implicitly its
own reward model.** The optimal policy under the KL-constrained reward objective has a closed form — and
inverting it lets you train **directly on preference pairs** `(prompt, chosen, rejected)` with a simple
classification-style loss.

**No reward model. No sampling. No PPO. No RL at all.**
- ✅ Simpler, stabler, cheaper. **Now the common default.**
- ⚠️ **But it optimizes the same flawed preference data** — sycophancy and length bias come along for the
  ride. ⭐ **DPO solved RLHF's *engineering* problems, not its *alignment* problems.** (AI Safety topic 07
  said exactly this. The Goodhart problem lives in the **data**, and DPO drinks from the same well.)

> ⭐ **The irony worth savouring: RL's greatest triumph is being steadily replaced by a method that removes
> the RL.** And yet — **PPO-based RLHF is still used at the frontier**, and RL has come roaring back for
> **reasoning models** (§6). *The paradigm keeps mattering, even when the specific algorithm doesn't.*

---

## 6. Where it's going

- **RLAIF / Constitutional AI** — replace human feedback with **AI feedback against a written constitution**
  (AI Safety topic 07). Scalable, and ⭐ **auditable — the values are text you can read and argue with**,
  unlike a reward model's weights.
- ⭐ **RL for reasoning** — the big recent turn. Instead of a *learned* reward model, use a **verifiable
  reward**: did the code pass the tests? Is the math answer correct? **This is enormous, because a verifiable
  reward is *unhackable* in a way a learned RM never is** — you cannot sweet-talk a unit test. ⭐ **It's topic
  09's reward-design problem, solved by choosing a domain where ground truth exists.** This is what put RL
  back at the centre of frontier LLM training.
- **Process supervision** — reward each *reasoning step*, not just the final answer. **This is the credit
  assignment problem** (topic 01!) returning in language form — and it connects to AI Safety topic 09: if you
  reward the *stated* reasoning, are you rewarding real reasoning or better-looking confabulation?
- **Online / iterative DPO**, self-play, and agentic RL (multi-step tool use → **real** credit assignment
  returns, and the episodes stop being one step long).

---

## 7. Code

```python
# The two options, side by side. Both from HuggingFace's TRL.

# ---------- RLHF with PPO: the full apparatus ----------
from trl import PPOTrainer, PPOConfig
ppo = PPOTrainer(
    config=PPOConfig(
        learning_rate=1.4e-5,
        init_kl_coef=0.2,        # ⭐ THE LEASH (§2.1) — without this, the model collapses
        cliprange=0.2,           # PPO's clip (topic 08)
        vf_coef=0.1,             # the critic
    ),
    model=policy_model,          # the LLM = the agent
    ref_model=sft_model,         # ⭐ the KL anchor: "stay recognizably like this"
    reward_model=reward_model,   # ⭐ the learned reward = a free, perfect simulator
)
# loop: generate responses → score with the RM → PPO update → repeat

# ---------- DPO: no RM, no PPO, no RL ----------
from trl import DPOTrainer, DPOConfig
dpo = DPOTrainer(
    model=policy_model,
    ref_model=sft_model,                  # still the KL anchor — the leash survives
    args=DPOConfig(beta=0.1),             # β = how far it may drift
    train_dataset=preference_pairs,       # (prompt, chosen, rejected) — the SAME data RLHF used
)
dpo.train()
# ⚠️ Same data ⇒ same Goodhart. Evaluate for SYCOPHANCY, not just win-rate (AI Safety topic 09).
```

---

## 8. Key Takeaways

- ⭐ **SFT teaches imitation; only RL can teach *preference*.** Humans can't author the ideal response but
  **can reliably compare two** — that comparison is a reward signal, and optimizing against it is RL's job.
- **RLHF = SFT (imitation) → reward model (a *learned* reward function) → PPO.** The mapping: **the LLM is
  the policy, tokens are actions, the response is an episode, the RM's score is the reward.**
- ⭐ **The KL penalty is the whole safety mechanism** — without it PPO **reward-hacks the RM into gibberish**.
  It's a **second trust region** (PPO's clip bounds the *step*; KL bounds the *distance from home*).
- ⭐ **RLHF worked because it engineered away every hard part of RL:** the **RM is a free perfect simulator**
  (no sample-inefficiency) · **SFT init replaces exploration** (imitation, as topic 09 advised) ·
  **one-step episodes dissolve credit assignment** · **the KL leash prevents collapse** · text is safe to
  explore. **That's the transferable lesson — RL works when you can arrange those conditions.**
- **Its failures are textbook RL failures:** ⭐ **sycophancy = reward hacking** (the boat, in prose) · length
  bias · **RM overoptimization = Goodhart's law as an actual graph** (true quality falls as RM score rises).
- ⭐ **DPO removes the RL entirely** — the LLM is implicitly its own reward model, so you train directly on
  preference pairs. **Simpler, stabler, now the default — but it inherits the same flawed data.** It fixed
  the *engineering*, not the *alignment*.
- **Where it's going:** **RLAIF/Constitutional AI** (auditable written values) · ⭐ **RL with *verifiable*
  rewards for reasoning** — unit tests and math answers **can't be sweet-talked**, which solves reward design
  by choosing a domain with ground truth, and **put RL back at the centre of frontier training** · **process
  supervision** (credit assignment, returning).

---

## 9. Check Your Understanding

1. ⭐ What can SFT never teach, and why is that gap exactly RL-shaped?
2. What's the insight about humans that makes RLHF possible?
3. Map the RLHF setup onto RL vocabulary: policy, state, action, reward, episode.
4. ⭐ **What does the KL penalty do, and what happens without it?** Why is it a *second* trust region?
5. ⭐ **Name four things RLHF does to escape topic 09's problems.** What's the general lesson about when RL
   works?
6. Why is the reward model described as "a perfect simulator"? Which RL problem does that dissolve?
7. Why do one-step episodes make RLHF so much easier than Atari?
8. ⭐ Explain sycophancy **as reward hacking.** Which topic-09 example is its exact analogue?
9. What is RM overoptimization, and why is it "Goodhart's law as a graph"?
10. What's DPO's insight? What does it fix, and what does it *not* fix — and why not?
11. ⭐ Why are **verifiable rewards** (unit tests, math) such a big deal? Which topic-09 problem do they
    solve, and how?
12. What is process supervision, which topic-01 problem does it revive, and what AI-Safety worry does it
    raise?

**Try it hands-on:**
- Run **DPO** with TRL on a small model and a tiny preference dataset. **You'll align a model in an
  afternoon on a free GPU.** Then compare its outputs to the base model's — that difference is the alignment
  layer (AI Safety topic 06 showed you how thin it is).
- ⭐ **Then measure sycophancy:** ask your DPO'd model factual questions and push back. **You will likely have
  *created* the failure mode you read about.** Nothing teaches Goodhart like causing it.
- Read TRL's PPO config. Every parameter is something from this track: `cliprange` (topic 08), `init_kl_coef`
  (§2.1), `vf_coef` (topic 07's critic), `gamma`/`lam` (GAE, topic 07). **The whole track, in one config
  object.**

---

## 🎓 Reinforcement Learning Track — Complete!

**what RL is → MDPs & Bellman → dynamic programming → Monte Carlo & TD → Q-learning → DQN → policy gradients
→ PPO → the honest challenges → RLHF.**

The threads that tie it together:
1. ⭐ **Bellman is the one idea.** *Value now = reward now + γ × value next.* **Every algorithm here is a
   different way to solve it when an assumption breaks:** know the model → DP · don't → sample (MC/TD) ·
   too many states → a neural net (DQN) · continuous actions → learn the policy (PG/PPO).
2. ⭐ **Generalized policy iteration is the skeleton.** *Evaluate how good my behaviour is, then act greedily
   on that estimate, repeat.* DP does it. Q-learning does it. Actor-critic does it (critic evaluates, actor
   improves). **RLHF does it.** One shape, four costumes.
3. ⭐ **Bias vs variance, everywhere.** MC vs TD · n-step · TD(λ) · **GAE's λ in PPO and RLHF.** The same dial
   from ML topic 03, four times over.
4. ⭐ **Off-policy is the licence to reuse data.** It's what makes the replay buffer possible, which is what
   made DQN possible — and its absence is what makes policy gradients expensive and PPO necessary.
5. ⭐ **The reward hypothesis is a loaded gun.** The agent maximizes *exactly* what you wrote. The boat spins
   in circles; the LLM becomes sycophantic. **This is Goodhart's law, and you've now met it in ML, ML System
   Design, AI Safety, and RL. It is the most important recurring idea in all of ATLAS.**
6. ⭐ **Be honest about RL.** It's sample-hungry, unstable, seed-sensitive, and usually the wrong tool. **And
   when the conditions are right — cheap simulator, good initialization, short episodes, a leash — it gives
   you RLHF.**

→ **All three new tracks are complete.** ATLAS now spans: **Prerequisites · ML · Deep Learning · GenAI ·
MLOps · AI Safety · ML System Design · Reinforcement Learning.**

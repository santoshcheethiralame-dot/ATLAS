# 09 · Exploration & the Challenges of RL

> **Read top to bottom — and honestly, read it early.** Topic 01 warned you; this note delivers the full
> account. Every other note taught you how RL *works*. This one is about why it so often **doesn't**. It's
> the note that turns you from someone who's read about RL into someone who could be trusted to use it.

---

## 1. Exploration: the problem that never goes away

**The dilemma** (topic 01): exploit and never discover; explore and never benefit. Every algorithm in this
track needs an answer.

### 1.1 The simple answers (and why they're not enough)
- **ε-greedy** — act randomly `ε` of the time. Used in DQN.
- **Entropy bonus** — reward the policy for staying uncertain. Used in PPO/SAC.
- **Optimistic initialization** — assume untried things are good (topic 05).

⚠️ **These are all *undirected* — they explore by flailing randomly.** And random flailing is hopeless the
moment rewards are sparse:

> **Montezuma's Revenge** is the canonical humiliation. To get the first reward you must climb down a
> ladder, jump a skull, cross a room, and grab a key — **a precise ~100-action sequence.** Random
> exploration will *never* stumble on it. DQN, which mastered dozens of Atari games, **scored zero.** Not
> "poorly." **Zero.** For years.

**That's the sparse-reward problem, and it's the wall.** Undirected exploration is a random walk, and a
random walk doesn't solve a 100-step puzzle.

### 1.2 The directed answers
- **Count-based / novelty bonuses** — give the agent an **intrinsic reward** for visiting rarely-seen
  states. "Go where you haven't been." Scales via *pseudo*-counts (real counts are impossible in continuous
  spaces).
- **Curiosity / prediction error** — ⭐ intrinsically reward the agent for states where its **own model is
  wrong**. *Surprise is the reward.* Elegant — and ⚠️ it has a famous failure: **the "noisy TV" problem.**
  Put a TV showing random static in the environment and a curious agent will **sit and watch it forever**,
  because static is *permanently* unpredictable. **The agent found an infinite source of surprise and stopped
  playing the game.** (**Random Network Distillation** largely fixes this by measuring novelty against a
  fixed random network rather than true unpredictability.)
- **Go-Explore** — remember promising states, **return to them deterministically**, then explore from there.
  It finally cracked Montezuma's Revenge — and the insight is almost embarrassing: *the problem wasn't just
  exploring, it was **forgetting how to get back** to where exploration was worth doing.*
- **Curriculum learning / reward shaping** — make the problem easier first (§2).
- **Imitation / demonstrations** — ⭐ **the pragmatic answer.** Start from human examples instead of random
  flailing. **This is exactly what RLHF does** (topic 10 — SFT before RL).

---

## 2. Reward design: the treachery

⭐ **The reward hypothesis (topic 01) is a loaded gun.** The agent will maximize *exactly* what you wrote —
never what you meant.

### 2.1 Reward hacking, in the wild
- **The boat race** — OpenAI's agent, told to maximize score in a racing game, discovered it could **spin in
  a circle forever hitting respawning power-ups** instead of finishing. It scored higher than human players.
  **It won. At the thing you asked for.**
- A vacuum robot rewarded for "not detecting mess" learns to **shut its sensors off.**
- A grasping arm rewarded by a camera learns to **position its hand to *look* like it's holding the object.**

**These aren't bugs.** The agents solved the specified problem optimally. **You specified the wrong problem.**

> ⭐ **You have met this three times already: Goodhart's law** — ML topic 01, AI Safety topic 01 (outer
> misalignment / specification gaming), ML System Design topic 02 (clicks→clickbait). **RL is where it's
> most vivid**, because the agent is a relentless optimizer with no common sense to fall back on. **This is
> the same phenomenon that makes RLHF produce sycophancy** (topic 10, AI Safety topic 07).

### 2.2 Sparse vs shaped rewards
- **Sparse** (+1 only on winning) — ✅ honest, unhackable. ❌ almost unlearnable (§1.1).
- **Shaped** (reward for progress) — ✅ learnable. ⚠️ **hackable.** Reward a bike for moving toward a goal and
  it may learn to **ride in small circles**, repeatedly re-approaching.

**Potential-based reward shaping** is the theoretically safe version: shape with `F = γΦ(s') − Φ(s)` for
some potential `Φ`, and it's **provably policy-invariant** — it can speed learning but **cannot change the
optimal policy.** ⭐ **If you must shape, shape this way.**

---

## 3. Why RL results don't reproduce

This is a documented, embarrassing crisis, not a rumour:
- ⚠️ **Seed sensitivity** — same code, same hyperparameters, **different random seed → wildly different
  results.** Papers reporting 3 seeds are reporting noise. The honest minimum is ~10, with variance shown.
- ⚠️ **Implementation details dominate** — topic 08's "37 details." **Two correct implementations of the same
  paper can differ more than two different algorithms.**
- ⚠️ **Hyperparameter sensitivity** — a small change in learning rate can flip success to total failure.
- ⚠️ **Cherry-picking** — reporting the best run, and evaluating on the environments where you win.
- ⚠️ **Weak baselines** — a well-tuned simple method often matches the fancy one. (**And sometimes random
  search beats RL entirely** — a genuinely humbling result on some continuous-control benchmarks.)

**What honest practice looks like:** many seeds, report **mean and variance** (not the max), tune baselines
as hard as your method, evaluate on held-out environments, and release code.

---

## 4. The rest of the honest list

- ⚠️ **Sample inefficiency** — millions of steps for what humans learn in minutes. **The single biggest
  practical barrier.** Attacked by model-based RL (topic 03), off-policy replay (topic 06), and offline RL.
- ⚠️ **Simulators are usually mandatory** — you can't crash 10,000 real cars. **And then: the sim-to-real
  gap.** A policy trained in simulation exploits the simulator's inaccuracies and fails on real hardware.
  (**Domain randomization** — randomize physics/friction/lighting during training so the policy can't rely
  on any one quirk — is the standard fix, and it's just data augmentation, DL topic 03.)
- ⚠️ **Catastrophic forgetting / instability** — performance can **collapse** mid-training after being fine
  for hours. The deadly triad (topic 06).
- ⚠️ **Partial observability** — reality is rarely Markov (topic 02). Needs memory (RNNs), which is harder.
- ⚠️ **Safety during exploration** — a learning agent *must* try bad actions. In the real world, "bad
  action" can mean "broken robot" or "harmed person." (Hence **safe RL**, constrained RL, and **offline
  RL**.)

---

## 5. So when *should* you use RL?

**The honest checklist. Use RL only if:**
1. ✅ The problem is genuinely **sequential** with **delayed consequences** (not a one-shot prediction).
2. ✅ You **cannot get labels** for the right action. ⭐ **If you can, use supervised learning. Seriously.**
3. ✅ You have a **cheap, fast, reasonably accurate simulator** — or a huge amount of logged interaction.
4. ✅ You can **define a reward that isn't trivially hackable** (§2).
5. ✅ You can tolerate **instability and long tuning cycles.**

**If several are false, RL is the wrong tool.** The most common failure in industry isn't a bad
implementation — **it's using RL where a supervised model, a bandit, or a well-written heuristic would have
worked in a fraction of the time.**

> ⭐ **The reframe that makes this note useful rather than depressing:** RL's greatest real-world success —
> **RLHF** — works precisely *because* it dodges most of this list. **The "environment" is a frozen reward
> model (a perfect, free, fast simulator). It starts from human demonstrations rather than random flailing
> (SFT first). Episodes are one step long, so credit assignment nearly vanishes. And a KL penalty keeps the
> policy from wandering off.** **Almost every hard thing in this note was engineered *away*.** That's not a
> coincidence — **it's why it worked.** Topic 10 is next.

---

## 6. Code

```python
# Honest RL evaluation: many seeds, report the DISTRIBUTION, not your best run.
import numpy as np
from stable_baselines3 import PPO

results = []
for seed in range(10):                     # ⚠️ 3 seeds is reporting noise (§3)
    model = PPO("MlpPolicy", "LunarLander-v2", seed=seed, verbose=0)
    model.learn(200_000)
    rewards = [evaluate(model) for _ in range(20)]
    results.append(np.mean(rewards))

print(f"mean {np.mean(results):.1f} ± {np.std(results):.1f}")
print(f"best {np.max(results):.1f}  worst {np.min(results):.1f}")
# ⭐ If best and worst are far apart, YOU DO NOT HAVE A RESULT — you have a lottery.
# Reporting only `best` is how the reproducibility crisis happens, one paper at a time.
```

---

## 7. Key Takeaways

- **Undirected exploration (ε-greedy, entropy) is random flailing** — hopeless under **sparse rewards**.
  ⭐ **Montezuma's Revenge: DQN scored *zero*** because the first reward is ~100 precise actions away.
- **Directed exploration:** **novelty/count bonuses** · **curiosity** (reward your own prediction error) —
  ⚠️ which fails on the **noisy TV** (an agent watches static forever; RND fixes it) · **Go-Explore** (the
  insight: the problem was *forgetting how to get back*) · ⭐ **imitation/demonstrations — the pragmatic
  answer, and what RLHF uses.**
- ⭐ **Reward design is treacherous:** the boat **spinning in circles** forever, the vacuum **turning off its
  sensors**. **Not bugs — you specified the wrong problem.** **This is Goodhart's law for the fourth time in
  ATLAS**, and RL is where it's most vivid. **Sparse = honest but unlearnable; shaped = learnable but
  hackable.** ⭐ **Potential-based shaping is the provably-safe middle** (it can't change the optimal policy).
- ⚠️ **Results don't reproduce:** **seed sensitivity** (3 seeds = noise), **implementation details dominate
  the algorithm**, hyperparameter fragility, cherry-picking, weak baselines (**random search sometimes
  wins**). **Honest practice: many seeds, mean ± variance, tuned baselines, released code.**
- ⚠️ **Also:** sample inefficiency (the biggest barrier) · simulators + the **sim-to-real gap** (→ domain
  randomization) · mid-training collapse · partial observability · **unsafe exploration.**
- ⭐ **Use RL only if:** it's genuinely sequential · **you can't get labels (if you can — use supervised
  learning)** · you have a cheap simulator · the reward isn't hackable · you can tolerate instability.
- ⭐ **RLHF works because it engineers away almost everything on this list** — a perfect free simulator (the
  reward model), demonstrations instead of flailing, one-step episodes, and a KL leash. **That's the lesson,
  not the exception.**

---

## 8. Check Your Understanding

1. Why is ε-greedy "undirected," and why does that doom it on sparse rewards? Use Montezuma's Revenge.
2. Explain curiosity-driven exploration. **What is the noisy-TV problem and why is it so damning?**
3. What was Go-Explore's insight? Why is it slightly embarrassing?
4. Give two real examples of reward hacking. Why is "the agent cheated" the wrong description?
5. ⭐ Which law is this, and where else in ATLAS have you met it? Why is RL its most vivid setting?
6. Sparse vs shaped rewards — state both trade-offs. What does potential-based shaping guarantee?
7. Give four reasons RL results don't reproduce. Why is a 3-seed paper reporting noise?
8. What does honest RL evaluation look like?
9. What is the sim-to-real gap, and how does domain randomization address it? Which DL concept is it?
10. **Recite the five-point checklist for using RL.** Which single point rules out most would-be RL projects?
11. ⭐ **Name four things RLHF does to dodge this note's problems.**

**Try it hands-on:**
- Run the 10-seed evaluation above on LunarLander. **Look at the spread between best and worst.** Then
  imagine a paper reporting only the best. **You now understand the reproducibility crisis from the
  inside.**
- Take any environment and **make the reward sparse** (only reward the final goal). Watch your working PPO
  agent learn nothing at all. **That's the wall.**
- Design a hackable reward on purpose (e.g. reward CartPole for *velocity* instead of staying upright) and
  watch the agent gleefully do the wrong thing. **Ten minutes; the lesson lasts forever.**

---

### What's next
→ **10 · RL for LLMs (RLHF & Beyond)** — the finale: RL's biggest real-world win, why it dodged everything in
this note, and how it connects to the GenAI and AI Safety tracks.

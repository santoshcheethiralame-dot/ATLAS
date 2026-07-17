# Reinforcement Learning — Detailed Notes

Beginner-friendly study notes for the Reinforcement Learning track — the fourth type of learning that ML
topic 01 named and never taught. Assumes ML fundamentals and (from topic 06 onward) DL topic 02. One file
per topic, mapped 1:1 to the app's `categorizedRLContent.js` sections. Each note carries: plain-language
intuition + analogies → the math explained in words → code → honest limitations → "check your understanding"
quiz + hands-on exercises.

> These notes are deliberately honest about RL's failure modes (topic 09) rather than selling AlphaGo.
> Topic 10 explains why RL's biggest real-world win — **RLHF** — worked *because* it engineered those
> failure modes away.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [Introduction to RL](01-introduction-to-reinforcement-learning.md) | Evaluation not supervision, **credit assignment**, your actions make your data, policy/return/γ, **the reward hypothesis**, exploration vs exploitation |
| 02 | [MDPs & Bellman Equations](02-markov-decision-processes-and-bellman.md) | MDPs, **the Markov property** (and frame stacking), `V`/`Q`/**advantage**, ⭐ **the Bellman equation** — the one idea |
| 03 | [Dynamic Programming & Model-Based RL](03-dynamic-programming-and-model-based-rl.md) | Policy/value iteration, ⭐ **generalized policy iteration** — the skeleton, why DP doesn't scale, Dyna, AlphaZero/MuZero |
| 04 | [Monte Carlo & Temporal Difference](04-monte-carlo-and-temporal-difference.md) | Sampling instead of computing, ⭐ **TD — RL's one original idea**, the driving-home analogy, **bias-variance**, TD(λ) |
| 05 | [Q-Learning & SARSA](05-q-learning-and-sarsa.md) | TD for control, ⭐ **on-policy vs off-policy**, the **Cliff Walking** difference, maximization bias |
| 06 | [Deep Q-Networks (DQN)](06-deep-q-networks.md) | Networks replace tables, ⭐ **experience replay** (only possible off-policy!) + **target networks**, Double/Dueling/Rainbow, the deadly triad |
| 07 | [Policy Gradients & Actor-Critic](07-policy-gradients-and-actor-critic.md) | Why `argmax` fails, the **policy gradient theorem**, ⭐ **baselines & the advantage**, **actor-critic**, GAE, the on-policy cost |
| 08 | [PPO & Modern Methods](08-ppo-and-modern-methods.md) | ⭐ **The clipped objective** (remove the *reward* for big steps), ⚠️ **the 37 details**, SAC/TD3, offline RL |
| 09 | [Exploration & the Challenges](09-exploration-and-challenges.md) | ⚠️ **The honest note** — Montezuma's zero, the **noisy TV**, ⭐ **reward hacking**, the reproducibility crisis, **when NOT to use RL** |
| 10 | [RL for LLMs (RLHF & Beyond)](10-rl-for-llms.md) | ⭐ **RLHF**, the **KL leash**, ⭐ **why it dodged every problem in topic 09**, sycophancy-as-reward-hacking, **DPO**, verifiable rewards |

**Recurring threads across the track:** ⭐ **Bellman is the one idea** (every algorithm solves it under a
different broken assumption) · ⭐ **generalized policy iteration is the skeleton** (DP, Q-learning,
actor-critic, RLHF — one shape, four costumes) · **bias vs variance everywhere** (MC/TD → n-step → TD(λ) →
GAE) · **off-policy is the licence to reuse data** (→ replay buffer → DQN) · ⭐ **the reward hypothesis is a
loaded gun** (Goodhart, for the fifth time in ATLAS) · **be honest — RL is usually the wrong tool, except
when it isn't.**

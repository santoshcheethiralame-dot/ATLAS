# 08 · PPO & Modern Methods

> **Read top to bottom.** This is the algorithm you'd actually reach for — and, because it's what powers
> **RLHF**, arguably the most consequential RL algorithm in the world right now. It exists to fix exactly
> the problem topic 07 ended on: **policy gradients throw all their data away after one update.** PPO's
> answer is clever, simple, and slightly inelegant — which is why it won.

---

## 1. The problem: one update per batch is wasteful

From topic 07, §4: policy gradients are **on-policy**. You collect a batch, take **one** gradient step, and
the data is now stale (it came from the old policy). Throw it away. Collect again.

**The obvious idea: why not take 10 gradient steps on that batch?** It's expensive data!

⚠️ **Because it breaks.** After a few steps, `θ` has moved and the data no longer reflects your policy. Worse
— **a single large update can destroy the policy.** In supervised learning a bad step gives a bad loss and
you recover. In RL, a bad step gives a **bad policy**, which collects **bad data**, which teaches you to be
worse. ⭐ **There's no ground truth to pull you back — you can enter a death spiral and never recover.**
(That's topic 01's "your actions determine your data," biting hard.)

**So the goal:** *reuse the batch for several updates — but never let the policy move too far.*

---

## 2. TRPO's answer (the principled ancestor)

**Trust Region Policy Optimization**: maximize the objective **subject to a hard constraint** that the new
policy stays within a "trust region" of the old one (measured by KL divergence — roughly, "how different are
these two distributions?").

- ✅ Principled; comes with a monotonic-improvement guarantee.
- ❌ **Horrible to implement** — second-order optimization, conjugate gradients, Fisher matrices. Slow, and
  most people got it wrong.

**PPO asked: can we get ~the same benefit with first-order optimization and 20 lines of code?** Yes — and
that's the entire story of why PPO won.

---

## 3. PPO's trick: the clipped objective ⭐

**The ratio.** Define how much the policy has changed for a given action:
$$r_t(\theta) = \frac{\pi_\theta(a_t|s_t)}{\pi_{\theta_{old}}(a_t|s_t)}$$
**In words: "how much more (or less) likely is this action under my new policy than under the one that
collected the data?"** `r = 1` → unchanged. `r = 2` → twice as likely. `r = 0.5` → half.

**The clipped objective:**
$$L(\theta) = \mathbb{E}\Big[\min\big(\; r_t A_t, \;\; \text{clip}(r_t,\, 1-\epsilon,\, 1+\epsilon)\, A_t \;\big)\Big]$$

**Read it in plain English** — `A` is the advantage (topic 07), `ε ≈ 0.2`:
- **If the action was good (`A > 0`)** → you want to increase its probability. **But the clip caps the
  benefit at `r = 1.2`.** Pushing beyond a 20% increase earns you *nothing more.* **The incentive to take a
  huge step evaporates.**
- **If the action was bad (`A < 0`)** → you want to decrease its probability. The clip (via the `min`) stops
  you from over-shrinking it past `r = 0.8` in one go.

⭐ **The `min` is doing the clever work: it takes the *pessimistic* of the clipped and unclipped objectives**,
which makes the whole thing a **lower bound** on the improvement. **You can only ever be pleasantly
surprised.**

> **The intuition to keep: PPO doesn't *forbid* big policy changes — it just removes any *reward* for
> making them.** The optimizer stops pushing once the ratio leaves the clip range, because there's no
> gradient there. **It's a soft trust region implemented with a `clip()` call instead of second-order
> optimization.** That's the whole insight, and it's why the field switched overnight.

**Which buys you the thing we wanted:** because the policy can't run away, **you can safely do multiple
epochs of gradient steps on the same batch** (typically 4–10). ⭐ **Sample efficiency, recovered — without
giving up on-policy correctness.**

---

## 4. The full PPO algorithm

```
   repeat:
     1. COLLECT   run the current policy in N parallel envs for T steps
     2. COMPUTE   advantages via GAE (topic 07, λ≈0.95) + returns
     3. OPTIMIZE  for K epochs (≈4-10):
                    shuffle into minibatches
                    for each minibatch:
                      loss = -clipped_policy_loss          ← §3: the trust region
                             + c₁ · value_loss             ← the critic (topic 07)
                             - c₂ · entropy_bonus          ← exploration (topic 07)
                      gradient step
     4. DISCARD   throw the batch away, go to 1
```
Three loss terms — **actor (clipped), critic (regression), entropy (exploration)** — which is just topic
07's actor-critic with the clip bolted on.

**Why PPO dominates:** it's **simple** (a clip and a min), **robust** (works across robotics, Atari, and
language with barely-changed hyperparameters), **parallelizable**, and **good enough** everywhere. It's rarely
the *best* on any single benchmark — and it's the **default** everywhere, because it just works.

---

## 5. ⚠️ The 37 implementation details

**This is the most important practical warning in the track.**

Famously, a blog post catalogued **37 implementation details** that PPO's paper doesn't emphasize —
and researchers found that **the "PPO gains" come substantially from those details, not from the clipped
objective itself.** Reimplement PPO from the paper alone and you'll get something that doesn't work, and
you'll blame yourself.

The ones that actually matter:
- **Advantage normalization** (per minibatch) — topic 07's code did this.
- **Observation and reward normalization / running mean-std.**
- **Orthogonal weight init** with specific gains; a **small init for the policy's final layer** (so the
  initial policy is near-uniform).
- **Learning-rate annealing** over training.
- **Gradient clipping** (global norm 0.5).
- **Adam's `eps = 1e-5`** (not the default!).
- **GAE** with `λ = 0.95`.
- **Value-loss clipping** (contested — some find it unhelpful).
- **Correct bootstrapping on truncated vs terminated episodes** (a classic silent bug).

> ⭐ **The lesson goes beyond PPO:** in deep RL, **the algorithm in the paper is not the algorithm that
> works.** This is precisely topic 01's reproducibility problem and topic 09's subject. **Practical advice:
> use Stable Baselines3 or CleanRL. Do not write your own PPO for real work** — read theirs to learn, use
> theirs to ship.

---

## 6. The other modern methods

- **SAC (Soft Actor-Critic)** — ⭐ **the go-to for continuous control.** It's **off-policy** (replay buffer →
  far more sample-efficient than PPO) and uses **maximum-entropy RL**: the objective is reward **plus**
  entropy, so it's *rewarded for acting as randomly as it can while still succeeding.* This makes it
  robust and naturally exploratory. **If you're doing robotics, start with SAC, not PPO.**
- **TD3** — DDPG fixed (twin critics to fight overestimation — ⭐ **maximization bias again**, topics 05/06!).
- **DDPG** — the original off-policy continuous-control actor-critic.
- **IMPALA / distributed PPO** — massive parallelism.
- **Offline RL** — learn *only* from a fixed dataset, no interaction at all (crucial when exploration is
  dangerous or impossible — medicine, driving). Its central difficulty is **distributional shift**: the
  policy wants to try actions the dataset never contains, and the value estimates for those are pure
  fantasy.

**The practical chooser:**

| Situation | Use |
|---|---|
| Discrete actions, a simulator | **PPO** (or DQN/Rainbow) |
| **Continuous control** (robotics) | ⭐ **SAC** (sample-efficient) or PPO (simple, robust) |
| **Language models / RLHF** | ⭐ **PPO** (topic 10) — or skip RL and use **DPO** |
| Fixed dataset, no interaction | **Offline RL** (CQL, IQL) |
| **You just want it to work** | **Stable Baselines3's PPO.** Genuinely. |

---

## 7. Code

```python
# PPO's heart: the clipped objective. Everything else is topic 07's actor-critic.
import torch

def ppo_update(actor, critic, opt, states, actions, old_log_probs, advantages, returns,
               clip_eps=0.2, epochs=4):
    advantages = (advantages - advantages.mean()) / (advantages.std() + 1e-8)   # detail #1

    for _ in range(epochs):                       # ⭐ MULTIPLE passes over the SAME data —
        dist = actor(states)                      #    the whole point of PPO
        log_probs = dist.log_prob(actions)

        # how much has the policy moved on these actions?  (exp of log-diff = the ratio)
        ratio = torch.exp(log_probs - old_log_probs)

        surr1 = ratio * advantages                                        # unclipped
        surr2 = torch.clamp(ratio, 1 - clip_eps, 1 + clip_eps) * advantages   # clipped
        # ⭐ the min → pessimistic → a lower bound → no reward for big steps
        actor_loss = -torch.min(surr1, surr2).mean()

        critic_loss  = torch.nn.functional.mse_loss(critic(states).squeeze(), returns)
        entropy_loss = -dist.entropy().mean()                             # keep exploring

        loss = actor_loss + 0.5 * critic_loss + 0.01 * entropy_loss
        opt.zero_grad(); loss.backward()
        torch.nn.utils.clip_grad_norm_(params, 0.5)                       # detail #5
        opt.step()

# ⚠️ This is PPO's IDEA, not a working PPO. See §5. For real work:
#   from stable_baselines3 import PPO
#   PPO("MlpPolicy", "CartPole-v1").learn(100_000)     ← use this.
```

---

## 8. Key Takeaways

- **The problem:** on-policy data is expensive but single-use, and ⚠️ **one bad update poisons your future
  data — a death spiral with no ground truth to recover you.** Goal: **reuse the batch without moving the
  policy too far.**
- **TRPO** solved it with a hard KL trust region — principled, and horrible to implement (second-order).
- ⭐ **PPO's trick:** the **ratio** `π_new/π_old` measures how much the policy moved; the **clipped
  objective** (with `min`) means **going beyond ±20% earns you nothing.** **It doesn't forbid big steps — it
  removes the *reward* for taking them.** A soft trust region via `clip()`. ⭐ **This lets you safely run
  4–10 epochs on one batch → sample efficiency recovered.**
- **PPO = topic 07's actor-critic + clip**, with three loss terms (clipped actor, critic regression, entropy)
  and **GAE**. It dominates by being simple, robust, and good enough everywhere.
- ⚠️⭐ **The 37 details:** **the algorithm in the paper is not the algorithm that works** — advantage/obs
  normalization, orthogonal init, LR annealing, grad clipping, Adam eps, correct truncation bootstrapping.
  **Use Stable Baselines3 / CleanRL. Don't write your own PPO for real work.**
- **SAC** — off-policy (replay buffer!) **maximum-entropy** actor-critic; **the go-to for continuous
  control.** **TD3** fixes DDPG's overestimation (**maximization bias**, again). **Offline RL** learns from a
  fixed dataset; its enemy is distributional shift.

---

## 9. Check Your Understanding

1. Why can't you just take 10 gradient steps on a policy-gradient batch?
2. ⚠️ Why is a bad update **worse** in RL than in supervised learning? Explain the death spiral.
3. What does TRPO do, and why did PPO replace it?
4. **What is the ratio `r_t`, in plain words?** What do `r = 1`, `2`, `0.5` mean?
5. **Explain the clipped objective for `A > 0` and for `A < 0`.** What is the `min` accomplishing?
6. ⭐ State PPO's core intuition in one sentence. (Hint: it's about *incentive*, not prohibition.)
7. What does clipping *enable* that plain policy gradients couldn't do?
8. Name PPO's three loss terms and what each does.
9. ⚠️ What's the "37 details" lesson, and what's the practical advice that follows from it?
10. What makes SAC different from PPO? Give two reasons it's preferred for robotics.
11. Which topic-05/06 problem does TD3's twin-critic trick fix?
12. What is offline RL for, and what's its central difficulty?

**Try it hands-on:**
- Run **Stable Baselines3's PPO** on CartPole and LunarLander. It'll just work. **Then try your own PPO from
  §7** and watch it underperform. ⭐ **That gap is §5, felt — and it's the most useful disillusionment in
  this track.**
- Sweep `clip_eps` = 0.05, 0.2, 0.5. Small → slow but stable; large → fast then collapse. **You're feeling
  the trust region.**
- Compare **PPO vs SAC** on a continuous task (Pendulum). Watch SAC's replay buffer make it dramatically
  more sample-efficient.

---

### What's next
→ **09 · Exploration & the Challenges of RL** — the honest note: why RL is so hard in practice, why results
don't reproduce, and how reward functions betray you.

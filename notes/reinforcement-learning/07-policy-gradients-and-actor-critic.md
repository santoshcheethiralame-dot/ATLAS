# 07 · Policy Gradients & Actor-Critic

> **Read top to bottom.** Everything so far learned a **value** and derived the policy from it. This note
> takes a completely different route: **learn the policy directly.** It's the only approach that works for
> continuous actions, and it's the family that leads to **PPO** and therefore to **RLHF** — so if you care
> about LLMs, this is the branch of RL that matters most to you.

---

## 1. Why value-based methods hit a wall

DQN (topic 06) rests on `argmax_a Q(s,a)`. That single operation carries three fatal assumptions:

1. ⚠️ **Continuous actions break it.** A robot arm applies a torque of 13.47 Nm. There are **infinitely
   many** actions — you cannot enumerate them to take a max. *(Discretizing? 7 joints × 10 bins each = 10
   million actions. And you've thrown away precision.)*
2. ⚠️ **Deterministic policies are sometimes wrong.** `argmax` always gives the same action for the same
   state. But the optimal policy is sometimes **genuinely stochastic** — in poker you *must* bluff randomly;
   in rock-paper-scissors the optimal policy is uniform random. A deterministic policy is exploitable.
   *(Also: in a partially-observed world, two different situations can look identical — and randomizing is
   the best you can do.)*
3. **Indirectness** — you want a policy, but you learn a value and hope the argmax of your imperfect `Q` is
   a good policy. Small `Q` errors can flip the argmax and change behaviour discontinuously.

⭐ **So: parameterize the policy itself.**
$$\pi_\theta(a|s) \;=\; \text{a neural network: state in → a *probability distribution* over actions out}$$
- **Discrete actions?** Output a softmax (GenAI topic 02's softmax!).
- **Continuous actions?** Output the **mean and standard deviation of a Gaussian**, then sample from it.
  **Infinitely many actions, handled.** That's the whole answer to problem 1.
- **Stochastic by construction** → problem 2 solved, and **exploration is built in** (no ε-greedy needed —
  the policy explores because it's a distribution).

---

## 2. The Policy Gradient Theorem

**The goal:** maximize expected return `J(θ)`. **The method:** gradient *ascent* — `θ ← θ + α∇J(θ)`.

But how do you differentiate "expected return" when the environment is a black box you can't
differentiate through? **The policy gradient theorem** answers it, and the result is beautifully intuitive:

$$\nabla J(\theta) \;=\; \mathbb{E}\big[\, \nabla_\theta \log \pi_\theta(a|s) \cdot G \,\big]$$

**Decode it piece by piece:**
- `∇ log π(a|s)` — *"the direction in parameter space that makes action `a` **more likely** in state `s`."*
- `G` — the return you actually got after doing it.
- Multiply → **"make the actions that led to high return more likely; make the ones that led to low return
  less likely."**

⭐ **That's it. That's the whole idea, and it's exactly how you'd train a dog.** Try stuff. Whatever preceded
a good outcome, do more of. Whatever preceded a bad one, do less of. The theorem's contribution is proving
that this obvious-sounding rule is *literally the gradient of expected return* — you don't need to
differentiate the environment at all.

**REINFORCE** is this, directly: run an episode, compute returns, apply the update.
- ✅ Simple, unbiased, works with continuous actions.
- ❌ ⚠️ **Catastrophic variance.** `G` is a whole-episode Monte Carlo return (topic 04!), so the gradient
  estimate is enormously noisy. **REINFORCE technically works and practically barely does.**

---

## 3. Fixing the variance (this is where the real ideas are)

### 3.1 Baselines ⭐
Suppose every action in a game yields return between +100 and +102. REINFORCE makes **all** of them more
likely (all `G` are positive!), just by different amounts. The *signal* — which action was actually better —
is drowned in a huge common offset.

**The fix: subtract a baseline `b(s)`** — typically `V(s)`:
$$\nabla J = \mathbb{E}\big[\nabla \log \pi(a|s) \cdot \big(G - V(s)\big)\big]$$

**And look what `G − V(s)` is: the advantage** (topic 02, §2!) — *"was this action better or worse than what
I normally do here?"*

- Better than average → **positive** → make it more likely.
- Worse than average → **negative** → **make it less likely.**

**Now you have a signed, centred signal instead of "everything is good, some more than others."** Variance
plummets — and crucially, **subtracting a baseline that doesn't depend on the action doesn't change the
gradient in expectation.** ⭐ **Free variance reduction. No bias. This is one of the most elegant results in
RL.**

### 3.2 Actor-Critic ⭐
The second big idea: `G` is still a high-variance Monte Carlo return. **Replace it with a TD estimate**
(topic 04!). But that needs a value function — so **learn one alongside the policy.** Two networks:

- ⭐ **The Actor** — the policy `π_θ`. **Decides what to do.**
- ⭐ **The Critic** — the value function `V_w`. **Judges how good it was.**

```
   state ──► ACTOR  ──► action ──► environment ──► reward, next state
                │                                       │
                │         ┌─────── CRITIC ◄─────────────┘
                │         │  estimates V(s), computes the advantage
                └─────────┘  "that was better/worse than expected"
```
The critic computes the **TD error** — `δ = r + γV(s') − V(s)` — which is an unbiased estimate of the
advantage, and **that** drives the actor's update.

> ⭐ **Look what this is: generalized policy iteration** (topic 03!). The critic **evaluates**; the actor
> **improves**. **The same skeleton as DP and Q-learning, wearing a third costume.** If you noticed that
> unprompted, you understand RL's architecture.
>
> **And the trade:** TD's bias for MC's variance — **the bias–variance dial from topic 04**, appearing for
> the third time.

### 3.3 GAE — the dial made explicit
**Generalized Advantage Estimation** does exactly what topic 04's TD(λ) did, but for advantages: it
**averages over all n-step advantage estimates with a decay `λ`.**
- `λ = 0` → pure TD (low variance, biased). `λ = 1` → pure Monte Carlo (unbiased, high variance).
- **`λ ≈ 0.95` is the standard sweet spot.**

**GAE is used in PPO, and therefore in RLHF.** ⭐ **It is topic 04's `λ` dial, and you already understand
it.**

### 3.4 Entropy bonus
Add `+ β·H(π)` (the policy's entropy) to the objective — **a reward for staying uncertain.** It stops the
policy collapsing prematurely to one deterministic action and dying. **The exploration knob for policy
methods** (topic 09), and it reappears in RLHF.

---

## 4. On-policy: the cost you pay

⚠️ **Policy gradients are fundamentally on-policy** (topic 05). The theorem's expectation is over **your
current policy's** trajectories. Update `θ` and all your collected data is now **from a different policy** —
technically invalid.

**The brutal consequence:** ⭐ **you must throw away your data after (roughly) every update.** No replay
buffer. No reusing old experience. Compare DQN, which squeezes every transition dozens of times.

**This makes policy gradients dramatically less sample-efficient than DQN** — and it's *the* problem PPO
(topic 08) exists to soften.

---

## 5. The family tree

- **REINFORCE** — the pure thing. High variance.
- **A2C / A3C** — actor-critic + parallel environments (many actors gathering data at once, which itself
  decorrelates samples — a different solution to topic 06's problem!).
- **TRPO → PPO** — constrain how far the policy moves per update (topic 08). **The workhorses.**
- **DDPG / TD3 / SAC** — ⭐ the clever hybrids: **off-policy** actor-critic for continuous control. They get
  the replay buffer *back* by making the actor **deterministic** and having the critic differentiate through
  it (`∇_a Q(s,a)` tells the actor which direction to move its action). **SAC** adds maximum-entropy RL and
  is the go-to for continuous control.

---

## 6. Code

```python
# REINFORCE with a baseline → actor-critic. The whole family, compressed.
import torch, torch.nn as nn

actor  = nn.Sequential(nn.Linear(obs, 64), nn.Tanh(), nn.Linear(64, n_actions))  # → logits
critic = nn.Sequential(nn.Linear(obs, 64), nn.Tanh(), nn.Linear(64, 1))          # → V(s)

def act(s):
    dist = torch.distributions.Categorical(logits=actor(s))
    a = dist.sample()                       # ⭐ stochastic BY CONSTRUCTION → exploration is free
    return a, dist.log_prob(a), dist.entropy()

# --- after collecting a batch of transitions with the CURRENT policy ---
values     = critic(states).squeeze()
returns    = compute_returns(rewards, dones, GAMMA)          # or GAE (§3.3)
advantages = returns - values.detach()                       # ⭐ THE BASELINE: G − V(s)
advantages = (advantages - advantages.mean()) / (advantages.std() + 1e-8)   # normalize: more variance reduction

# ACTOR loss: ∇ log π(a|s) · A     (the minus sign = gradient ASCENT on return)
actor_loss = -(log_probs * advantages).mean() - 0.01 * entropy.mean()   # + entropy bonus (§3.4)

# CRITIC loss: just regression toward the returns (ML topic 03!)
critic_loss = nn.functional.mse_loss(values, returns)

(actor_loss + 0.5 * critic_loss).backward()
opt.step()

# ⚠️ NOW THROW THE DATA AWAY. It came from the old policy. (§4 — and this is PPO's whole motivation.)
```

---

## 7. Key Takeaways

- **Value methods die on `argmax_a`:** ⚠️ **continuous actions can't be enumerated**, and ⚠️ **deterministic
  policies are wrong when the optimum is stochastic** (bluffing, rock-paper-scissors).
- ⭐ **So parameterize the policy directly.** `π_θ(a|s)` outputs a **distribution** — a softmax (discrete) or
  a **Gaussian's mean and std** (continuous, which solves the infinite-actions problem outright). **Stochastic
  by construction ⇒ exploration is built in.**
- ⭐ **The policy gradient theorem** — `∇J = E[∇log π(a|s) · G]` — means **"make actions that led to high
  return more likely."** *Exactly how you'd train a dog*, and it needs no gradient through the environment.
  **REINFORCE** does this directly and drowns in **variance**.
- ⭐ **Baselines:** subtract `V(s)` → the signal becomes the **advantage** `G − V(s)` (topic 02): *"better or
  worse than my average?"* — a **signed, centred** signal instead of "everything is positive." **Free
  variance reduction with no bias — one of RL's most elegant results.**
- ⭐ **Actor-Critic:** the **actor** decides, the **critic** judges (via the TD error). **This is generalized
  policy iteration again** (topic 03) — the same skeleton as DP and Q-learning. **GAE** is topic 04's **`λ`
  dial** applied to advantages (λ≈0.95); **entropy bonus** keeps the policy from collapsing.
- ⚠️ **Policy gradients are on-policy → you must discard data after each update.** **No replay buffer**,
  hence far less sample-efficient than DQN. **That single cost is what PPO exists to soften.**
- **The family:** REINFORCE → A2C/A3C → **TRPO/PPO** (workhorses) · **DDPG/TD3/SAC** (off-policy continuous
  control — they win the replay buffer back).

---

## 8. Check Your Understanding

1. Give the two hard reasons `argmax_a Q(s,a)` fails. Why doesn't discretizing fix the first?
2. When is a **stochastic** policy genuinely optimal? Give two examples.
3. How does a policy network handle continuous actions? Why does that dissolve the problem entirely?
4. **State the policy gradient theorem in words.** Why is the dog-training analogy exact?
5. Why does REINFORCE have such high variance? Which topic-04 concept is `G`?
6. Explain the baseline problem with the "+100 to +102" example. What does `G − V(s)` become, and why is
   *signed* feedback so much better?
7. Why is subtracting a baseline "free"? What's the remarkable property?
8. Describe actor and critic. ⭐ **Which topic-03 skeleton is this, and what plays each role?**
9. What does GAE's `λ` control? Where have you met this exact dial before?
10. What does the entropy bonus prevent?
11. ⚠️ **Why must policy gradients throw their data away?** What does that cost you versus DQN, and which
    algorithm exists to soften it?
12. How do DDPG/SAC get the replay buffer back?

**Try it hands-on:**
- Implement **REINFORCE** on CartPole. It'll work — barely, and with huge run-to-run variance. **Then add
  the baseline.** Watch the learning curve go from jagged chaos to something smooth. ⭐ **That single change
  is the most satisfying before/after in this track.**
- Add the entropy bonus, then remove it and watch the policy collapse to one action and stop improving.
- Karpathy's *Pong from Pixels* is 130 lines of REINFORCE and remains the best way to feel this algorithm.

---

### What's next
→ **08 · PPO & Modern Methods** — the algorithm you'd actually use, and the one behind RLHF. It's a fix for
exactly the problem §4 just described.

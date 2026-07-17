# 03 · Dynamic Programming & Model-Based RL

> **Read top to bottom.** Topic 02 gave you the Bellman equation. This note solves it **exactly** — in the
> lucky case where you **know the rules** (`P` and `R`). That case is rare in practice, so why bother? Because
> **DP is the ideal that every later algorithm is imitating.** Understand it and Q-learning stops being magic.

---

## 1. The setting: you know the rules

**Dynamic Programming** assumes you have a **perfect model** of the MDP — you know `P(s'|s,a)` and `R(s,a)`
for everything. No trial and error needed: you can **compute** the answer by reasoning ahead.

**When is this real?** Board games (you know chess's rules), inventory/queueing problems, grid worlds,
anything with known physics you can simulate exactly.

**When isn't it?** Almost everything else — you don't have `P` for "how does a customer respond to this
recommendation?" That's why topics 04+ exist.

> **Read this note as the *reference solution*.** Every model-free algorithm later is trying to approximate
> what DP does exactly, using samples instead of a model.

---

## 2. Policy Evaluation: how good is this policy?

**Question:** given a policy `π`, what is `V^π(s)` for every state?

**The method — just apply Bellman repeatedly.** Start with a guess (zeros). Then sweep through every state
and update it using the Bellman equation:
$$V(s) \leftarrow \sum_a \pi(a|s) \sum_{s'} P(s'|s,a)\big[\,r + \gamma V(s')\,\big]$$

**In plain English:** *"the new value of `s` = average over the actions my policy might take, of (the reward
I'd get + the discounted value of where I'd land)."* Sweep, sweep, sweep — and it **provably converges** to
the true `V^π`.

**Why does this work?** ⭐ **This is bootstrapping from topic 02, made concrete.** You use your current
(wrong!) estimates of `V(s')` to improve your estimate of `V(s)`. That sounds circular — but each sweep
injects one step of *real* reward information, so the estimates get less wrong every pass. **Value seeps
backwards from the rewards**, exactly as you watched in topic 02's exercise.

---

## 3. Policy Improvement: make it better

Now you know how good `π` is. **How do you get a better policy?**

Beautifully simple: **act greedily with respect to the values you just computed.**
$$\pi'(s) = \arg\max_a \sum_{s'} P(s'|s,a)\big[\,r + \gamma V^\pi(s')\,\big] \;=\; \arg\max_a Q^\pi(s,a)$$

**In words: in each state, pick the action that leads to the highest-value outcome.**

**The Policy Improvement Theorem** guarantees this: the greedy policy `π'` is **at least as good as `π`,
everywhere.** Never worse. That guarantee is what makes the whole scheme work.

---

## 4. The two algorithms

### 4.1 Policy Iteration — alternate
```
   π₀ ──evaluate──► V^π₀ ──improve──► π₁ ──evaluate──► V^π₁ ──improve──► π₂ ──► ... ──► π*
```
Evaluate the policy fully, improve it, repeat. **Converges to the optimal policy `π*` in surprisingly few
iterations** — policies improve fast even when values converge slowly.

⭐ **This alternating dance — "evaluate how good my current behaviour is, then act greedily on that
estimate" — is called *generalized policy iteration*, and it is the skeleton of essentially every RL
algorithm in this track.** Q-learning does it. Actor-critic does it (the "critic" evaluates, the "actor"
improves). Even RLHF does it. **If you take one structural idea from this note, take that one.**

### 4.2 Value Iteration — merge the steps
Policy iteration's evaluation step is wasteful — why converge `V` fully for a policy you're about to throw
away? **Value iteration** does **one** sweep of evaluation with a `max` baked in, and skips the explicit
policy entirely:
$$V(s) \leftarrow \max_a \sum_{s'} P(s'|s,a)\big[\,r + \gamma V(s')\,\big]$$

**That's just the Bellman *optimality* equation (topic 02, §3.1) turned into an update rule.** Sweep until
`V` stops changing → that's `V*` → read off the policy with one final `argmax`. **Simpler, and usually
faster.**

---

## 5. Why DP doesn't scale (and what that tells you)

Three fatal problems — **and each one is precisely what a later topic fixes:**

1. ⚠️ **You need the model.** You almost never have `P`. → **Topic 04: sample instead of computing the
   expectation.**
2. ⚠️ **You must sweep *every* state.** Backgammon has ~10²⁰ states; Go has ~10¹⁷⁰. **You cannot enumerate
   them.** → **Topic 06: approximate `V`/`Q` with a neural network instead of a table.**
3. ⚠️ **The curse of dimensionality** (ML topic 06!) — states grow exponentially with variables. A robot with
   10 continuous joints has infinitely many states.

> **So the map clicks into place:** DP is what you'd do with infinite knowledge and infinite compute.
> **Model-free RL replaces "compute the expectation over `P`" with "average over samples."** Deep RL replaces
> "a table over all states" with "a neural network." **Everything after this note is a workaround for one of
> those three problems.**

---

## 6. Model-Based RL: learn the model, then plan

DP needs a model. What if you **learn** one from experience, then use DP-style planning on it?

**The loop:**
```
   act in the real world → collect (s, a, r, s') → fit a model P̂, R̂
        → PLAN inside the learned model (imagined rollouts) → improve the policy → act again
```

**The payoff: sample efficiency.** Real experience is expensive (a real robot, a real user); imagined
experience is nearly free. Model-based methods can be **orders of magnitude more sample-efficient** than
model-free — the single biggest weakness of RL (topic 01, §5) is exactly what they attack.

**Dyna-Q** is the classic, and it's elegantly simple: do normal Q-learning on real experience, *and* use the
learned model to generate fake experience and do extra Q-learning updates on that too. **Real steps and
imagined steps use the same update.**

⚠️ **The catch — and it's serious: model bias.** If the learned model is wrong, the agent **plans
brilliantly against a fantasy.** It exploits the model's errors, finding actions that are great in the
imagined world and useless in the real one. This is *the* central difficulty of model-based RL, and it's why
model-free methods stayed dominant despite being wasteful.

**The landmarks worth knowing:**
- **AlphaZero** — a *given* perfect model (the rules of Go/chess) + Monte Carlo Tree Search planning +
  a learned value/policy network. Superhuman, from self-play.
- ⭐ **MuZero** — the stunner: it **learns its own model** and plans with it, **without being told the
  rules.** And crucially, it doesn't learn to predict *pixels* — it learns a latent model that predicts only
  what matters for *value and policy*. **It learns to imagine only the parts of the world it needs.**

---

## 7. Code

```python
# Value iteration — the Bellman optimality equation as a loop. The reference solution.
import numpy as np

def value_iteration(P, R, gamma=0.9, theta=1e-6):
    """P[s][a] -> list of (prob, next_state, reward). Requires KNOWING the model."""
    V = np.zeros(len(P))
    while True:
        delta = 0
        for s in range(len(P)):
            v_old = V[s]
            # V(s) ← max_a Σ_s' P(s'|s,a)[ r + γ V(s') ]   ← Bellman optimality (topic 02)
            V[s] = max(
                sum(p * (r + gamma * V[s2]) for (p, s2, r) in P[s][a])
                for a in range(len(P[s]))
            )
            delta = max(delta, abs(v_old - V[s]))
        if delta < theta:              # values stopped moving → this is V*
            break

    # Read off the optimal policy with one final argmax — free, once you have V*
    policy = [
        int(np.argmax([sum(p * (r + gamma * V[s2]) for (p, s2, r) in P[s][a])
                       for a in range(len(P[s]))]))
        for s in range(len(P))
    ]
    return V, policy

# Try it on Gymnasium's FrozenLake, which exposes its model as env.unwrapped.P:
# import gymnasium as gym
# env = gym.make("FrozenLake-v1", is_slippery=True)
# V, pi = value_iteration(env.unwrapped.P)   # solved EXACTLY, with zero trial and error.
```

---

## 8. Key Takeaways

- **DP solves the Bellman equation exactly — but only when you know the model (`P`, `R`).** Read it as the
  **reference solution** every later algorithm imitates.
- **Policy evaluation** = apply Bellman repeatedly until `V^π` converges. It works by **bootstrapping** —
  using your own wrong estimates to get less wrong, as reward seeps backwards.
- **Policy improvement** = act greedily w.r.t. those values. The **Policy Improvement Theorem** guarantees
  the result is never worse.
- ⭐ **Generalized policy iteration — "evaluate, then act greedily on the estimate, repeat" — is the skeleton
  of nearly every RL algorithm** (Q-learning, actor-critic, even RLHF). **The most transferable idea here.**
- **Value iteration** merges the two steps by baking the `max` into a single sweep — it's the Bellman
  optimality equation as an update rule. Simpler and usually faster.
- ⚠️ **DP fails for three reasons, and each defines a later topic:** no model (→ sampling, topic 04) · can't
  enumerate 10¹⁷⁰ states (→ neural approximation, topic 06) · curse of dimensionality.
- **Model-based RL** learns `P̂` and plans inside it → **big sample-efficiency wins** (RL's worst weakness).
  ⚠️ **But model bias means the agent plans brilliantly against a fantasy.** **AlphaZero** = given model +
  search; ⭐ **MuZero** = *learns* its model — and only the parts that matter for value/policy.

---

## 9. Check Your Understanding

1. What does DP assume that model-free RL doesn't? When is that assumption actually satisfied?
2. Explain policy evaluation. What does "bootstrapping" mean here, and why isn't it circular?
3. What is policy improvement, and what does the Policy Improvement Theorem guarantee?
4. ⭐ Describe generalized policy iteration. Name three later algorithms that follow this skeleton.
5. How does value iteration differ from policy iteration? Which Bellman equation is it?
6. Give the three reasons DP doesn't scale, and name the topic that fixes each.
7. What's the core promise of model-based RL, and which fundamental RL weakness does it attack?
8. Explain model bias. Why does it make model-based RL hard, and why did model-free stay dominant?
9. What's the difference between AlphaZero and MuZero? Why is MuZero's latent model such a clever idea?

**Try it hands-on:**
- Run value iteration on **FrozenLake** (Gymnasium exposes the model via `env.unwrapped.P`). You'll solve it
  **exactly, in milliseconds, with zero trial and error.** Keep that result — in topic 05 you'll solve the
  *same* problem with Q-learning and thousands of episodes, and **the comparison is the whole lesson about
  what knowing the model buys you.**
- Print `V` after each sweep and watch value propagate backwards from the goal. Same seep as topic 02.
- Implement **Dyna-Q** on FrozenLake: after each real step, do 10 extra updates on imagined experience from
  your learned model. Watch it learn in far fewer real steps.

---

### What's next
→ **04 · Monte Carlo & Temporal Difference Learning** — throwing away the model and learning purely from
experience. This is where RL actually begins, and where you meet its one big original idea.

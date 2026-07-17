# 05 · Q-Learning & SARSA

> **Read top to bottom.** Topic 04 taught TD for **prediction** ("how good is this state?"). This note uses
> it for **control** ("what should I *do*?") — which is the actual goal. You'll meet the two classic
> algorithms and the **on-policy / off-policy** distinction that organizes the entire field. **Q-learning is
> the most famous algorithm in RL**, and it's about six lines of code.

---

## 1. From prediction to control

Topic 04 learned `V(s)`. But `V` alone **can't tell you what to do** — to act greedily on `V` you'd need to
know where each action leads, which needs the model you don't have.

⭐ **So learn `Q(s,a)` instead** (topic 02, §2 promised this): *"how good is taking action `a` in state
`s`?"* Then acting is trivial and model-free:
$$\pi(s) = \arg\max_a Q(s,a)$$
**No model. No planning. Just look up the row and take the biggest number.** That's why `Q` is the star.

**The plan — and note it's exactly generalized policy iteration from topic 03:** use TD to estimate `Q`
(evaluate), act greedily on it (improve), repeat. **The DP skeleton, running on samples.**

**And we need exploration** (topic 01): a purely greedy agent never tries alternatives, so it never learns
they're better. **ε-greedy**: mostly take `argmax`, sometimes act randomly.

---

## 2. SARSA — on-policy control

The name **is** the update: it uses the tuple **(S, A, R, S', A')**.

$$Q(s,a) \leftarrow Q(s,a) + \alpha\big[\, r + \gamma Q(s', \mathbf{a'}) - Q(s,a) \,\big]$$

**Read the target carefully:** `a'` is **the action the agent actually took next** — sampled from its own
ε-greedy policy, exploration and all.

**So SARSA learns the value of the policy it's actually following**, including its own mistakes. That's what
**on-policy** means: *you evaluate and improve the same policy you're using to act.*

---

## 3. Q-Learning — off-policy control ⭐

One character changes, and it changes everything:

$$Q(s,a) \leftarrow Q(s,a) + \alpha\big[\, r + \gamma \max_{a'} Q(s', a') - Q(s,a) \,\big]$$

**`Q(s', a')` became `max_{a'} Q(s', a')`.**

**What that means:** instead of using the action you *actually took* next, use the **best** action available
next — **regardless of what you actually did.**

⭐ **The consequence is remarkable: Q-learning learns the *optimal* policy while following a *different*,
exploratory one.** It can behave randomly, badly, or from someone else's recorded data, and *still* converge
to `Q*`. That's **off-policy** learning:
- **Behaviour policy** — what you use to act (ε-greedy, exploring).
- **Target policy** — what you're learning about (greedy, optimal).
- **Off-policy = these are different.**

**And that `max` is literally the Bellman optimality equation from topic 02, §3.1**, turned into a sampled
update. Q-learning is *"Bellman optimality + TD."* That's the whole algorithm.

**Why off-policy matters enormously:**
- **Learn from any data** — old experience, another agent's, human demonstrations. → ⭐ **This is what makes
  the replay buffer possible, which is what makes DQN possible** (topic 06).
- **Explore freely** without corrupting what you learn.
- **Sample efficiency** — reuse each transition many times.

---

## 4. The Cliff Walking difference (the classic illustration)

The canonical example, and it's genuinely illuminating. A grid: walk from start to goal. Along the edge runs
a **cliff** — step in and you get −100 and restart. The short path hugs the cliff; the safe path detours.

**What they learn:**
- ⭐ **Q-learning learns the *optimal* path — right along the cliff edge.** Its `max` target assumes it will
  behave perfectly afterwards, so the cliff-edge path looks great.
- ⭐ **SARSA learns the *safe* path — a detour.** Its target uses the action it *actually* takes, which is
  ε-greedy — so it knows that **sometimes it will randomly step off the cliff.** It accounts for its own
  exploration and routes around the danger.

**And the punchline:** while training with exploration, **SARSA earns more reward** — because Q-learning
keeps falling off the cliff it "optimally" walks beside.

> **The lesson to keep:** **Q-learning learns what's optimal *if you act perfectly*. SARSA learns what's good
> *given that you're the one acting*, mistakes included.** If exploration is dangerous (real robots, real
> money), **on-policy's caution is a feature, not a bug.**

---

## 5. Practical matters

- **α (learning rate)** — how big a step per update. Too high → unstable; too low → slow.
- **γ (discount)** — the planning horizon (topic 01).
- **ε (exploration)** — **decay it**: explore hard early, exploit later. `ε: 1.0 → 0.01` is typical.
- **Initialization** — ⭐ **optimistic initialization** is a neat trick: start `Q` high everywhere, so
  untried actions look attractive and the agent explores them naturally. **Exploration for free, via a
  well-chosen prior.**
- **Convergence** — tabular Q-learning **provably converges to `Q*`** given enough visits to every
  state-action pair and a decaying α. *(That guarantee dies the moment you add a neural network — topic 06.)*
- ⚠️ **The fatal limitation: the table.** `Q` is a table of size |S| × |A|. Chess: 10⁴⁷ rows. Continuous
  states: infinite rows. **You cannot tabulate the real world** — which is exactly what topic 06 fixes.
- ⚠️ **Maximization bias** — that `max` systematically **overestimates** `Q` (taking the max of noisy
  estimates is biased upward). Real problem; **Double Q-learning** is the fix, and it returns as **Double
  DQN** in topic 06.

---

## 6. Code — the most famous algorithm in RL

```python
# Tabular Q-learning. Genuinely this short. It solves FrozenLake, Taxi, Cliff Walking.
import gymnasium as gym
import numpy as np

env = gym.make("FrozenLake-v1", is_slippery=False)
Q = np.zeros((env.observation_space.n, env.action_space.n))   # the table

ALPHA, GAMMA = 0.1, 0.99
epsilon, EPS_MIN, EPS_DECAY = 1.0, 0.01, 0.9995

for episode in range(10000):
    s, _ = env.reset()
    done = False
    while not done:
        # --- ε-greedy: the BEHAVIOUR policy (exploratory) ---
        if np.random.rand() < epsilon:
            a = env.action_space.sample()
        else:
            a = int(np.argmax(Q[s]))

        s2, r, term, trunc, _ = env.step(a)

        # --- the update: Bellman optimality + TD ---
        td_target = r + GAMMA * np.max(Q[s2]) * (not term)   # ⭐ max → learns the OPTIMAL policy
        Q[s, a] += ALPHA * (td_target - Q[s, a])             #    regardless of how we behaved

        s, done = s2, term or trunc

    epsilon = max(EPS_MIN, epsilon * EPS_DECAY)              # explore early, exploit later

policy = np.argmax(Q, axis=1)   # the learned policy: just an argmax over the table

# --- SARSA is ONE LINE different: ---
#   a2 = eps_greedy(Q, s2)                                  # the action we'll ACTUALLY take
#   td_target = r + GAMMA * Q[s2, a2] * (not term)          # on-policy → learns the SAFE path
```

---

## 7. Key Takeaways

- ⭐ **Learn `Q(s,a)`, not `V(s)`** — then `π(s) = argmax_a Q(s,a)` is **model-free and trivial.** The plan is
  **generalized policy iteration** (topic 03) running on TD samples.
- **SARSA (on-policy):** target uses `Q(s', a')` — **the action actually taken.** It learns the value of the
  policy it's really following, **exploration and mistakes included.**
- ⭐ **Q-learning (off-policy):** target uses `max_a' Q(s', a')` — **the best action available.** It **learns
  the optimal policy while following an exploratory one.** It is literally **Bellman optimality + TD.**
- **Off-policy is why RL scales:** learn from old data, other agents, or demonstrations → ⭐ **this is what
  makes the replay buffer, and therefore DQN, possible.**
- ⭐ **Cliff Walking:** **Q-learning walks the cliff edge** (optimal *if you act perfectly*); **SARSA detours**
  (it knows *it* will sometimes explore off the edge). **SARSA earns more reward during training.** *If
  exploration is dangerous, on-policy caution is a feature.*
- **Practical:** decay `ε` · **optimistic initialization** buys exploration for free · tabular Q-learning
  **provably converges** (a guarantee that **dies** with neural nets) · ⚠️ **maximization bias** from the
  `max` (→ Double Q-learning) · ⚠️ **and the table can't scale** — which is topic 06.

---

## 8. Check Your Understanding

1. Why learn `Q` rather than `V`? What does `Q` let you do without a model?
2. Write both update rules. **What is the single difference**, and why does it matter so much?
3. Define behaviour policy and target policy. What makes an algorithm off-policy?
4. Explain the remarkable claim: "Q-learning learns the optimal policy while behaving sub-optimally." How?
5. Which Bellman equation is Q-learning's target? What is Q-learning in one phrase?
6. Give three things off-policy learning enables. Which one unlocks DQN?
7. **Cliff Walking:** which path does each learn, and *why*? Which earns more reward during training?
8. When is SARSA's caution genuinely the right choice?
9. What is optimistic initialization and why is it elegant?
10. What is maximization bias, where does it come from, and what fixes it?
11. What's the fatal limitation of tabular methods? Give two concrete examples.

**Try it hands-on:**
- Run the Q-learning code on FrozenLake. Then **compare against your topic-03 value-iteration solution of
  the same environment.** DP got it exactly, instantly, *knowing the model*. Q-learning got there in 10,000
  episodes of trial and error, *knowing nothing*. ⭐ **That comparison is the single best lesson in this
  track about what a model buys you.**
- Implement SARSA (one line different) and run both on **CliffWalking-v0**. Plot the learned paths and the
  reward-per-episode curves. **Watching Q-learning walk the edge and fall off while SARSA safely detours is
  the moment on-policy vs off-policy stops being jargon.**
- Set `epsilon = 0` (no exploration) and watch Q-learning fail to find the goal at all. Exploration isn't
  optional.

---

### What's next
→ **06 · Deep Q-Networks (DQN)** — replace the table with a neural network, and RL suddenly plays Atari from
raw pixels. Plus the two tricks that stopped it from exploding.

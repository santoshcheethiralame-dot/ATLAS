# 06 · Deep Q-Networks (DQN)

> **Read top to bottom.** Topic 05 ended on a wall: **the table can't scale.** This note knocks it down by
> replacing the table with a neural network — and the result was the 2013/2015 paper that **started deep
> RL**: one agent learning to play dozens of Atari games from **raw pixels**. It's also a great story about
> *why naive ideas fail* and what two clever tricks fixed them.

---

## 1. The wall: you cannot tabulate the world

Tabular Q-learning stores one number per `(state, action)`. For Atari:
- The state is a screen: **210 × 160 pixels × 128 colours.** The number of possible screens is
  astronomically larger than the number of atoms in the universe.
- **You will never visit the same state twice.** A table is not just too big — it's *useless*, because
  lookups always miss.

**And notice the deeper problem: a table cannot generalize.** It has no notion that two *similar* screens
should have similar values. Move one pixel and it's a completely unrelated row.

⭐ **The fix — and it's the whole idea of deep RL:** replace the table with a **function approximator**:
$$Q(s,a) \;\approx\; Q(s, a; \theta) \quad \text{— a neural network with weights } \theta$$

Now **similar states produce similar values automatically** (that's what a network *does* — DL topic 01's
feature learning). The agent can play a screen it has never seen and still act sensibly. **Generalization
replaces enumeration.**

**The architecture (elegantly practical):** input = the screen; output = **one Q-value per action, all at
once**. One forward pass gives you the whole row of the table you no longer have.

---

## 2. Making it learn: RL as supervised learning

Here's the trick that connects everything you know. Rearrange the Q-learning update (topic 05) into a
**loss**:

$$L(\theta) = \Big(\underbrace{r + \gamma \max_{a'} Q(s',a';\theta)}_{\text{the target — what we want}} \;-\; \underbrace{Q(s,a;\theta)}_{\text{the prediction}}\Big)^2$$

**Look at what that is: mean squared error** (ML topic 03!). ⭐ **RL just became supervised regression** —
you have a prediction, you have a target, minimize the squared difference with gradient descent (DL topic
02). Everything you learned about training networks applies.

**Except for one enormous problem, and it's the heart of this note:**

> ⚠️ **The target depends on the network you're training.** In supervised learning your labels are fixed.
> Here, every gradient step changes `θ` — which changes `Q(s',a';θ)` — which **changes the target you were
> chasing.** You are **chasing your own tail.**

That instability, plus a second one, made naive "Q-learning + neural net" fail for years. Two fixes cracked
it.

---

## 3. Fix 1: Experience Replay ⭐

**The problem it solves:** consecutive experiences are **highly correlated** — frame 1 looks like frame 2
looks like frame 3. But SGD assumes **i.i.d.** samples (ML topic 03). Training on a correlated stream makes
gradients wildly biased toward whatever's happening *right now*, and the network **catastrophically
forgets** what it learned five minutes ago.

**The fix:** don't learn from experience as it arrives. **Store it and sample randomly.**
```
   act → store (s, a, r, s', done) in a big REPLAY BUFFER (e.g. 1M transitions)
        → sample a RANDOM MINIBATCH of 32 from the buffer → gradient step
```

**What this buys you — three things:**
1. **Decorrelates** the samples → the i.i.d. assumption roughly holds again → stable gradients.
2. ⭐ **Sample efficiency** — each transition gets reused *many times* instead of once. Enormous in a field
   defined by sample-inefficiency (topic 01, §5).
3. **Smooths the data distribution** — you train on a mix of old and new behaviour, so no forgetting.

> ⭐ **And here's the payoff from topic 05: this ONLY works because Q-learning is off-policy.** The buffer is
> full of actions taken by *old, worse* policies. An on-policy method (SARSA) **couldn't touch it** — it
> requires data from the *current* policy. **Off-policy isn't a technicality; it's the licence to have a
> replay buffer, and the replay buffer is what made deep RL work.**

*(Refinement: **Prioritized Experience Replay** samples surprising transitions — high TD error — more often.
Learn most from what you're most wrong about.)*

---

## 4. Fix 2: Target Network ⭐

**The problem it solves:** the moving-target problem from §2.

**The fix — almost absurdly simple:** keep **two** copies of the network.
- `Q(θ)` — the **online** network. Trained every step.
- `Q(θ⁻)` — the **target** network. A **frozen snapshot**, used *only* to compute targets. Copy `θ → θ⁻`
  every ~10,000 steps.

$$L(\theta) = \Big(r + \gamma \max_{a'} Q(s',a'; \boldsymbol{\theta^-}) - Q(s,a;\theta)\Big)^2$$

**Now the target holds still between refreshes.** You're chasing a stationary goal for 10,000 steps, then
the goal jumps once, then you chase again. **It converts a feedback loop into an approximation of ordinary
supervised learning** — and it's the difference between diverging and working.

*(Variant: **Polyak/soft updates** — nudge `θ⁻ ← τθ + (1−τ)θ⁻` slightly every step instead of a hard copy.)*

---

## 5. The rest of the recipe (the details that actually mattered)

Reproducing DQN taught the field that the "tricks" are the algorithm:
- **Frame stacking** — ⭐ stack the **last 4 frames** as the state. **This is topic 02's Markov property, made
  practical:** one frame can't show velocity, so it isn't Markov. Four can.
- **Preprocessing** — grayscale, downscale to 84×84, **clip rewards to [−1, +1]** (so one shared
  hyperparameter set works across games with wildly different score scales).
- **Frame skipping** — repeat each action for 4 frames. 4× cheaper, and barely hurts.
- **ε decay** — 1.0 → 0.1 over a million frames.
- **Huber loss** — less sensitive to outlier TD errors than MSE.

**The famous improvements** (all combined and ablated in **Rainbow**, which showed they stack):
- ⭐ **Double DQN** — fixes **maximization bias** (topic 05!): use the **online** net to *choose* the best
  next action, the **target** net to *evaluate* it. Decoupling selection from evaluation removes the
  systematic overestimation. **A one-line change; a real improvement.**
- **Dueling DQN** — split the network into `V(s)` and `A(s,a)` streams (topic 02's advantage function!),
  then recombine. Helps when the action barely matters — the net can learn a state is bad without learning
  it for every action separately.
- **Prioritized replay** (§3), **noisy nets** (learned exploration), **distributional RL** (predict the
  *distribution* of returns, not just the mean).

---

## 6. The honest limits

- ⚠️ **Discrete actions only.** That `max_a` requires enumerating actions. **A robot arm with continuous
  torques has infinitely many — you cannot take the max.** ⭐ **This is exactly why topics 07–08 exist.**
- ⚠️ **The convergence guarantee is gone.** Tabular Q-learning provably converges (topic 05). Add function
  approximation + bootstrapping + off-policy and you get the **"deadly triad"** — the combination can
  **diverge**, and there's no general guarantee. DQN works *in practice*, not *in theory*.
- ⚠️ **Sample-hungry** — ~200 million frames (weeks of game time) for human-level Atari. A human takes
  minutes.
- ⚠️ **Hyperparameter- and seed-sensitive** (topic 01, §5).

---

## 7. Code

```python
# DQN's core loop. The two fixes are the two commented lines.
import torch, torch.nn as nn, random
from collections import deque

q_net      = nn.Sequential(nn.Linear(obs_dim, 128), nn.ReLU(), nn.Linear(128, n_actions))
target_net = copy.deepcopy(q_net)                  # ⭐ FIX 2: a frozen copy for targets
opt        = torch.optim.Adam(q_net.parameters(), lr=1e-4)
buffer     = deque(maxlen=100_000)                 # ⭐ FIX 1: the replay buffer

for step in range(500_000):
    # --- act (ε-greedy) and STORE, don't learn yet ---
    a = env.action_space.sample() if random.random() < eps else int(q_net(s).argmax())
    s2, r, term, trunc, _ = env.step(a)
    buffer.append((s, a, r, s2, term))              # ← only possible because Q-learning is OFF-POLICY
    s = s2 if not (term or trunc) else env.reset()[0]

    # --- learn from a RANDOM minibatch (decorrelated, reused, i.i.d.-ish) ---
    if len(buffer) > 1000:
        S, A, R, S2, D = sample_batch(buffer, 32)
        with torch.no_grad():
            # Vanilla DQN:  target uses the frozen net for BOTH choosing and evaluating
            # ⭐ DOUBLE DQN: online net CHOOSES the action, target net EVALUATES it
            best_a = q_net(S2).argmax(1, keepdim=True)               # choose  (online)
            next_q = target_net(S2).gather(1, best_a).squeeze()      # evaluate (frozen)
            y = R + GAMMA * next_q * (~D)                            # a STATIONARY target
        pred = q_net(S).gather(1, A.unsqueeze(1)).squeeze()
        loss = nn.functional.smooth_l1_loss(pred, y)                 # Huber
        opt.zero_grad(); loss.backward(); opt.step()

    if step % 10_000 == 0:
        target_net.load_state_dict(q_net.state_dict())               # refresh the target
```
**Strip the two fixes out and this diverges.** That's the lesson.

---

## 8. Key Takeaways

- **The table can't scale and can't generalize.** ⭐ **Replace it with a neural network** `Q(s,a;θ)` →
  **similar states get similar values automatically.** Generalization replaces enumeration. One forward pass
  outputs all actions' Q-values.
- ⭐ **RL becomes supervised regression:** minimize `(target − prediction)²`. **Except the target depends on
  the network you're training — you chase your own tail.**
- ⭐ **Fix 1 — Experience Replay:** store transitions, **sample random minibatches**. Buys **decorrelation**
  (SGD needs i.i.d.), **sample efficiency** (reuse each transition), and **no catastrophic forgetting**.
  **It only works because Q-learning is off-policy** (topic 05) — the buffer is full of old policies' data.
  **Off-policy is the licence to have a replay buffer, and the buffer is what made deep RL work.**
- ⭐ **Fix 2 — Target Network:** a **frozen copy** computes the targets, refreshed every ~10k steps. **Turns
  a moving target into a stationary one** → turns a feedback loop into ordinary supervised learning.
- **The details are the algorithm:** ⭐ **frame stacking (= the Markov property, made practical)**, reward
  clipping, frame skipping, Huber loss. **Double DQN** fixes **maximization bias** (choose with online,
  evaluate with target); **Dueling** splits into `V` + `A`; **Rainbow** combines them all.
- ⚠️ **Limits:** **discrete actions only** (`max_a` can't enumerate continuous ones → **that's why topics
  07–08 exist**) · the **"deadly triad"** (function approximation + bootstrapping + off-policy) means **no
  convergence guarantee** — DQN works in practice, not theory · ~200M frames · seed-sensitive.

---

## 9. Check Your Understanding

1. Why is a Q-table useless for Atari — give **both** reasons (size *and* the deeper one).
2. What does a neural network buy you that a table can't, in one word? Why does that matter?
3. Turn the Q-learning update into a loss. What kind of ML problem has RL become?
4. **State the moving-target problem precisely.** Why doesn't it arise in supervised learning?
5. Explain experience replay. Name the three things it buys.
6. ⭐ **Why is experience replay only possible for an off-policy algorithm?** What would break with SARSA?
7. Explain the target network. How does it make training resemble supervised learning?
8. What is frame stacking, and which topic-02 concept is it implementing?
9. Explain Double DQN. Which topic-05 problem does it fix, and how does decoupling help?
10. Why can't DQN handle a robot arm's continuous torques? Which topics fix that?
11. What is the deadly triad, and what guarantee did we lose?

**Try it hands-on:**
- Run DQN on **CartPole** (it'll solve it in a few minutes). Then **ablate the tricks**: remove the target
  network and watch the loss oscillate or explode. Remove the replay buffer (learn from each step as it
  arrives) and watch it fail to learn at all. ⭐ **Those two experiments teach more than the paper does** —
  you *see* why the fixes exist.
- Compare against your **tabular Q-learning** from topic 05 on the same problem. Same algorithm, different
  representation.
- Use **CleanRL's single-file DQN** as your reference implementation — it's readable and correct, which is
  rarer than it should be in RL.

---

### What's next
→ **07 · Policy Gradients & Actor-Critic** — a completely different approach: skip the value function and
**learn the policy directly.** It's the only thing that works for continuous actions, and it's the family
that leads to PPO and RLHF.

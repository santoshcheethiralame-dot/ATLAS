# 02 · Markov Decision Processes & Bellman Equations

> **Read top to bottom.** This is the formal core of RL. Two things live here: **MDPs** (the language for
> describing any RL problem) and the **Bellman equation** (one recursive idea that *every* algorithm in this
> track is built on). It's the most math-heavy note in the track, and every symbol is explained in words.

---

## 1. The Markov Decision Process

An **MDP** is the standard way to state an RL problem precisely. It's five things:

| Symbol | Name | Plain English |
|---|---|---|
| **S** | states | all the situations that can occur |
| **A** | actions | everything the agent can do |
| **P** | transition function | `P(s'\|s,a)` — "if I do `a` in `s`, how likely is landing in `s'`?" |
| **R** | reward function | `R(s,a)` — the reward for doing `a` in `s` |
| **γ** | discount | how much the future counts (topic 01) |

**The environment's dynamics are `P` and `R`.** In **model-based** RL you know them; in **model-free** (most
of this track) you don't — you only get to *sample* from them by acting.

### 1.1 The Markov property (what the "M" buys you)
> **The future depends only on the present state, not on how you got there.**
> Formally: `P(s' | s, a)` — no history needed.

**Why this matters enormously:** without it, the optimal action would depend on your entire past, and the
problem would be intractable. With it, **the state is a sufficient summary** — you can throw the history
away.

**The practical consequence — and it's the one that bites in real projects:** *your state must actually
contain everything relevant.* A single Atari frame is **not** Markov — you can't tell which way the ball is
moving! **The fix (the actual DQN trick): stack the last 4 frames and call *that* the state.** Now velocity
is inferable and the Markov property roughly holds.

> **"Is my state representation Markov?" is the first question to ask about any RL problem.** When it isn't,
> and you can't fix it by stacking, you're in a **POMDP** (partially observable MDP) and you need memory
> (an RNN — DL topic 04) to summarize history into a pseudo-state.

---

## 2. Value functions: how good is this?

The policy `π` says *what to do*. **Value functions say *how good things are*.** Two of them:

**The state-value function `V^π(s)`** — *"if I'm in state `s` and follow policy `π` forever, what return do I
expect?"*
$$V^\pi(s) = \mathbb{E}_\pi[G_t \mid s_t = s]$$
Decoded: `E` = "expected/average" (the environment and policy may be random, so we average over
possibilities); `G` = the discounted cumulative reward from topic 01. **In words: the average total future
reward from here, under this policy.**

**The action-value function `Q^π(s,a)`** — ⭐ *"if I'm in `s`, take action `a` (even if my policy wouldn't),
and follow `π` after that — what return do I expect?"*
$$Q^\pi(s,a) = \mathbb{E}_\pi[G_t \mid s_t = s, a_t = a]$$

**Why `Q` is the star of the show:** if you know `Q`, **choosing the best action is trivial** — just take
`argmax_a Q(s,a)`. No model needed, no planning needed. You don't need to know the rules of the
environment; you just need to know how good each action is. **That's why value-based methods (topics 05–06)
learn `Q`, not `V`.**

*(Relation: `V^π(s) = Σ_a π(a|s) · Q^π(s,a)` — the state's value is the average of its actions' values,
weighted by how often the policy picks them.)*

**The advantage function** (used constantly in topics 07–08):
$$A^\pi(s,a) = Q^\pi(s,a) - V^\pi(s)$$
**In words: how much better is action `a` than what I'd normally do here?** Positive = better than average.
This "compared to baseline" framing is what makes policy gradients work.

---

## 3. The Bellman Equation ⭐ (the one idea)

This is the most important equation in RL. It's just one observation, and it's almost obvious once said:

> **The value of where you are = the reward you get now + the (discounted) value of where you end up.**

$$V^\pi(s) = \mathbb{E}\big[\, r + \gamma V^\pi(s') \,\big]$$

**That's it.** Value is **recursive** — defined in terms of *itself, one step later.*

**The analogy:** you're navigating to a destination. "How far am I from the goal?" = "how far is my next
step" + "how far is the goal from *there*." You don't need to plan the whole route to answer — you need one
step and an estimate of the rest. **Bellman is that, for reward.**

**Why this is the single most useful fact in RL:** it turns an impossible problem into a tractable one. To
compute `V(s)` directly you'd have to sum over *all possible infinite futures.* Bellman says: **you only
need one step of reality plus your current estimate of the future.** ⭐ **You can bootstrap: use your own
estimate to improve your own estimate.** Every algorithm in topics 03–08 is a way of exploiting that.

### 3.1 The Bellman Optimality Equation
Now: what's the value under the *best possible* policy? Don't average over actions — **take the max**:
$$Q^*(s,a) = \mathbb{E}\big[\, r + \gamma \max_{a'} Q^*(s', a') \,\big]$$

**In words: the best value of doing `a` here = the reward you get + the discounted value of the *best* thing
you can do next.**

**This is the target Q-learning chases (topic 05).** That `max` is doing enormous work — it's the difference
between "how good is my current policy" and "how good could I possibly be." And note: **if you know `Q*`,
you have the optimal policy for free** — `π*(s) = argmax_a Q*(s,a)`.

> **Everything else in this track is a different way of solving or approximating the Bellman equation:**
> - Know `P` and `R`? → **solve it exactly with dynamic programming** (topic 03).
> - Don't? → **sample it** with Monte Carlo or TD (topic 04) and **bootstrap** (Q-learning, topic 05).
> - Too many states to tabulate? → **approximate `Q` with a neural net** (DQN, topic 06).
> - Continuous actions, so `max_a` is impossible? → **learn the policy directly instead** (topics 07–08).
>
> **That list is the entire syllabus.** Every topic is an answer to "how do I handle Bellman when *this*
> assumption breaks?"

---

## 4. A worked micro-example

A tiny 3-state world. `γ = 0.9`. Reward is 0 everywhere except entering **Goal**, which gives **+10**.

```
   [Start] ──► [Middle] ──► [Goal]  (+10)
```
Working **backwards** (which is the whole trick):
- `V(Goal) = 0` (terminal — nothing follows).
- `V(Middle) = r + γ·V(Goal) = 10 + 0.9 × 0 = 10`
- `V(Start) = r + γ·V(Middle) = 0 + 0.9 × 10 = 9`

**Read what just happened.** Start has value **9** even though it pays **nothing**. Its value is entirely
**borrowed from the future** — the reward propagated *backwards* through the chain, shrinking by `γ` each
step.

⭐ **That backward propagation of value is what "learning" physically *is* in RL.** When you watch a Q-table
train, you're watching reward seep backwards from the goal, one step per update. It's genuinely satisfying
to see (§6).

---

## 5. Code

```python
# Bellman, made concrete: value iteration on a tiny MDP (a preview of topic 03).
GAMMA = 0.9
states  = ["start", "middle", "goal"]
actions = {"start": ["go"], "middle": ["go"], "goal": []}
# transitions[s][a] = (next_state, reward)
transitions = {"start": {"go": ("middle", 0)}, "middle": {"go": ("goal", 10)}}

V = {s: 0.0 for s in states}                   # start with a guess of zero everywhere

for sweep in range(20):                         # repeatedly apply the Bellman equation...
    for s in states:
        if not actions[s]:
            continue                            # terminal state
        # V(s) = max over actions of [ r + γ·V(s') ]   ← the Bellman optimality equation
        V[s] = max(r + GAMMA * V[s2] for (s2, r) in
                   (transitions[s][a] for a in actions[s]))
    print(sweep, {k: round(v, 2) for k, v in V.items()})

# Watch it converge: goal=0, middle=10, start=9.
# ⭐ Notice HOW: value appears at 'middle' first, then propagates BACKWARD to 'start'.
# That backward seep is what learning looks like.
```

---

## 6. Key Takeaways

- An **MDP** = ⟨**S**tates, **A**ctions, **P** (transitions), **R** (rewards), **γ**⟩. `P` and `R` are the
  environment's dynamics — **known in model-based RL, unknown (only sampleable) in model-free.**
- ⭐ **The Markov property** — the future depends only on the present state — is what makes RL tractable
  (**the state is a sufficient summary; throw the history away**). **Practical test: is my state actually
  Markov?** One Atari frame isn't (no velocity) → **stack 4 frames.** If you can't fix it, you're in a
  **POMDP** and need memory (an RNN).
- **`V(s)`** = expected return from a state. ⭐ **`Q(s,a)`** = expected return from taking action `a` here —
  **the star, because `argmax_a Q(s,a)` gives you the optimal action with no model and no planning.**
  **`A(s,a) = Q − V`** = "how much better than average is this action?" (the basis of policy gradients).
- ⭐ **The Bellman equation: value now = reward now + γ × value next.** Value is **recursive**, which turns
  an infinite-future problem into a one-step problem. **You can bootstrap — use your own estimate to improve
  your own estimate.**
- **The Bellman *optimality* equation** replaces the average over actions with a **max** — that's the target
  Q-learning chases, and **knowing `Q*` gives you the optimal policy for free.**
- ⭐ **Every remaining topic is a different way to handle Bellman when an assumption breaks:** know the
  rules → DP · don't → sample (MC/TD) · too many states → neural net (DQN) · continuous actions → learn the
  policy (PG/PPO). **That's the whole syllabus.**
- **Value propagates backwards from reward** — that seep *is* learning.

---

## 7. Check Your Understanding

1. Name the five components of an MDP and what each means in plain words.
2. State the Markov property. Why does it make RL tractable — what can you throw away?
3. Why isn't a single Atari frame Markov? What's the standard fix, and what do you do if you *can't* fix it?
4. Define `V(s)` and `Q(s,a)` in plain English. **Why is `Q` more immediately useful than `V`?**
5. What is the advantage function, in words? Why is "compared to baseline" a useful framing?
6. **State the Bellman equation in words**, and explain the navigation analogy.
7. Why does Bellman make the problem tractable? What does "bootstrap" mean here?
8. What does the `max` in the Bellman *optimality* equation change? What do you get for free if you know
   `Q*`?
9. In the 3-state example, why does `Start` have value 9 when it pays 0 reward? Where did the 9 come from?
10. Map each track topic to the Bellman assumption it's relaxing.

**Try it hands-on:**
- Run the value-iteration snippet and **watch the print output sweep by sweep.** Observe value appearing at
  `middle` first, then propagating back to `start`. **That backward flow is the single best intuition in
  RL** — you won't forget it once you've watched it.
- Change `γ` to 0.5 and re-run. `Start` drops to 5. Now you *feel* what the discount does to the planning
  horizon.
- Add a longer chain (5 states) and watch how many sweeps it takes for value to reach the start. **That's
  the credit assignment problem (topic 01), made visible.**

---

### What's next
→ **03 · Dynamic Programming & Model-Based RL** — solving the Bellman equation exactly, when you're lucky
enough to know the rules.

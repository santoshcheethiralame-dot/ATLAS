# 04 · Monte Carlo & Temporal Difference Learning

> **Read top to bottom. This is where RL actually begins.** We throw away the model — no more `P`, no more
> `R`, no more sweeping every state. The agent just **acts and learns from what happens.** And here you meet
> **temporal difference learning**, which Sutton calls *"one idea central and novel to reinforcement
> learning."* If one note in this track deserves slow reading, it's this one.

---

## 1. The setup: no model, only experience

Topic 03's DP needed `P(s'|s,a)` to compute expectations. **You don't have it.** All you have is the ability
to *act* and observe what comes back:

```
   s₀, a₀, r₁, s₁, a₁, r₂, s₂, ... , s_T      ← one episode of raw experience
```

**The core substitution that defines model-free RL:**

> **DP:** compute the expectation *exactly*, by summing over `P`.
> **Model-free:** **estimate the expectation by averaging over samples.**

You can't sum over outcomes you don't know — but you can *experience* them and take the average. That's the
whole trick. Two ways to do it: **Monte Carlo** and **TD**.

---

## 2. Monte Carlo: wait and see

**The idea, in one line:** to learn the value of a state, **play the episode to the end, see what you
actually got, and average.**

```
   Play a full episode. Observe the ACTUAL return G from each state.
        V(s) ← average of all the actual returns observed from s
```
The update, written incrementally:
$$V(s) \leftarrow V(s) + \alpha\big[\,G - V(s)\,\big]$$
**In words:** nudge your estimate toward what actually happened. `G − V(s)` is your error; `α` is the step
size (how much you move).

**Properties:**
- ✅ **Unbiased** — `G` is a real, honest sample of the return. No assumptions.
- ✅ **No model, no bootstrapping** — doesn't rely on other (possibly wrong) estimates.
- ❌ **High variance** — `G` sums *many* random events (all the randomness of a whole episode compounds into
  one number). Two identical starts can yield wildly different returns.
- ❌ ⚠️ **You must wait until the episode ends.** Playing a 3-hour game? You learn nothing until it's over.
- ❌ **Doesn't work at all for continuing tasks** (no episodes = no returns to average).

---

## 3. Temporal Difference: learn from every step ⭐

**Here's the idea. It is genuinely clever, and it's RL's one big original contribution.**

Why wait for the true return `G`? **You already have an estimate of the future — your own value function.**
So use Bellman (topic 02): instead of the real return, use **one real step + your estimate of the rest**:

$$V(s) \leftarrow V(s) + \alpha\big[\underbrace{r + \gamma V(s')}_{\text{the TD target}} - V(s)\big]$$

The bracket is the **TD error `δ`** — *"how surprised was I?"*

**Compare them directly:**
```
   MC:  V(s) ← V(s) + α[ G          − V(s) ]     G = the ACTUAL full return (wait until the end)
   TD:  V(s) ← V(s) + α[ r + γV(s') − V(s) ]     one real step + a GUESS about the rest
                          └──────┘
                        one step of reality
```

⭐ **The magic: TD learns from *incomplete* episodes.** One step of experience → one update. You don't need
the ending. **This makes RL work online, continually, in never-ending tasks.**

**The analogy that makes it click:** you're driving home, predicting 30 minutes. Ten minutes in you hit
unexpected traffic and now think it'll take 40 total.

- **Monte Carlo** says: *"wait until you get home, then update your original prediction."*
- **TD** says: ⭐ ***"update right now.*** Your 10-minutes-in estimate is more informed than your at-the-door
  estimate was. **Learn from the revision itself, before you know the truth.**"

**That's TD: learning from the difference between two successive predictions — hence "temporal difference."
You learn a guess from a better guess.**

**Properties:**
- ✅ **Learns online, from every step.** No waiting.
- ✅ **Works on continuing (non-episodic) tasks.**
- ✅ ⭐ **Much lower variance** — `r + γV(s')` depends on **one** random transition, not a whole episode's
  worth.
- ❌ **Biased** — `V(s')` is your own imperfect estimate. You're chasing a moving, wrong target.
- ✅ Usually **converges much faster in practice**, despite the bias.

---

## 4. The bias-variance trade-off (yes, that one)

⭐ **MC vs TD is exactly the bias–variance trade-off from ML topic 03**, wearing new clothes:

| | **Monte Carlo** | **TD** |
|---|---|---|
| Target | actual return `G` | `r + γV(s')` |
| **Bias** | **none** (honest sample) | **biased** (uses your own guess) |
| **Variance** | **high** (whole-episode randomness) | **low** (one transition) |
| Waits for episode end? | **yes** | **no** |
| Bootstraps? | no | **yes** |
| In practice | slower, more stable | **faster, usually wins** |

**And the bridge: n-step methods.** Why choose? Take `n` real steps, then bootstrap:
- `n = 1` → TD. `n = ∞` → MC. **`n` in between → a dial between bias and variance.**
- **TD(λ)** elegantly averages over *all* `n` at once, with a decay `λ` (0 → TD, 1 → MC), implemented via
  **eligibility traces** (keep a fading memory of recently-visited states and credit them all at once —
  a direct attack on credit assignment, topic 01).

> **This trade-off never goes away.** In topic 07 you'll meet **GAE (Generalized Advantage Estimation)** —
> used in PPO and in **RLHF** — and it is *literally this same `λ` dial* applied to advantage estimates.
> **Learn it here and you get it free later.**

---

## 5. Why TD is the important one

Three reasons it dominates:
1. **It's the bridge from DP to reality.** ⭐ **TD = DP's bootstrapping + MC's sampling.** It takes the best
   of both: Bellman's recursive shortcut *without* needing the model.
2. **It enables online learning** — update as you go, forever.
3. **It's the foundation of everything ahead.** **Q-learning** (topic 05) is TD applied to `Q`. **DQN**
   (topic 06) is Q-learning with a neural net. **Actor-critic** (topic 07) uses a TD-learned critic. **The
   TD error `δ` is the signal that drives them all.**

**A lovely aside worth knowing:** the TD error has a **neuroscience analogue** — dopamine neurons in the
brain appear to fire in a pattern strikingly similar to a reward-prediction error. TD wasn't designed to
model brains, and yet. That coincidence is a big part of why the idea is taken so seriously.

---

## 6. Code

```python
# MC vs TD, side by side, on the same experience. The difference is one line.
import gymnasium as gym
from collections import defaultdict

ALPHA, GAMMA = 0.1, 0.99

# ---------- MONTE CARLO: wait for the episode to end ----------
def mc_evaluate(env, policy, episodes=5000):
    V = defaultdict(float)
    for _ in range(episodes):
        trajectory, s, done = [], env.reset()[0], False
        while not done:                                  # play the WHOLE episode first
            a = policy(s)
            s2, r, term, trunc, _ = env.step(a)
            trajectory.append((s, r))
            s, done = s2, term or trunc

        G = 0
        for s, r in reversed(trajectory):                # NOW compute actual returns, backwards
            G = r + GAMMA * G
            V[s] += ALPHA * (G - V[s])                   # ← target = the ACTUAL return
    return V

# ---------- TD(0): learn from every single step ----------
def td_evaluate(env, policy, episodes=5000):
    V = defaultdict(float)
    for _ in range(episodes):
        s, done = env.reset()[0], False
        while not done:
            a = policy(s)
            s2, r, term, trunc, _ = env.step(a)
            target = r + GAMMA * V[s2] * (not term)      # ← one real step + MY OWN GUESS
            V[s] += ALPHA * (target - V[s])              # ← the TD error, applied IMMEDIATELY
            s, done = s2, term or trunc                  # no waiting. This is the whole idea.
    return V
```
**Look at the two `target` lines. That's the entire conceptual difference** — and everything in §4 follows
from it.

---

## 7. Key Takeaways

- **Model-free RL's core substitution: replace "compute the expectation over `P`" with "average over
  samples."** You can't sum over what you don't know — but you can experience it.
- **Monte Carlo:** play to the end, average the **actual returns**. **Unbiased**, but **high variance**, ⚠️
  **must wait for the episode to end**, and **can't do continuing tasks.**
- ⭐ **Temporal Difference: don't wait — update using one real step + your own estimate of the rest**
  (`r + γV(s')`). The bracket is the **TD error** ("how surprised was I?"). **You learn a guess from a better
  guess** — the driving-home traffic analogy.
- ⭐ **TD learns from incomplete episodes**, online, forever — with **much lower variance** (one transition,
  not a whole episode) at the cost of **bias** (your estimate is wrong).
- ⭐ **MC vs TD *is* the bias–variance trade-off** (ML topic 03). **n-step** methods dial between them;
  **TD(λ)** averages over all `n` via **eligibility traces**. **The same `λ` dial returns as GAE in PPO and
  RLHF** (topic 07).
- ⭐ **TD = DP's bootstrapping + MC's sampling** — Bellman's shortcut without needing the model. **It's the
  foundation of Q-learning, DQN, and actor-critic; the TD error drives them all.** (And it has an uncanny
  dopamine analogue.)

---

## 8. Check Your Understanding

1. What can't you do without a model, and what do you do instead? State the core substitution.
2. Describe the Monte Carlo update. What's its target, and why is it unbiased?
3. Give MC's three disadvantages. Which one makes it useless for a never-ending task?
4. **Write the TD update and name each piece.** What is the TD error, in plain words?
5. Explain TD with the driving-home analogy. What exactly is TD learning *from*?
6. What does "you learn a guess from a better guess" mean? Why isn't that hopeless circularity?
7. Why does TD have lower variance than MC? Be specific about what each target depends on.
8. Fill the table: bias, variance, waits-for-end, bootstraps — for MC and TD.
9. What are n-step methods and TD(λ)? What does `λ` control, and where will you meet this dial again?
10. Explain "TD = DP's bootstrapping + MC's sampling." Why does that make it the important idea?

**Try it hands-on:**
- Run both functions above on the same environment and policy. Plot the value estimates over episodes.
  **You'll see MC's estimates jump around wildly while TD's settle smoothly. That's variance, visible.**
- Now try a *long* episode task. Watch MC do nothing at all until the end while TD is already learning.
  **That's the point of TD, felt.**
- Implement `n`-step TD and sweep `n` = 1, 4, 16, ∞. Find the sweet spot — it's usually in the middle, and
  that's the bias-variance trade-off you've now met for the third time in ATLAS.

---

### What's next
→ **05 · Q-Learning & SARSA** — TD applied to **control** (not just prediction): the classic algorithms that
learn *what to do*, and the on-policy/off-policy distinction that organizes the whole field.

# 01 · Introduction to Reinforcement Learning

> **Start here, read top to bottom.** ML topic 01 named four types of learning and then the entire ML track
> only ever taught you two of them. **This is the missing one.** RL is a genuinely different paradigm — not
> "another algorithm," but a different *shape of problem* — and it's the machinery behind AlphaGo, robot
> control, and (most relevantly for you) **RLHF**. Explained plainly.

---

## 1. What makes RL different

Recall supervised learning (ML topic 01): you have examples with **the right answer attached**, and you
learn to reproduce them. Someone already knew the answers.

**RL has no answers.** Nobody tells the agent what to do. Instead:

> An **agent** takes **actions** in an **environment**, receives **rewards** (numbers), and must figure out
> — by trial and error — which behaviour earns the most reward **over time**.

**The dog-training analogy** (from ML topic 01, now unpacked): you never show the dog a labelled dataset of
correct behaviours. It tries things. Good behaviour → treat. Bad behaviour → no treat. Over many attempts it
works out a **strategy**. That's RL.

**Three things make this fundamentally harder than supervised learning:**

1. **⭐ No supervision, only evaluation.** Supervised learning says *"the answer was 'cat'."* RL says
   *"that earned you 3 points."* It never tells you what you *should* have done — only how good what you
   *did* was. **You have to discover the right action by trying alternatives.**

2. **⭐ Delayed consequences (the credit assignment problem).** You lose a chess game on move 60. **Which
   move was the mistake?** Probably move 23. The reward arrives long after the action that caused it, and
   nothing tells you which action to blame. *This is the central difficulty of RL*, and most of the field's
   machinery exists to attack it.

3. **⭐ Your data depends on your behaviour.** In supervised learning the dataset is fixed. In RL, **the
   agent's actions determine what it sees next**, so the data distribution shifts as the policy changes.
   Explore badly and you never see the good states — and never learn they exist.
   > *You've met this idea before:* it's the **feedback loop** from ML System Design topic 03, except here
   > it's not a pathology to be corrected — **it's the fundamental structure of the problem.**

---

## 2. The vocabulary (learn these — everything uses them)

```
                    ┌──────────────────┐
         action a   │                  │
      ┌────────────►│   ENVIRONMENT    │
      │             │                  │
   ┌──┴───┐         └────────┬─────────┘
   │AGENT │                  │  state s', reward r
   └──────┘◄─────────────────┘
```

- **Agent** — the learner/decider (the thing you're training).
- **Environment** — everything else; it responds to actions.
- **State (`s`)** — the situation right now (board position, robot joint angles, pixels on screen).
- **Action (`a`)** — what the agent can do. **Discrete** (up/down/left/right) or **continuous** (steer 13.4°).
- **Reward (`r`)** — a **single number** the environment hands back. ⭐ **The only feedback that exists.**
- **Policy (`π`)** — ⭐ **the agent's strategy: a mapping from state → action.** *This is what you're
  actually learning.* Everything else is scaffolding to find a good `π`.
- **Episode** — one complete run (one game, one delivery, one conversation).
- **Return (`G`)** — the **total reward over time**, not the immediate reward. ⭐ **This is what we
  maximize.**

### 2.1 The reward hypothesis (RL's founding bet)
> **Everything we mean by "goals" can be expressed as the maximization of expected cumulative reward.**

That's the field's central assumption. It's remarkably powerful — and **remarkably load-bearing.** If your
reward doesn't capture what you actually want, the agent will maximize it anyway and give you something you
hate. (§5 — and you already know this as **Goodhart's law**, from ML topic 01, AI Safety topic 01, and ML
System Design topic 02. **It has a body count in RL specifically.**)

### 2.2 Discounting: why `γ` exists
Return isn't a plain sum. It's **discounted**:
$$G_t = r_{t+1} + \gamma r_{t+2} + \gamma^2 r_{t+3} + \dots$$

**In plain English:** future rewards count for less, by a factor **`γ` (gamma, 0–1)** per step. Why?
- **It keeps the math finite** for never-ending tasks (an infinite sum of rewards diverges; a discounted one
  converges).
- **It encodes urgency** — a reward now beats the same reward in a thousand steps. (Same intuition as
  interest rates.)
- **`γ` is a dial:** `γ = 0` → totally myopic (only the next reward matters). `γ → 1` → far-sighted, cares
  about the distant future. Typical: **0.99**.

**`γ` is one of the most consequential hyperparameters in RL** — it literally sets the agent's planning
horizon.

---

## 3. The exploration/exploitation dilemma

The tension that defines RL, and it has no clean solution.

> You know a restaurant you like (**exploit** — guaranteed decent). Or you try a new one (**explore** — might
> be better, might be terrible).

- **Only exploit** → you never discover the better restaurant. You're stuck at a local optimum, forever, and
  **you'll never even know**, because you generate no evidence about the alternatives.
- **Only explore** → you never enjoy what you learned. You collect knowledge and never use it.

**Every RL algorithm must balance these.** The simplest scheme is **ε-greedy**: act greedily (best known
action) with probability `1−ε`, act randomly with probability `ε`. Often `ε` **decays** over training —
explore a lot early, exploit later.

> **Notice this is the same trade you met in ML System Design topic 03** ("spend engagement to buy
> information"). Recommenders borrowed it *from* RL. **Here it's not an optional refinement — the agent
> cannot learn at all without it.**

---

## 4. The map of approaches (and this track)

Two big axes organize everything:

**Axis 1 — do you have a model of the environment?**
- **Model-based** — you know (or learn) the rules: "if I do `a` in `s`, I'll land in `s'` and get `r`." You
  can **plan** by imagining ahead. Sample-efficient; needs a model. *(Chess: you know the rules → AlphaZero.)*
- **Model-free** — no rules; just try things and learn from what happens. **Most of deep RL.** Simpler,
  more general, needs far more experience.

**Axis 2 — what are you learning?**
- **Value-based** — learn *how good* each state/action is (a value function), then act greedily.
  → **Q-learning, DQN** (topics 05–06).
- **Policy-based** — learn the policy `π` **directly**. → **Policy gradients, PPO** (topics 07–08).
- **Actor-critic** — both. **What most modern methods are.**

**The track:**

| # | Topic | What it adds |
|---|---|---|
| 02 | MDPs & Bellman | the **formal language** + the recursive idea underneath everything |
| 03 | Dynamic Programming & model-based | solving it **when you know the rules** |
| 04 | Monte Carlo & TD | learning **without** the rules — and **TD, RL's one big idea** |
| 05 | Q-Learning & SARSA | the classic tabular control algorithms; **on- vs off-policy** |
| 06 | DQN | + neural networks → **Atari from pixels** |
| 07 | Policy Gradients & Actor-Critic | learning the policy directly (needed for **continuous** actions) |
| 08 | PPO & modern methods | **the workhorse** you'd actually use |
| 09 | Exploration & the challenges | ⚠️ **why RL is so hard in practice** — read early |
| 10 | **RL for LLMs (RLHF)** | ⭐ RL's biggest real-world win, and why it matters to you |

---

## 5. ⚠️ Be honest about RL early

Most RL courses sell you AlphaGo and skip this. Don't let them:

- **RL is brutally sample-inefficient.** Atari agents need *millions* of frames — hundreds of hours of play
  — to learn games a human picks up in five minutes.
- **It's unstable and hard to reproduce.** Same algorithm, same hyperparameters, **different random seed →
  wildly different results.** This is a documented, embarrassing problem.
- **Reward design is treacherous.** OpenAI's famous boat-racing agent, told to maximize score, learned to
  **spin in circles forever collecting power-ups** instead of finishing the race. It maximized the reward
  perfectly. *That's the reward hypothesis biting.*
- **It usually needs a simulator.** You can't crash 10,000 real cars. If you can't simulate it cheaply, RL
  is often impractical.
- ⭐ **Most problems that look like RL are better solved with supervised learning.** If you *can* get labels,
  get labels.

**Read Alex Irpan's "Deep Reinforcement Learning Doesn't Work Yet" early** — it's the honest counterweight to
the hype, written by someone who works in the field.

> **So why learn it?** Because when RL fits — sequential decisions, delayed consequences, no labels, a
> cheap simulator — **nothing else works at all.** And because **RLHF** (topic 10) made RL the technology
> that turned raw language models into assistants. That alone justifies the whole track.

---

## 6. Code

```python
# The RL loop, complete. Every algorithm in this track fills in "policy" and "learn".
import gymnasium as gym

env = gym.make("CartPole-v1")
state, info = env.reset(seed=42)

for step in range(1000):
    action = env.action_space.sample()          # ← a RANDOM policy. Topics 05-08 replace this.
    next_state, reward, terminated, truncated, info = env.step(action)

    # agent.learn(state, action, reward, next_state)   ← the whole track lives on this line

    state = next_state
    if terminated or truncated:                 # episode over → start again
        state, info = env.reset()
env.close()
```
**That's it.** `reset` → loop of `step` → learn → repeat. Every RL algorithm you'll meet is a different
answer to "what goes in `agent.learn`?"

---

## 7. Key Takeaways

- **RL is the missing fourth type of learning:** an **agent** takes **actions** in an **environment**, gets
  **rewards**, and learns a **policy** by trial and error. **No answers — only evaluations.**
- **Three things make it hard:** ⭐ **evaluation not supervision** (it never says what you *should* have
  done) · ⭐ **credit assignment** (which of my 60 moves lost the game?) · ⭐ **your actions determine your
  data** (the feedback loop, but as the *structure of the problem*, not a bug).
- **Vocabulary:** state · action · reward (**the only feedback**) · **policy `π` = state→action, the thing
  you're actually learning** · **return `G` = discounted *cumulative* reward, the thing you maximize.**
- **The reward hypothesis** — all goals are cumulative-reward maximization — is RL's founding bet, and it's
  **exactly where Goodhart bites** (the boat spinning in circles).
- **`γ` (discount)** keeps the math finite and sets the **planning horizon**. Typically 0.99.
- **Exploration vs exploitation** is unavoidable: only exploit → stuck forever and *you'll never know*; only
  explore → never benefit. **ε-greedy** with decay is the simplest answer.
- **The map:** model-based vs model-free × value-based vs policy-based vs actor-critic.
- ⚠️ **Be honest:** RL is **sample-inefficient**, **unstable across seeds**, **treacherous to reward-design**,
  usually **needs a simulator**, and **most "RL problems" are better solved with supervised learning.** But
  when it fits, nothing else works — and **RLHF** made it matter enormously.

---

## 8. Check Your Understanding

1. What's the fundamental difference between supervised learning and RL? Use the "evaluation vs supervision"
   framing.
2. Explain credit assignment with the chess example. Why is it *the* central difficulty?
3. Why does "your actions determine your data" make RL harder than supervised learning? Where have you met
   this idea before, and what's different here?
4. Define: state, action, reward, policy, return. Which one are you actually learning? Which are you
   maximizing?
5. State the reward hypothesis. Why is it both powerful and dangerous? Give the boat example.
6. Why does `γ` exist? Give both reasons, and say what `γ=0` vs `γ=0.99` does to the agent.
7. Explain exploration vs exploitation. Why is "only exploit" *especially* insidious?
8. Sort these onto the two axes: DQN, PPO, AlphaZero, Q-learning.
9. Give four honest limitations of RL. When is supervised learning the better choice?

**Try it hands-on:**
- Run the CartPole loop above with the **random policy** and print the average episode length. That's your
  baseline (~20 steps). Everything in this track is about beating that number — and by topic 08 you'll hit
  500.
- Change nothing but the seed a few times. Note the variance. **Now imagine that variance in a research
  result** — that's §5's reproducibility problem, felt.

---

### What's next
→ **02 · Markov Decision Processes & Bellman Equations** — the formal language for all of this, and the one
recursive idea that every RL algorithm is secretly built on.

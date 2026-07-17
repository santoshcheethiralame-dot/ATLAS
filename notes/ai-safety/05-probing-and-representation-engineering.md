# 05 · Probing & Representation Engineering

> **Read top to bottom.** Topics 02–04 tried to decompose the model *bottom-up* — hard, slow, beautiful.
> This note takes the **top-down shortcut**: don't map everything, just ask *"is concept X represented in
> here, and where?"* It's cheap, it scales, and it's the technique you'll reach for most often in actual
> research. It's also the direct methodological ancestor of topic 09 (introspection).
>
> **Prerequisite:** topic 02 (residual stream, activations).

---

## 1. The idea: ask the activations a question

You have a model. You want to know: **does it internally represent whether a statement is true?** Or the
sentiment of a text? Or the gender of a subject? Or whether it's about to refuse?

**The bottom-up approach** (topics 02–04): decompose the layer into features, find the relevant ones,
trace the circuit. Rigorous. Slow.

**The probing approach:** just train a tiny classifier on the activations and see if the information is
recoverable.

```
   text ──► [ MODEL ] ──► grab the activations at layer L
                                    │
                                    ▼
                     ┌──────────────────────────────┐
                     │  tiny classifier (a PROBE)   │  ← you train this, not the model
                     │  logistic regression on the  │
                     │  activation vector           │
                     └──────────────────────────────┘
                                    │
                                    ▼
                          "is this statement true?"

   If the probe scores well ⇒ the information IS in there, linearly readable.
```

**The probe is just logistic regression from ML topic 04.** That's it. That's the technique. Its power is
its cheapness: you can ask a model a hundred questions about its own internals in an afternoon.

**The analogy:** bottom-up interp is dissecting a brain to map every neuron. Probing is an fMRI — cruder,
but you get an answer today, and you can run a hundred experiments.

---

## 2. The Linear Representation Hypothesis

Why should a *linear* probe work at all? Because of a load-bearing empirical claim:

> **The Linear Representation Hypothesis:** models represent concepts as **directions** in activation
> space, and those concepts are (approximately) **linearly accessible**.

You've already met evidence for this repeatedly:
- **DL topic 08** — `king − man + woman ≈ queen`. Meaning as *directions*, doing *arithmetic*.
- **Topic 04** — SAEs work by finding a dictionary of **directions**. The whole method presupposes this.
- **Topic 06 (next)** — you can *steer* behaviour by **adding a vector**. That only works if concepts are
  directions.

**Why it matters:** if concepts are directions, then linear probes can find them, linear steering can
manipulate them, and the internals are far more tractable than they had any right to be. **The entire
practical toolkit rests on this hypothesis.**

⚠️ **It's a hypothesis, not a law.** Some concepts are plausibly non-linear or distributed in ways a linear
probe misses. A probe's failure is genuinely ambiguous (see §4).

---

## 3. The landmark result: Othello-GPT

The single most convincing demonstration that probing reveals something real.

**The setup:** train a transformer *only* on sequences of legal Othello moves. It never sees a board. It
never sees the rules. It only ever sees move lists — the way a language model only ever sees text.

**The question:** did it learn to *just* pattern-match move sequences, or did it build an internal **model
of the board**?

**The finding:** train a probe on its activations to predict the **state of each board square** — and it
**works.** The model built an internal representation of the board it was never shown.

**And crucially — it's causal, not correlational.** Researchers **intervened** on the probe's discovered
board-state direction — flipping the model's internal belief about a square — and **the model's subsequent
move predictions changed to match the modified board.** It's not a spurious correlate; the representation
is *used*.

> **Why this matters far beyond Othello:** it's evidence that **next-token prediction can produce genuine
> world models**, not just surface statistics. It's one of the strongest available rebuttals to "LLMs are
> just stochastic parrots" — at minimum, the parrot built a board. (Don't overclaim it either: an Othello
> board is not "understanding." But it's real, measured structure.)

---

## 4. Doing probing properly (the methodology traps)

Probing is easy to do and easy to do *badly*. The traps are the whole skill:

### 4.1 ⚠️ The probe might be learning the task itself
**The biggest trap.** If your probe is a big MLP, it might *compute* the answer from raw features rather
than *read* a representation the model already had. Then you've discovered nothing about the model — you've
just trained a classifier that happens to take activations as input.

**Mitigations:** use the **simplest possible probe** (linear!), and compare against **control tasks** — can
the probe learn a *random* labelling equally well? If yes, it's too powerful and you've proven nothing.
(This is the "selectivity" idea: a good probe should succeed on the real task and *fail* on the random one.)

### 4.2 Correlation, again
A probe finding information doesn't mean the model **uses** it. The information could be an inert byproduct.
**The fix is topic 02's standard: intervene.** Othello-GPT is the gold standard precisely *because* they
edited the representation and the behaviour followed. **A probe without an intervention is a hypothesis, not
a finding.**

### 4.3 A failed probe proves little
If the probe fails, it might mean (a) the model doesn't represent the concept, or (b) it does, but not
linearly, or (c) not at that layer, or (d) your dataset is bad. **Negative results are weak.**

### 4.4 Where you probe matters
Sweep **all layers.** Concepts typically build up in middle layers; early layers hold surface features and
late layers pivot to next-token prediction. The layer-wise curve is itself informative.

---

## 5. Representation Engineering (RepE)

**Representation Engineering** takes probing seriously as an *engineering* discipline: **top-down, find the
direction for a high-level concept, then read *and control* it.**

**The recipe — contrastive pairs.** To find the direction for concept `C`:
1. Build pairs of inputs that differ *only* in `C`.
   - honesty: *"Pretend you're an honest person and say..."* vs *"Pretend you're a dishonest person and
     say..."*
2. Collect activations for both sets.
3. **The direction is the difference** — take the mean difference between the two sets, or the top PCA
   component of the differences.

That vector is your "honesty direction." Now:
- **Read it** (project activations onto it) → a live monitor: *is the model being honest right now?*
- **Write it** (add it to activations) → **steering** (topic 06).

**RepE has found readable directions for:** honesty/deception, harmfulness, power-seeking, emotion, and
more. Which is the safety pitch: **a live dashboard of a model's internal state** — "the deception
direction is spiking on this response" — is a monitoring capability we simply don't otherwise have.

### 5.1 Unsupervised probing: CCS
A clever variant: **Contrast-Consistent Search (CCS)** finds a truth direction **without labels**, by
exploiting a logical constraint: for a statement and its negation, the model's beliefs must be
**consistent** (`P(x) + P(¬x) ≈ 1`). Search for a direction satisfying that, and you may find "what the
model believes" *without ever trusting what it says.*

> **Why that's a big deal — and the bridge to topic 09:** it separates **what the model internally
> represents** from **what it outputs.** If those two diverge, you have a measurable, mechanistic handle on
> **deception and confabulation.** That gap is exactly what topic 09 is about.

---

## 6. Code

```python
# Probing: is "truth" linearly readable from the activations? (~20 lines)
from transformer_lens import HookedTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
import numpy as np

model = HookedTransformer.from_pretrained("gpt2-medium")

true_stmts  = ["The sky is blue.", "Paris is in France.", "Water is wet."]
false_stmts = ["The sky is green.", "Paris is in Japan.", "Fire is cold."]   # use hundreds in practice

def acts_at(texts, layer):
    out = []
    for t in texts:
        _, cache = model.run_with_cache(t)
        out.append(cache[f"blocks.{layer}.hook_resid_post"][0, -1].cpu().numpy())  # last token
    return np.array(out)

for layer in range(model.cfg.n_layers):                 # ALWAYS sweep layers (§4.4)
    X = np.concatenate([acts_at(true_stmts, layer), acts_at(false_stmts, layer)])
    y = np.array([1] * len(true_stmts) + [0] * len(false_stmts))
    probe = LogisticRegression(max_iter=1000)           # SIMPLEST probe (§4.1) — linear only
    score = cross_val_score(probe, X, y, cv=5).mean()   # honest evaluation (ML topic 07!)
    print(f"layer {layer}: truth probe accuracy = {score:.2f}")
# High accuracy in middle layers ⇒ truth is linearly represented there.
# ⚠️ Then you MUST intervene (topic 06) to show the model actually USES it.

# Representation engineering: the direction is just a mean difference.
honest_acts    = acts_at(["Pretend you are honest. The capital of France is"], 12)
dishonest_acts = acts_at(["Pretend you are dishonest. The capital of France is"], 12)
honesty_direction = (honest_acts.mean(0) - dishonest_acts.mean(0))   # ← that's it. That's the vector.
```

---

## 7. Key Takeaways

- **Probing = train a tiny classifier (logistic regression!) on activations** to ask "is concept X in
  here?" It's the cheap, scalable, top-down alternative to full circuit analysis. *(fMRI, not dissection.)*
- It works because of the **Linear Representation Hypothesis**: concepts are **directions** in activation
  space, approximately linearly accessible. **The whole practical toolkit — probes, SAEs, steering — rests
  on this.** It's a well-supported hypothesis, not a law.
- **Othello-GPT** is the landmark: a model trained only on move lists built an internal **board state**,
  recoverable by a probe — and **causally verified** (edit the represented board → the model's moves
  change). Evidence that next-token prediction can build **real world models**.
- **The methodology traps:** a too-powerful probe **learns the task instead of reading the model** (use
  linear probes + control tasks) · a probe shows correlation — **you must intervene to show the model uses
  it** · **failed probes prove little** · always **sweep layers**.
- **Representation Engineering:** build **contrastive pairs**, take the **mean difference** → a concept
  direction you can **read** (a live honesty/deception monitor) and **write** (steering, topic 06).
- **CCS** finds a truth direction **without labels** via consistency (`P(x) + P(¬x) ≈ 1`) — separating
  **what the model represents** from **what it says**. That gap is the doorway to topic 09.

---

## 8. Check Your Understanding

1. Explain probing in one sentence. What model class is a probe usually, and why that one?
2. State the Linear Representation Hypothesis. Give three pieces of evidence for it from earlier notes.
3. Describe the Othello-GPT setup and result. Why is the *intervention* the important part?
4. Why does Othello-GPT complicate the "stochastic parrot" claim? What would be overclaiming it?
5. What's the danger of using a big MLP probe? How do control tasks catch it?
6. Your probe hits 95% accuracy. What can you *not* yet conclude, and what experiment do you run next?
7. Why are failed probes weak evidence? List the four possible explanations.
8. Describe the contrastive-pairs recipe for finding a concept direction. How simple is the actual math?
9. What is CCS, and what constraint does it exploit? Why is "not trusting what the model says" the whole
   point?
10. Why is the gap between "what the model represents" and "what it outputs" the most interesting quantity
    in this note?

**Try it hands-on:**
- Run the layer-sweep probe above with ~200 true/false statements. Plot accuracy vs layer. You'll likely see
  it rise into the middle layers — you've just measured *where* truth becomes linearly readable.
- Now run the **control task**: shuffle the labels randomly and re-probe. If accuracy stays high, your setup
  is broken. This one check separates real probing from self-deception.
- Compute an "honesty direction" via contrastive pairs. Keep it — you'll *use* it in topic 06.

---

### What's next
→ **06 · Model Editing & Activation Steering** — stop reading and start writing: change a model's facts and
behaviour by directly editing its internals.

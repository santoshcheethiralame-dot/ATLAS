# 03 · Circuits & Attention Analysis

> **Read top to bottom.** This is the field's greatest-hits note — the results that prove mech interp
> isn't just a nice idea. You'll meet **induction heads** (a real circuit that explains a *major* LLM
> capability) and **IOI** (a complete circuit reverse-engineered in a real model). These are the existence
> proofs that a network's algorithm can actually be read.
>
> **Prerequisite:** topic 02 — residual stream, QK/OV, activation patching.

---

## 1. Warm-up: composition (how circuits span layers)

A single attention head can only do so much. Circuits get their power because heads **compose** — one
head's output becomes another head's input, via the residual stream (topic 02).

Three ways head A in an early layer can affect head B later:
- **Q-composition** — A's output changes *what B looks for*.
- **K-composition** — A's output changes *what B can be found by*.
- **V-composition** — A's output changes *what B copies*.

You don't need to memorize the taxonomy. The point: **heads talk to each other through the stream**, and
that's what lets two simple heads implement something clever neither could do alone. The induction circuit
is exactly that.

---

## 2. Induction Heads — the field's landmark result ⭐

This is the single most important circuit to understand, because it explains something big.

### 2.1 The behaviour
Give a model a repeated sequence:
> `... the cat sat on the mat ... the cat sat on the` → predicts **`mat`**

The model noticed the pattern repeating and completed it. Formally, the rule is:

> **Find an earlier occurrence of the current token. Look at what came *after* it. Predict that.**
> (Pattern: `[A][B] ... [A] → [B]`)

Sounds trivial. It isn't — and it turns out to be enormously important.

### 2.2 The circuit: two heads, working together
This is implemented by **two attention heads in different layers**, and the mechanism is genuinely elegant:

**Head 1 — the "previous token head"** (early layer)
Its job: at every position, **copy the previous token's identity into the current position's residual
stream.** So position `i` now carries a note saying *"the token before me was X."*

**Head 2 — the "induction head"** (later layer)
Now the clever bit. At the final `[A]`, this head:
- Uses its **Q** from the current token `[A]`,
- and matches against **K** at earlier positions — but those keys were *modified by Head 1* to contain
  "my previous token was...".
- So it finds: **the position whose *previous token* was `[A]`.** That's the position holding `[B]`!
- Then its **OV** circuit **copies `[B]`** to the output.

```
   sequence:   [A]  [B]   ...   [A]  → ?
                     ↑            │
        Head 1 writes "prev=A"    │  Head 2 asks: "who had prev-token = A?"
        into B's position         └─► finds B's position → COPIES B → predicts B ✓
```

**Read that twice.** Two heads, each doing something simple, composing (via K-composition) into a
match-and-copy algorithm. **That is a program, found in weights, stated in a sentence.**

### 2.3 Why this matters enormously
Induction heads are the mechanism behind a large part of **in-context learning** — the ability from GenAI
topic 03 that lets few-shot prompting work at all. When you write:
```
sea → ocean
big → large
happy →
```
the model is (substantially) pattern-matching earlier structure and copying the continuation. **The
"magic" of few-shot learning has a mechanism, and we found it.**

**The most striking evidence:** during training, there's a **phase change** — a sudden bump where induction
heads form, and *at exactly that moment* the model's in-context learning ability jumps. A visible loss
curve bump, tied to a specific circuit forming, tied to an emergent capability. **A capability was traced
to a mechanism.** That's the field's proof-of-concept.

> **This is the answer to "does mech interp actually deliver?"** It found a circuit, explained a major
> capability, and predicted a training phenomenon. That's real science.

---

## 3. IOI — a full circuit in a real model

The **Indirect Object Identification** work ("Interpretability in the Wild") did something more ambitious:
reverse-engineer a *complete* circuit for a non-trivial grammatical task in GPT-2-small.

**The task:**
> *"When Mary and John went to the store, John gave a drink to ___"* → **" Mary"**

To get this right the model must: identify both names, notice **John** is the subject (repeated), and
therefore output the *other* name. That's real linguistic work.

**What they found:** a circuit of ~26 heads in several cooperating classes, including:
- **Duplicate token heads** — notice that "John" appeared twice.
- **S-inhibition heads** — take that signal and **suppress** attention to the duplicated name.
- **Name mover heads** — copy the *remaining* name ("Mary") to the output.
- **Negative name mover heads** — a genuine surprise: heads that *push against* the correct answer.
  (Possibly a calibration/hedging mechanism. Nobody fully knows. Models are weird.)
- **Backup name mover heads** — the *most* interesting: ablate the main name movers, and **other heads
  take over the job.** The model has **redundancy** it doesn't normally use.

**Three lessons that shaped the field:**
1. **Real circuits are found with the topic-02 workflow** (patching to localize, weight-reading to explain,
   prediction to validate). It's reproducible craft, not luck.
2. **Circuits are messier than the toy picture** — negative components, redundancy, distributed roles.
3. ⚠️ **Backup heads are a warning about ablation.** If you ablate a component and behaviour survives, you
   might wrongly conclude "it wasn't important" — when actually a backup silently compensated. **Your
   interpretability tools can lie to you.** This motivated more rigorous validation (e.g. **causal
   scrubbing**, which systematically tests whether your claimed circuit *fully* explains the behaviour).

---

## 4. Other named heads you'll meet

A partial bestiary — useful vocabulary:
- **Previous-token heads** — attend to position `i-1` (the induction circuit's Head 1).
- **Duplicate-token heads** — attend to earlier copies of the current token.
- **Copy/name-mover heads** — copy a token from an earlier position to the output.
- **Successor heads** — increment (`1 → 2`, `Monday → Tuesday`).
- **Induction heads** — the star above.

**Universality:** the same head types show up **across different models and scales.** That's a big deal —
it suggests we're finding *natural kinds*, not model-specific quirks, and that a catalogue is worth
building.

---

## 5. Doing it yourself: the practical loop

```python
from transformer_lens import HookedTransformer
import torch

model = HookedTransformer.from_pretrained("gpt2-small")

# ---- 1. Reproduce the induction behaviour ----
seq = torch.randint(1000, 10000, (1, 25))          # random tokens
rep = torch.cat([seq, seq], dim=1)                 # repeat them: [A B C ... A B C ...]
logits, cache = model.run_with_cache(rep)
# On the SECOND half, loss drops sharply — the model is doing induction.

# ---- 2. Find WHICH heads are induction heads ----
# An induction head attends from position i to position (i - seq_len + 1):
# i.e. to the token right after the previous occurrence of the current token.
n = seq.shape[1]
for layer in range(model.cfg.n_layers):
    patt = cache["pattern", layer]                  # [batch, head, query_pos, key_pos]
    for head in range(model.cfg.n_heads):
        # the "induction stripe": a diagonal offset by the sequence length
        score = patt[0, head].diagonal(-n + 1).mean()
        if score > 0.3:
            print(f"induction head found: L{layer}H{head}  (score {score:.2f})")

# ---- 3. Confirm CAUSALLY: ablate it and watch induction break (topic 02) ----
```
**Run this.** Seeing "induction head found: L5H5" print out — a real circuit component, located by you, in
a real model — is the moment this field clicks.

---

## 6. Key Takeaways

- Heads **compose** through the residual stream (Q/K/V-composition) — that's how simple parts build clever
  algorithms.
- **Induction heads** implement `[A][B]...[A] → [B]` via **two composing heads**: a **previous-token head**
  writes "my predecessor was X" into each position, and the **induction head** then finds the position
  whose predecessor matches the current token and **copies** what came next.
- **This explains a large part of in-context learning** — and during training there's a **phase change**
  where induction heads form *exactly* as in-context learning jumps. **A capability traced to a mechanism.**
  That's the field's flagship result.
- **IOI** reverse-engineered a *complete* ~26-head circuit in GPT-2-small (duplicate-token → S-inhibition →
  name-mover heads), proving the workflow scales to non-trivial tasks.
- IOI also revealed the mess: **negative heads** that push against the answer, and **backup heads** that
  silently take over when you ablate the primary ones — ⚠️ **which means ablation can lie to you**, and
  motivates rigorous validation (causal scrubbing).
- **Head types are universal** across models — we're finding natural kinds, so cataloguing them is worth it.

---

## 7. Check Your Understanding

1. What does an induction head do? State the pattern in symbols and in words.
2. Walk through the two-head induction circuit. What does each head contribute, and how do they compose?
3. Why are induction heads such a big deal? What capability do they explain?
4. What is the training phase change, and why is it the strongest evidence mech interp "works"?
5. Describe the IOI task. Why is it non-trivial for a model?
6. Name three head classes in the IOI circuit and what each does.
7. What are backup name mover heads, and what methodological danger do they reveal?
8. Why does the existence of backup heads make ablation-only evidence weak? What's the fix?
9. What does "universality" mean here, and why does it matter for the field's ambitions?

**Try it hands-on:**
- Run the induction-head detector above on `gpt2-small`. Print the heads it finds. Then **ablate one** and
  confirm the model's loss on the repeated sequence gets worse. You've now found *and causally verified* a
  circuit component.
- Visualize the attention pattern of your found head on a repeated sequence — you should literally *see* the
  offset diagonal stripe. That stripe is the algorithm.
- Try the IOI prompt on `gpt2-small` and use activation patching (topic 02) to find where the "Mary" answer
  is decided.

---

### What's next
→ **04 · Superposition & Sparse Autoencoders** — the biggest obstacle in the field (neurons don't mean one
thing) and the leading attack on it.

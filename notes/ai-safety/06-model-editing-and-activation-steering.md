# 06 · Model Editing & Activation Steering

> **Read top to bottom.** Topics 02–05 were about **reading** the model. This note is about **writing** to
> it — changing what it believes and how it behaves by reaching inside, without retraining. It's where
> interpretability stops being observation and becomes **control**. It's also where the safety implications
> get uncomfortable in both directions.
>
> **Prerequisite:** topics 02 (patching, residual stream) and 05 (directions, contrastive pairs).

---

## 1. Why "just retrain it" isn't the answer

Say your model believes *"The Eiffel Tower is in Rome."* Your options:
- **Fine-tune it** (GenAI topic 06) — expensive, slow, needs data, may damage other knowledge, and you
  can't be sure you fixed *that specific belief*.
- **Prompt around it** — a band-aid; the belief is still in there.
- **Edit the weights directly** — surgical. Change that one fact. Seconds, no dataset.

The second question is even more interesting: **can you change a model's *behaviour* — its honesty, its
refusals, its style — by adding a vector to its activations at runtime?** Astonishingly, **yes.** That's
the second half of this note, and it falls out directly from the Linear Representation Hypothesis
(topic 05).

---

## 2. Where do facts live? Causal tracing and ROME

### 2.1 Finding the fact
**ROME** ("Locating and Editing Factual Associations in GPT") asked: when the model completes *"The Eiffel
Tower is in ___"* → *" Paris"*, **which component actually stores that?**

The method is **causal tracing** — which is exactly the activation patching you learned in topic 02:
corrupt the subject tokens, then restore each activation one at a time and see which restoration brings
" Paris" back.

**The finding:** the fact is stored in the **MLP layers at the middle of the network, at the position of the
last subject token** ("Tower"). Not spread everywhere — localized.

**The interpretation** (which reframed how people think about MLPs): the **MLP behaves like a key-value
store.** The "key" is the subject representation ("Eiffel Tower"); the "value" it writes into the residual
stream is the associated fact ("is in Paris"). Facts are *lookups*.

### 2.2 Editing the fact
If the MLP is a key-value store, editing is a **rank-one update** to the MLP's weights: keep the key
("Eiffel Tower"), change the value it retrieves ("is in Rome"). One targeted matrix tweak. **No gradient
descent on a dataset — closed-form.**

**It works.** The model now says Rome. And it **generalizes** — ask "What language do they speak near the
Eiffel Tower?" and it may say Italian. That's the sign you changed a *belief*, not just memorized a string.

**MEMIT** scales this to thousands of edits at once.

### 2.3 The evaluation problem (this is the interesting bit)
A good edit must satisfy three things in tension:
- **Efficacy** — did the target fact change? (Easy.)
- **Generalization** — do *paraphrases* and *implications* change too? (Harder — otherwise you just taught
  it a party trick.)
- **Specificity / locality** — did **everything else** stay intact? (Hardest.) Did editing the Eiffel Tower
  break the Louvre? Break Paris? Break France?

> ⚠️ **The honest state:** later work found model editing is **less clean than it first appeared** —
> **ripple effects** (related facts get inconsistently updated), damage accumulating over many sequential
> edits, and benchmarks that overstate success. Editing is a real, useful, *and unreliable* tool. It is not
> "just fix the fact."

---

## 3. Activation steering — the shockingly simple one ⭐

This is the part that should genuinely surprise you.

### 3.1 The method
**Activation Addition (ActAdd):**
1. Take two prompts differing only in the concept you want: `"Love"` and `"Hate"`.
2. Grab their activations at some layer.
3. **Subtract them** → a "love − hate" vector.
4. During generation on *any* prompt, **add that vector** (times a coefficient) to the residual stream at
   that layer.
5. **The model's output becomes more loving.**

That's it. **No training. No gradients. No dataset.** Add a vector, change the behaviour. (This is exactly
the **contrastive-pairs direction** from topic 05, §5 — now you're *writing* it instead of reading it.)

**Why it works:** because of the **Linear Representation Hypothesis** — concepts are directions, so
"more of concept C" is literally "move along C's direction." Steering is the hypothesis' most direct
confirmation: if concepts weren't directions, adding a vector would just produce noise.

**Contrastive Activation Addition (CAA)** improves it: average over *many* contrastive pairs instead of
one, giving a much cleaner, more robust direction.

### 3.2 The knobs
- **Which layer** — middle layers usually work best (concepts are most abstract there — matches the probing
  curve from topic 05).
- **The coefficient** — too small, no effect; too large, the output degenerates into obsessive gibberish.
  There's a usable window.
- **Which positions** — all tokens, or just the prompt.

### 3.3 The result that should make you sit up: refusal is one direction
*"Refusal in LLMs is mediated by a single direction"* found that across many open chat models, the
model's **refusal behaviour** is governed by **one direction** in activation space.

- **Add** it → the model refuses harmless requests.
- **Ablate** it (project it out of every activation) → **the model stops refusing harmful requests.**
  A jailbreak, achieved with linear algebra and no prompting at all.

**Sit with that.** All the RLHF, all the safety training (topic 07), and the resulting behaviour is
mediated by **a single direction you can delete in one line of code** — on any model whose weights you
have.

**Both lessons are real, and they point in opposite directions:**
- 🟢 **For interpretability:** extraordinary. A complex trained behaviour, localized to one linear
  direction. The internals are far more legible than we had any right to expect.
- 🔴 **For safety:** sobering. **Open-weights safety training is shallow** — a thin behavioural layer, not a
  deep change in what the model knows or can do. If you have the weights, the guardrails are removable.
  (This is a genuinely important input to the open-vs-closed-weights debate — and it's an empirical finding,
  not a position.)

---

## 4. Steering vs the alternatives

| Method | Cost | Precision | Persists in weights? |
|---|---|---|---|
| **Prompting** (GenAI 03) | free | low — the model can ignore you | no |
| **Steering** (this note) | ~free, runtime | surprisingly good, one concept at a time | no — applied at inference |
| **Model editing** (ROME) | cheap, one-off | targeted facts; ripple effects | **yes** |
| **Fine-tuning** (GenAI 06) | expensive | broad behaviour change | yes |

**Steering's real niches:** it's a **research instrument** (the cleanest test of "is this concept a
direction and is it used?"), a **live control knob** (dial honesty up at inference), and — paired with
probing (topic 05) — a **monitor + intervention** pair: *detect* the deception direction firing, and
*suppress* it.

---

## 5. Code

```python
# Activation steering in ~15 lines. This is the whole technique.
from transformer_lens import HookedTransformer
import torch

model = HookedTransformer.from_pretrained("gpt2-medium")
LAYER, COEFF = 6, 5.0

# 1. Contrastive pair → a direction (topic 05's recipe, now used for WRITING)
_, love_cache = model.run_with_cache("Love ")
_, hate_cache = model.run_with_cache("Hate ")
steering_vec = (love_cache[f"blocks.{LAYER}.hook_resid_pre"][0, -1]
                - hate_cache[f"blocks.{LAYER}.hook_resid_pre"][0, -1])

# 2. Add it to the residual stream during generation
def steer(activation, hook):
    activation[:, :, :] += COEFF * steering_vec
    return activation

with model.hooks(fwd_hooks=[(f"blocks.{LAYER}.hook_resid_pre", steer)]):
    print(model.generate("I think dogs are", max_new_tokens=30))   # → notably more affectionate
# No training. No gradients. Just vector addition. Try COEFF = 0, 5, 20 and watch it degrade.

# --- The refusal result, in principle: ablate a direction everywhere ---
# def ablate(act, hook, d):                      # project the direction OUT of the activation
#     d = d / d.norm()
#     return act - (act @ d).unsqueeze(-1) * d
# Applied with the refusal direction, this removes refusal behaviour entirely.
```

---

## 6. Key Takeaways

- **Editing beats retraining for targeted change:** surgical, seconds, no dataset.
- **ROME** used **causal tracing** (= activation patching, topic 02) to show facts live in **middle MLP
  layers at the last subject token**, and that **MLPs act like key-value stores** (key = subject, value =
  fact). Editing is then a **closed-form rank-one weight update**. **MEMIT** scales it to thousands.
- A good edit needs **efficacy + generalization + specificity** — and specificity is the hard one.
  ⚠️ **Honest status:** ripple effects, damage over sequential edits, and benchmarks that overstate success.
  Editing is useful and unreliable.
- **Activation steering is shockingly simple:** contrastive pair → **subtract** → **add the vector to the
  residual stream at runtime** → behaviour changes. **No training, no gradients.** It works because of the
  **Linear Representation Hypothesis** — and is its most direct confirmation. **CAA** (averaging many pairs)
  makes it robust.
- ⭐ **Refusal is mediated by a single direction** — ablate it and safety-trained models stop refusing.
  **Great news for interpretability** (complex behaviour = one legible direction); **sobering for safety**
  (open-weights guardrails are a thin removable layer).
- Steering's niche: a **research instrument**, a **runtime knob**, and — with probing — a **monitor +
  intervention** pair.

---

## 7. Check Your Understanding

1. Give two reasons to edit a model instead of fine-tuning it.
2. What technique did ROME use to locate facts, and which earlier topic is it from? Where do facts live?
3. Explain the "MLP as key-value store" interpretation. What's the key and what's the value?
4. What does it mean that an edit *generalizes*? Why is "the model now says Rome" insufficient evidence?
5. Define efficacy, generalization, and specificity. Which is hardest, and why?
6. Describe activation steering in four steps. What's remarkable about what it *doesn't* need?
7. Why does steering work at all? Which hypothesis does it confirm, and how directly?
8. What happens when the steering coefficient is too large?
9. Explain the refusal-direction result. Why is it simultaneously great news and bad news?
10. What does the refusal result imply for the open-weights debate? (Answer empirically, not politically.)
11. Compare prompting / steering / editing / fine-tuning on cost, precision, and persistence.

**Try it hands-on:**
- Run the steering snippet. Sweep the coefficient: `0 → 5 → 15 → 50`. Watch the behaviour shift and then
  collapse into obsessive nonsense. **You have just controlled a neural network by adding a vector to it.**
- Take the **honesty direction** you computed in topic 05 and *steer* with it. Reading a concept and writing
  it are the same vector — that's the punchline of these two notes.
- Sweep the layer. Find where steering works best, and compare it to where your probe was most accurate in
  topic 05. Do they agree?

---

### What's next
→ **07 · Alignment Techniques** — the top-down half: how RLHF, Constitutional AI, and DPO actually try to
make models good, and where each one leaks.

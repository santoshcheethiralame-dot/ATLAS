# 04 · Superposition & Sparse Autoencoders

> **Read top to bottom.** This note contains the field's **biggest obstacle** and its **most exciting
> recent progress.** The obstacle: neurons don't mean one thing, so you can't just read them. The
> progress: **sparse autoencoders (SAEs)**, which pull clean, interpretable features back out of the mess.
> If you read one note in this track for research relevance, make it this one.
>
> **Prerequisite:** topic 02 (residual stream, features).

---

## 1. The problem: polysemanticity

Topic 02 sold you a dream: find the feature, read the circuit. Then you actually look at a neuron in a real
language model and find it fires on:

> academic citations · English dialogue · HTTP requests · Korean text

**What?** That's not a concept. That's four unrelated things sharing one neuron. This is
**polysemanticity** — a neuron responding to multiple unrelated features — and it is *everywhere*. It's the
main reason you can't just read a network neuron by neuron.

For years this looked like a fatal problem. Then *Toy Models of Superposition* explained **why** it happens
— and the explanation is beautiful.

---

## 2. Superposition: the explanation

### 2.1 The core insight
The model wants to represent **far more features than it has dimensions.**

Think about it: a language model plausibly tracks *millions* of concepts (every entity, every syntactic
pattern, every topic, every style). But its residual stream might be 512 or 4,096 dimensions wide. **You
cannot fit a million orthogonal directions into 4,096 dimensions.** It's geometrically impossible.

So what does the model do? **It cheats — and the cheat works because of sparsity.**

### 2.2 Why sparsity makes the cheat work
Here's the key observation: **almost all features are almost always off.** The "Golden Gate Bridge"
feature is inactive in 99.999% of text. The "Korean text" feature is off in English documents.

So the model packs features into **overlapping, non-orthogonal directions.** Yes, they interfere — but
they're so rarely active *simultaneously* that the interference rarely matters. The model trades a little
noise for a lot more capacity, and that's a great trade.

**The analogy — a small office with a hot-desking policy.** You have 10 desks and 100 employees. That's
fine, because on any given day only ~8 come in. Assign everyone a *dedicated* desk and you'd only fit 10
people. Let them share and you fit 100. Collisions happen occasionally, and you tolerate them because the
capacity gain is enormous.

**That's superposition:** more features than dimensions, packed in because they're sparse, at the cost of
occasional interference.

### 2.3 What the toy models showed
Training tiny models on synthetic data with known features, researchers found:
- **With dense features** (usually active) → the model gives each an orthogonal dimension. Neurons are
  clean and monosemantic. **Interpretability is easy.**
- **As features get sparser** → the model starts packing them in superposition. Neurons become
  polysemantic. **Interpretability gets hard.**
- The features arrange into **beautiful geometric structures** (pentagons, tetrahedra — packing problems!)
  to minimize interference.
- **There's a phase change** — a point where the model flips from "give it a dimension" to "superpose it."

**The conclusion that reframed the field:** *polysemanticity isn't sloppiness or a bug.* **It's the optimal
solution to a capacity problem.** Models are *supposed* to do this. Which means we can't wish it away —
we have to undo it.

> **The reframe:** the network isn't computing in the basis of neurons at all. **The neuron basis is not
> the feature basis.** Reading neurons is like reading a compressed file byte-by-byte. You need to
> decompress first.

---

## 3. The solution: Sparse Autoencoders (SAEs)

If features are **compressed** into fewer dimensions, then to read them we need to **decompress** —
project the activations back into a *bigger* space where each feature gets its own direction again.

That's exactly what a sparse autoencoder does. And it's a lovely idea because it takes two things you
already know and combines them.

### 3.1 The architecture (you already know both halves)
An **autoencoder** compresses and reconstructs (an encoder → a bottleneck → a decoder). An SAE inverts the
usual shape:

```
   model activations          SPARSE, WIDE hidden layer            reconstruction
      (d = 512)        ──►        (d = 16,384 — BIGGER!)     ──►      (d = 512)
                        encode    only a few active at once    decode
                                  ↑
                          each dimension ≈ ONE interpretable feature
```

Two constraints do all the work:
1. **Wider, not narrower** — the hidden layer is *much larger* than the input (e.g. 32×). We're
   **de**compressing, giving features room to separate.
2. **Sparsity penalty** — an L1 penalty (**yes, the same L1 from ML topic 03!**) forces almost all hidden
   units to be **zero** for any given input. Only a handful may fire.

The loss is just: `reconstruction error + λ · (L1 sparsity penalty)`. That's it.

**Why those two constraints produce interpretable features:** the SAE must reconstruct the activation
using only *a few* of its many available directions. The cheapest way to do that is to **learn the actual
underlying features** — the things that genuinely are sparse and reusable. It's **dictionary learning**:
find a dictionary of basis "atoms" such that every activation is a sparse combination of them.

> **The one-line summary: superposition compressed the features; the SAE decompresses them.** L1 sparsity
> is what makes the decompression pick out real, meaningful directions instead of arbitrary ones.

### 3.2 Does it work? (Towards Monosemanticity → Scaling Monosemanticity)
**Yes, strikingly.** *Towards Monosemanticity* (2023) trained SAEs on a small model and got features that
were **clean, specific, and human-interpretable** — dramatically more so than neurons.

Then *Scaling Monosemanticity* (2024) did it on **Claude 3 Sonnet**, a real production model, and found
**millions** of features — including abstract, multilingual, multimodal ones (a "code error" feature firing
across programming languages; a "Golden Gate Bridge" feature firing on the text *and* on images of it).

The results were **causal**, not just correlational (topic 02's standard):
- **Clamp** the Golden Gate feature high and the model becomes obsessed with the bridge — it says it *is*
  the bridge. (This became "Golden Gate Claude", a public demo — a genuinely delightful piece of science
  communication.)
- Features for **deception, sycophancy, bias, and dangerous content** were found — safety-relevant concepts,
  identified as directions you can measure and manipulate.

**Why this is the field's most exciting result:** it's a **scalable, unsupervised** method that produces
interpretable units in **frontier models.** No hand-picking behaviours, no months per circuit. That's the
first plausible path from "interpret toy models" to "interpret the models people actually deploy."

---

## 4. The honest limitations (do not skip this)

SAEs are exciting, not solved. The field is actively arguing about them:

- **Reconstruction isn't free** — replacing activations with SAE reconstructions **hurts model performance**
  a bit. So the SAE isn't capturing everything.
- **Dead features** — many SAE features never fire at all. Wasted capacity, and an active engineering
  problem.
- **Feature splitting** — train a bigger SAE and one feature splits into several finer ones. So... what's
  the "real" number of features? Is there a canonical decomposition at all, or is it dictionary-size
  dependent? **Unresolved, and philosophically uncomfortable.**
- **How do you evaluate an SAE?** There's no ground truth. Proxies (L0 sparsity, reconstruction loss,
  auto-interp scores) all have flaws. Measuring "interpretability" objectively is itself an open problem.
- **We have features, not circuits.** SAEs give us a *vocabulary*; assembling that vocabulary into
  *algorithms* (circuits between features across layers) is the harder next step, and only starting.
- **Recent scepticism is real** — some 2024–25 work questions whether SAE features are as principled or as
  useful for downstream tasks as hoped. **This is a live scientific debate, not settled doctrine.** Treat
  anyone who's certain in either direction with suspicion.

> **The honest summary:** SAEs are the most promising attack on superposition we have, they demonstrably
> produce useful and causally-verified features at frontier scale, and **they are not the final answer.**

---

## 5. Code

```python
# A sparse autoencoder, in full. It really is this simple.
import torch, torch.nn as nn

class SparseAutoencoder(nn.Module):
    def __init__(self, d_model=512, d_hidden=16384):     # NOTE: hidden is 32x WIDER — decompressing
        super().__init__()
        self.enc = nn.Linear(d_model, d_hidden)
        self.dec = nn.Linear(d_hidden, d_model)

    def forward(self, x):
        f = torch.relu(self.enc(x - self.dec.bias))      # feature activations (mostly zero)
        return self.dec(f), f

def loss_fn(x, x_hat, f, l1_coeff=1e-3):
    recon = (x - x_hat).pow(2).sum(-1).mean()            # reconstruct the activation...
    sparsity = l1_coeff * f.abs().sum(-1).mean()         # ...using as FEW features as possible (L1!)
    return recon + sparsity                              # that tension is what makes features meaningful

# Train it on millions of cached activations from one layer of a real model.
# Then interpret each feature by finding the inputs that activate it most.
```

```python
# In practice, use SAELens + pretrained SAEs rather than training your own:
# from sae_lens import SAE
# sae, _, _ = SAE.from_pretrained(release="gpt2-small-res-jb", sae_id="blocks.8.hook_resid_pre")
# _, cache = model.run_with_cache(text)
# features = sae.encode(cache["blocks.8.hook_resid_pre"])   # → which features fired on this text?
```

---

## 6. Key Takeaways

- **Polysemanticity** (one neuron, many unrelated concepts) is everywhere and blocks naive interpretation.
- **Superposition explains why:** models represent **far more features than they have dimensions**, packing
  them into **overlapping directions**. This works *because features are sparse* (almost always off), so
  interference is rare. **The hot-desking office.**
- **This is optimal, not sloppy** — models are supposed to do it. Therefore: **the neuron basis is not the
  feature basis.** You must decompress before you can read.
- **Sparse autoencoders decompress it:** a **much wider** hidden layer (giving features room) + an **L1
  sparsity penalty** (forcing only a few to fire) = **dictionary learning** that recovers clean,
  interpretable features. Loss = `reconstruction + λ·L1`.
- **It works at frontier scale** — *Scaling Monosemanticity* found **millions** of interpretable features
  in Claude 3 Sonnet, including safety-relevant ones (deception, sycophancy), and verified them **causally**
  (clamp the feature → change the behaviour → Golden Gate Claude).
- **Why it's the most exciting result in the field:** it's **scalable and unsupervised** — a plausible path
  from toy models to deployed ones.
- **But it's unsolved:** imperfect reconstruction, dead features, **feature splitting** (no canonical
  feature count), no good evaluation metric, **features ≠ circuits**, and genuine ongoing scepticism.

---

## 7. Check Your Understanding

1. What is polysemanticity? Give the classic example of a neuron firing on unrelated things.
2. Explain superposition. Why does a model do this — what constraint forces it?
3. Why does **sparsity** make superposition a good trade? Use the hot-desking analogy.
4. Why is "polysemanticity is a bug/sloppiness" the wrong framing?
5. What does "the neuron basis is not the feature basis" mean, and what does it imply for interpretability?
6. Describe an SAE's architecture. Why is the hidden layer **wider** than the input — isn't that backwards
   for an autoencoder?
7. What are the two terms of the SAE loss, and what does each force? Which ML-track concept is the L1 term?
8. Why do those two constraints together produce *interpretable* features rather than arbitrary directions?
9. What did *Scaling Monosemanticity* demonstrate, and what makes its evidence **causal** rather than
   correlational?
10. Explain feature splitting and why it's philosophically awkward.
11. Give three honest limitations of SAEs today.

**Try it hands-on:**
- Use **Neuronpedia** to browse real SAE features from a real model. Find one that's obviously meaningful,
  and one that's confusing. That mix *is* the current state of the art.
- Load a pretrained SAE with **SAELens**, run some text through, and list which features fired. Then find
  the max-activating examples for a feature and try to name it yourself.
- Read *Toy Models of Superposition*'s interactive figures. Watching features rearrange into geometric
  shapes as sparsity increases is the best intuition-builder in the field.

---

### What's next
→ **05 · Probing & Representation Engineering** — the top-down cousin: instead of decomposing everything,
just ask "is concept X in there?" and go looking for it directly.

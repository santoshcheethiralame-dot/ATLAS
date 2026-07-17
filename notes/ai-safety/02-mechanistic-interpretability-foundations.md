# 02 · Mechanistic Interpretability Foundations

> **Read top to bottom.** This is the paradigm-setting note for the bottom-up half of the track. The core
> claim of mechanistic interpretability is audacious: **a trained neural network is a computer program that
> nobody wrote, and we can reverse-engineer it.** Not "explain it with a plausible story" — actually
> understand the algorithm it's running. Explained plainly, but this one is genuinely deep.
>
> **Prerequisite:** DL topic 07 (Transformers). You need attention, Q/K/V, and layers to be second nature.

---

## 1. The core idea: a network is a program

Normally we think of a trained model as a black box: inputs go in, magic happens, outputs come out. Mech
interp rejects that framing:

> Training is a **search over programs.** Gradient descent found some weights, and those weights *implement
> an algorithm.* The algorithm is sitting right there, fully visible, written in the world's worst
> programming language. Our job is to read it.

**The analogy: reverse-engineering a compiled binary.** You have the machine code (weights) and no source
and no comments. You can run it, watch registers change, and patch bytes. Slowly you work out: "this
subroutine parses the header; that one validates a checksum." Mech interp is that, for a network. The
weights are the binary; the activations are the registers.

**Why bother when we have probes and evals?** Because of topic 01, §2.3: **behaviour underdetermines
mechanism.** Two models can behave identically on everything you tested and be running different
algorithms — one that generalizes and one that doesn't. Only looking inside can distinguish them. Mech
interp is the bet that we can get *guarantees* instead of *reassurance*.

---

## 2. The two foundational objects: Features and Circuits

Everything in this field is built on two concepts, from the founding *Zoom In* work on vision models:

### 2.1 Features
A **feature** is a property of the input that the network represents internally — a "concept" it has
learned to detect.

In a vision model, researchers found actual, verifiable features: **curve detectors**, **high-low frequency
detectors**, and later **car detectors** built from **wheel** and **window** features. In a language model:
a feature for "this text is in French," "the previous token was a quotation mark," "this is the Golden Gate
Bridge."

The claim isn't philosophical — it's empirical. You can find the feature, show what activates it, and show
what happens when you turn it off.

### 2.2 Circuits
A **circuit** is a **connected subgraph of the network that implements an algorithm** — features wired
together to compute something.

The *Zoom In* example is gorgeous and worth holding onto: a **car detector** neuron is built from a
**wheel** feature (looked for at the bottom) and a **window** feature (looked for at the top). You can read
the weights and *see* that structure: positive weight to wheels-below, positive weight to windows-above.
**That's a circuit — an algorithm, in weights, that a human can state in a sentence.**

> **The bet of the whole field:** models are made of **features**, connected into **circuits**, and both are
> **universal enough** to be worth cataloguing (the same features appear across models and even across
> architectures — e.g. curve detectors show up everywhere).

---

## 3. The transformer's anatomy, interp-style

You know the Transformer from DL topic 07. Mech interp reframes it in a way that makes it tractable. This
reframing is the single most useful thing in this note.

### 3.1 The residual stream is a shared bus
Don't picture a transformer as "layers that transform data." Picture it as:

> **A `d_model`-dimensional "residual stream" running from input to output — a shared communication
> channel. Every attention head and MLP *reads* from it, *computes* something, and *adds* its result back
> in.**

```
 embed ──►  ┌──────────────── RESIDUAL STREAM (the bus) ─────────────────► unembed → logits
            │      ▲            │      ▲             │      ▲
          read   add          read   add          read    add
            │      │            │      │             │      │
          [attn 0]            [ mlp 0 ]            [attn 1]  ...
```

**Why this reframe is powerful:**
- Because components **add** to the stream (residual connections!), their contributions are **linear and
  separable** — you can ask "how much did head 7 contribute to this output?" and *actually decompose it*.
- Layers aren't a pipeline; they're **parallel contributors** to a shared workspace, communicating by
  writing to and reading from subspaces of the stream.
- The residual stream has limited dimensions, so components must **share** it — which leads directly to
  **superposition** (topic 04).

### 3.2 What the components do
- **Attention heads — move information between positions.** A head decides *where* to read from (via
  Q·K) and *what* to copy (via V·O). Key insight: **each head acts independently and adds its own
  contribution** — so heads can be studied one at a time.
- **MLPs — process information at a position.** Roughly, "compute a function of what's here." Widely
  believed to be where much factual knowledge lives (see ROME, topic 06).
- **QK circuit vs OV circuit** — the useful decomposition: **QK decides *where to look*; OV decides *what
  to write* once you look there.** Analysing them separately makes heads legible.

### 3.3 Logit lens — the cheapest trick in the book
Since everything writes to one stream, and the final unembedding just reads that stream — **you can apply
the unembedding at *any* layer** and see what the model would predict if it stopped there. The **logit
lens**. You watch the prediction *form* across layers. Crude, sometimes misleading, and a great first look.

---

## 4. The techniques (the actual craft)

### 4.1 Observation isn't enough — you need *causal* evidence
The classic mistake: find a neuron that lights up on "France," declare it the France neuron, publish. But
**correlation isn't mechanism.** It might be a coincidence, an artifact, or one of a hundred things that
co-fire. The field's rigour comes from **intervention**: *change* something and see if the behaviour
changes.

### 4.2 Activation patching (the core technique) ⭐
The workhorse. The idea is beautifully simple:

1. Run the model on a **clean** prompt: *"The Eiffel Tower is in"* → predicts **" Paris"**.
2. Run it on a **corrupted** prompt: *"The Colosseum is in"* → predicts **" Rome"**.
3. Now run the **corrupted** prompt again, but at one specific location (this layer, this position, this
   head) **paste in the activation from the clean run.**
4. **Does the output flip back to " Paris"?**
   - **Yes** → that location *carries the information* that decides the answer. You've found a causal
     component.
   - **No** → it doesn't matter for this behaviour.

Sweep this over every layer/position/head and you get a **causal map** of which components matter. This is
the technique. (Also called causal tracing / interchange intervention. **Attribution patching** is a fast
gradient-based approximation for when the full sweep is too expensive.)

**Why it's rigorous:** you're not asking "what correlates?" — you're asking "what *causes*?" That's the
difference between mech interp and vibes.

### 4.3 Ablation
Zero out (or mean-ablate) a component and see what breaks. Blunter than patching. ⚠️ **Careful:** ablation
takes the model *off-distribution* (a zeroed head is a state it never saw in training), so results can
mislead. **Mean-ablation** (replace with the average over a dataset) is usually safer than zero-ablation.

### 4.4 Direct logit attribution
Because the stream is additive, you can compute exactly **how much each component pushed the final logit
for a given token** — decomposing the answer into per-head contributions. Cheap, exact, very useful.

### 4.5 The workflow in practice
1. **Pick a narrow, crisp behaviour** (not "how does it reason" — rather "how does it close a bracket?").
2. **Build a clean/corrupted prompt pair** that isolates exactly that behaviour.
3. **Patch** to localize the responsible components.
4. **Read the weights** of those components to work out the algorithm.
5. **Validate** — make a prediction from your hypothesis and test it (e.g. "if I'm right, this ablation
   should do X").

> **The hardest part is step 1.** The field makes progress on *tiny, specific* behaviours because those are
> the only ones you can nail down. Choosing a well-posed question is most of the skill.

---

## 5. The tools

- **TransformerLens** — the standard library. Loads open models and gives you hooks to read/write any
  activation at any point. Built for exactly this workflow.
- **nnsight / pyvene** — alternatives, better for very large models.
- **Neuronpedia** — browse real features from real models in your browser. Great for intuition.
- **ARENA curriculum** — the hands-on exercises that actually teach this. If you're serious, do ARENA.
- **Neel Nanda's guides & videos** — the standard on-ramp; watching someone *do* interp is worth many
  papers.

```python
# TransformerLens: the whole paradigm in a few lines.
from transformer_lens import HookedTransformer
model = HookedTransformer.from_pretrained("gpt2-small")

clean  = "The Eiffel Tower is in"        # → " Paris"
corrupt = "The Colosseum is in"          # → " Rome"

# 1. Cache every activation from the clean run
_, clean_cache = model.run_with_cache(clean)

# 2. Re-run the CORRUPTED prompt, but paste in one clean activation
def patch_resid(activation, hook, layer):
    activation[:, -1, :] = clean_cache[f"blocks.{layer}.hook_resid_post"][:, -1, :]
    return activation

for layer in range(model.cfg.n_layers):
    logits = model.run_with_hooks(
        corrupt,
        fwd_hooks=[(f"blocks.{layer}.hook_resid_post", lambda a, h, l=layer: patch_resid(a, h, l))],
    )
    # 3. Did the answer flip back to " Paris"? If yes → this layer carries the fact.
    print(layer, logits[0, -1, model.to_single_token(" Paris")].item())
```

---

## 6. The honest state of the field

Do not let anyone tell you this is solved:
- **It works best on small models and narrow behaviours.** Complete, verified circuits exist in GPT-2-small,
  not in frontier models.
- **It doesn't scale yet.** Understanding one circuit can take a researcher months. Frontier models have
  billions of parameters and (post-SAE) millions of features.
- **Superposition makes neurons illegible** (topic 04 — the biggest obstacle, and SAEs are the leading
  attack on it).
- **"Interpretability illusions"** are real — you can find a satisfying story that turns out to be wrong.
  This is exactly why causal methods (patching) beat observational ones.
- **The field is young.** Most of it postdates 2020. Which is also the good news: **it is unusually easy to
  do novel work here** (topic 10).

---

## 7. Key Takeaways

- **A trained network is a program nobody wrote** — mech interp reverse-engineers the algorithm from the
  weights. It matters because **behaviour underdetermines mechanism**; only the internals distinguish "right
  for the right reason" from "right by luck."
- The two foundational objects: **features** (concepts the model represents) and **circuits** (features
  wired into an algorithm — e.g. wheels + windows → car detector).
- **Reframe the transformer as a residual stream: a shared bus that every head and MLP reads from and
  *adds* to.** Because contributions are **additive**, they're **separable** — this is what makes
  decomposition possible. **Attention moves information between positions; MLPs process it at a position.**
  **QK = where to look; OV = what to write.**
- **Correlation isn't mechanism.** The field's rigour comes from **causal intervention** — above all
  **activation patching**: run clean, run corrupted, paste a clean activation into the corrupted run, and
  see if the output flips. That localizes *causally responsible* components.
- The workflow: **pick a tiny crisp behaviour → clean/corrupt pair → patch to localize → read the weights →
  validate a prediction.** Picking the question is the hard part.
- Tools: **TransformerLens**, Neuronpedia, ARENA. **Honest status:** works on small models and narrow
  behaviours; doesn't scale yet; superposition is the big obstacle; the field is young and wide open.

---

## 8. Check Your Understanding

1. State the core claim of mech interp. Use the "compiled binary" analogy.
2. Why isn't behavioural testing enough? (Tie back to topic 01, §2.3.)
3. Define feature and circuit. Explain the car-detector circuit and why it's such a satisfying example.
4. Explain the residual stream as a "shared bus." Why does *additivity* matter so much for interpretability?
5. What do attention heads do vs MLPs? What's the QK/OV split?
6. What is the logit lens, and why does the residual-stream view make it possible?
7. Walk through activation patching step by step on the Eiffel Tower example. What does a "yes, it flipped"
   result prove that a correlation doesn't?
8. Why can zero-ablation mislead you? What's a safer variant?
9. Why does the field study "how does it close a bracket?" instead of "how does it reason?"
10. Give three honest limitations of mech interp today.

**Try it hands-on:**
- Install TransformerLens, load `gpt2-small`, and run the patching snippet above. Find the layer where the
  "Paris" information lives. **You will have done real mechanistic interpretability in about 20 lines.**
- Use the logit lens: print the model's top prediction at *every* layer for one prompt and watch the answer
  crystallize. It's a genuinely eerie thing to see.
- Browse Neuronpedia for 15 minutes. Find a feature that surprises you.

---

### What's next
→ **03 · Circuits & Attention Analysis** — the field's greatest hits: induction heads (the circuit behind
in-context learning) and a fully reverse-engineered circuit in a real model.

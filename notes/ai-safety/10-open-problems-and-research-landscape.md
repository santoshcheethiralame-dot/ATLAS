# 10 · Open Problems & Research Landscape

> **The final note — read top to bottom.** You now know what the field knows. This note is about what it
> *doesn't*, and how to actually contribute. Unlike every other track in ATLAS, the honest end-state here
> isn't "now you can build it" — it's **"now you can work on the parts nobody has solved."** That's an
> unusual and genuinely exciting position to be in.

---

## 1. The unusual thing about this field

Most of what you've studied in ATLAS is **mature**: gradient descent works, transformers work, RAG works.
You learn the established thing and apply it.

**This field is not that.** Most of mechanistic interpretability postdates 2020. Superposition was
articulated in 2022; SAEs at scale in 2024. **The foundational papers are a few years old and the people
who wrote them are still actively arguing about what they mean.**

That has three consequences worth internalizing:
1. **You can reach the frontier fast.** A determined person can go from "what's a transformer?" to "reading
   the literature and finding gaps" in months, not a decade. This is close to unique among technical fields.
2. **There's an enormous surface of unclaimed problems** — genuinely important ones, not scraps.
3. **You should hold everything loosely.** Some of what's in these notes will look wrong in three years.
   That's not a flaw in the notes; it's what a young field looks like.

---

## 2. The open problems (organized by where they hurt)

### 2.1 Interpretability doesn't scale
**The problem:** understanding one circuit can cost a researcher months (topic 03). Frontier models have
billions of parameters and millions of features. **The gap between our methods and our targets is many
orders of magnitude.**

**Open:** automating circuit discovery · **auto-interpretability** (using models to interpret models — which
raises an obvious and uncomfortable circularity: who interprets the interpreter?) · finding abstractions
that let us skip low-level detail.

### 2.2 We have features, not circuits (the biggest SAE gap)
SAEs (topic 04) gave us a **vocabulary** — millions of features. But a dictionary is not a grammar.
**How do features connect into computations across layers?** That's the actual goal, and it's barely
started. **This is probably the highest-value open problem in mech interp right now.**

### 2.3 SAEs themselves are unresolved
From topic 04: **feature splitting** (no canonical feature count — is there even a "true" decomposition?) ·
**dead features** · imperfect reconstruction · **no good evaluation metric** (how do you objectively measure
"interpretability"?) · and live scepticism about whether SAE features are as principled or downstream-useful
as hoped.

### 2.4 Superposition might not be the whole story
The linear representation hypothesis (topic 05) is a *hypothesis*. Some concepts may be non-linear,
multi-dimensional, or represented in ways our tools can't see. **Our methods assume the thing they're
looking for.** That's a real epistemological worry.

### 2.5 Scalable oversight is unsolved
Topic 07's central problem: **what happens when the model knows more than the evaluator?** Debate,
weak-to-strong, ELK — all promising, none solved. This is the one that most people think actually matters.

### 2.6 Evaluation has a hard ceiling
Topic 08: evals measure a **lower bound**; **Sleeper Agents** proved behavioural testing can't find what it
wasn't looking for. **We do not have a way to establish that a model *doesn't* have a hidden behaviour.**

### 2.7 Introspection and faithfulness
Topic 09: **can we get trustworthy self-reports?** Can we detect confabulation reliably? Can we measure the
**internal-vs-stated gap** at scale? Almost everything here is open.

### 2.8 Robustness
No model is robust to a determined attacker (topic 08). Jailbreaks are searchable and transferable. Nobody
has a real solution — only rising costs of attack.

### 2.9 The uncomfortable meta-problem
**Capabilities are advancing faster than interpretability.** We understand GPT-2-small pretty well. We do
not understand the models actually deployed to hundreds of millions of people. **That gap is widening, not
closing.** Anyone honest in this field will tell you this.

---

## 3. Where the field is moving

Directions rather than predictions (topic-12-of-GenAI logic: names go stale, shapes don't):
- **From features to circuits** — assembling the SAE vocabulary into algorithms. The obvious next step.
- **Automation** — using models to do interpretability at scale, because humans can't.
- **Interpretability that pays rent** — pressure to show interp does something evals can't: catch a real
  backdoor, debug a real failure, ship a real safeguard. **"Does interp actually help?" is a live and fair
  challenge**, and answering it is high-status work.
- **Reasoning models** — CoT-trained models raise topic 09's stakes enormously. If the model "thinks" in
  visible tokens, is *that* faithful? (Early evidence: not reliably.) **This is arguably the most important
  new interpretability surface.**
- **Agents** — as models take actions (GenAI topic 07), interpretability and oversight get sharper teeth
  and higher stakes.
- **Evals maturing into governance** — RSPs, third-party auditing, standards.

---

## 4. How to actually contribute

The field's best-kept non-secret: **it is unusually easy to do novel work here.** No lab required.

**The concrete on-ramp:**
1. **Do ARENA** (or Neel Nanda's guide). Hands-on exercises, not passive reading. This is the standard path
   and it works.
2. **Replicate a paper.** Reproduce induction heads (topic 03). Train a small SAE (topic 04). **Replication
   teaches more than reading, and produces something publishable-adjacent.**
3. **Pick from "200 Concrete Open Problems in Mechanistic Interpretability."** It is literally a list of
   research projects, graded by difficulty, written to be picked up by newcomers. **Most fields don't have
   this. Use it.**
4. **Write up what you find** — a blog post, an Alignment Forum post, a LessWrong post. **This field takes
   blog posts seriously as scientific output.** No journal gatekeeping. Chris Olah's Distill articles and
   Neel Nanda's posts are cited like papers.
5. **Engage.** The Alignment Forum, MATS, ARENA, open-source interp communities. It's small and unusually
   welcoming.

**What makes a good first project:**
- **Narrow.** "How does GPT-2 do X?" not "how does reasoning work."
- **On a small open model.** GPT-2-small is the field's fruit fly for good reason.
- **Causal.** Include an intervention (topic 02), not just a correlation.
- **Falsifiable.** State a prediction your hypothesis makes, then test it.
- **Honest about negative results.** "I tried this and it didn't work, here's what I learned" is genuinely
  valuable and under-published.

> **The thing to internalize: you don't need permission.** The tools are open (TransformerLens, SAELens),
> the models are open (GPT-2, Llama, Gemma), the problems are published, and the venue is a blog post.
> **The only barrier is doing it.**

---

## 5. Reading the field well

- **Primary sources beat summaries.** This field's papers are unusually well-written (Distill,
  Transformer Circuits are *designed* to be understood, with interactive figures). **Read the actual
  papers.**
- **Beware overclaiming — in both directions.** Safety results get exaggerated ("models are deceptive!" — no,
  see topic 08 §4) and dismissed ("it's just autocomplete" — see topic 05's Othello result). **Both are lazy.
  Precision about what a result does and doesn't show is the core skill of this field**, and it's rarer than
  it should be.
- **Distinguish the four registers:** empirical findings · theoretical arguments · speculation · advocacy.
  All four appear in the same venues, often in the same post.
- **Track the debates, not just the results.** "Are SAEs principled?" is contested. "Is CoT faithful?" is
  contested. **Knowing what's contested is knowing the field.**

---

## 6. Key Takeaways

- **This field is young** — most of it postdates 2020. You can reach the frontier in **months**, there's a
  vast surface of unclaimed problems, and you should **hold current results loosely.**
- **The big open problems:** interpretability **doesn't scale** · we have **features, not circuits** (the
  top SAE gap) · **SAEs are unresolved** (feature splitting, no eval metric, live scepticism) · the **linear
  representation hypothesis might be incomplete** · **scalable oversight is unsolved** · **evals have a hard
  ceiling** (Sleeper Agents) · **introspection/faithfulness is wide open** · **nothing is robust** to
  determined attack.
- **The honest meta-problem: capabilities are outpacing interpretability, and the gap is widening.**
- **Where it's going:** features → circuits · automation · **interpretability that pays rent** ·
  **reasoning models as a new faithfulness surface** · agents · evals hardening into governance.
- **How to contribute — and you genuinely can:** do **ARENA** → **replicate** a result → pick from **"200
  Concrete Open Problems"** → **write it up as a blog post** (this field cites blog posts) → engage the
  community. Good first projects are **narrow, on small open models, causal, falsifiable, and honest about
  negatives.**
- **Read primary sources; be precise about what results do and don't show.** Overclaiming and dismissing are
  both lazy. **Knowing what's contested is knowing the field.**

---

## 7. Check Your Understanding

1. What makes this field different from every other track in ATLAS? Name the three consequences.
2. State the scaling problem for interpretability. What's the circularity risk in auto-interpretability?
3. Why is "features, not circuits" the biggest gap after SAEs? What's the dictionary/grammar analogy?
4. Name three unresolved problems with SAEs themselves.
5. Why is "our methods assume the thing they're looking for" a serious worry about the linear representation
   hypothesis?
6. What's the honest meta-problem, and why won't anyone serious deny it?
7. Why do reasoning models raise topic 09's stakes? What's the early evidence?
8. What does "interpretability that pays rent" mean, and why is it a fair challenge?
9. Describe the five-step on-ramp to contributing. Which step do most people skip?
10. What makes a good first project? Name all five properties.
11. Give an example of overclaiming *and* an example of dismissing, from earlier notes. Why are both lazy?

**Do this now:**
- Open **"200 Concrete Open Problems in Mechanistic Interpretability"** and find **one** problem you could
  start this week with `gpt2-small` and TransformerLens. Write down the specific prediction your approach
  would test. **That's a research project, and you're qualified to start it today.**

---

## 🎓 AI Safety & Interpretability Track — Complete!

You've gone from "why is this even hard?" to standing at the edge of an open field:

**why alignment is hard → mech interp foundations → circuits → superposition & SAEs → probing → steering →
alignment techniques → evals & red teaming → introspection & confabulation → open problems.**

The threads that tie it together:
1. **Behaviour underdetermines mechanism.** This is the philosophical core. Two models can act identically
   and compute differently — so testing behaviour can never be enough. **Everything bottom-up in this track
   follows from that one sentence.**
2. **Correlation isn't mechanism — intervene.** Patching, ablation, steering, causal tracing. **A finding
   without an intervention is a hypothesis.** This is the field's methodological backbone and its main
   defence against fooling itself.
3. **Concepts are directions.** The linear representation hypothesis is what makes probes, SAEs, and
   steering all work — one idea, three tools.
4. **The alignment layer is thin.** Refusal is one direction (topic 06). Backdoors survive safety training
   (topic 08). Safety training changes propensity, not capability. **This is the empirical case for
   interpretability as a safety agenda**, not an academic one.
5. **Fluent ≠ faithful.** Models generate plausible text — including about themselves. Hallucination
   (GenAI 02) and confabulation (topic 09) are the *same mechanism* pointed at the world vs at the self.
6. **Precision about claims is the core skill.** What a result shows, and what it doesn't. Sleeper Agents
   doesn't show models are deceptive. Othello-GPT doesn't show understanding. **Say the true thing, exactly.**

→ **Next in this batch:** **ML System Design** and **Reinforcement Learning**.

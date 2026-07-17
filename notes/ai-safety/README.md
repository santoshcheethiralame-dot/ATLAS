# AI Safety & Interpretability — Detailed Notes

Beginner-friendly study notes for the AI Safety & Interpretability track — written like a patient teacher.
**Prerequisite: DL topic 07 (Transformers)** must be solid; GenAI topics 02 and 06 help. One file per
topic, mapped 1:1 to the app's `categorizedAISafetyContent.js` sections. Each note carries: plain-language
intuition + analogies → mechanisms explained in words → code → honest limitations → "check your
understanding" quiz + hands-on exercises.

> Unlike the other tracks, this field is **young and unsolved**. These notes are deliberate about
> separating what's established from what's contested — and about what results do *and don't* show.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [Introduction to AI Safety & Alignment](01-introduction-to-ai-safety-and-alignment.md) | Alignment vs interpretability, capability≠alignment, **Goodhart & specification gaming**, outer/inner misalignment, near-term vs speculative risk |
| 02 | [Mechanistic Interpretability Foundations](02-mechanistic-interpretability-foundations.md) | Networks as programs, **features & circuits**, the **residual stream as a shared bus**, QK/OV, logit lens, **activation patching** |
| 03 | [Circuits & Attention Analysis](03-circuits-and-attention-analysis.md) | **Induction heads** (and the in-context-learning phase change), the **IOI circuit**, backup heads & why ablation can lie |
| 04 | [Superposition & Sparse Autoencoders](04-superposition-and-sparse-autoencoders.md) | Polysemanticity, **superposition** (the hot-desking office), **SAEs** as decompression, Scaling Monosemanticity, honest limitations |
| 05 | [Probing & Representation Engineering](05-probing-and-representation-engineering.md) | Linear probes, the **Linear Representation Hypothesis**, **Othello-GPT**, methodology traps, contrastive directions, **CCS** |
| 06 | [Model Editing & Activation Steering](06-model-editing-and-activation-steering.md) | **ROME** & MLPs as key-value stores, **activation steering**, and **refusal is a single direction** |
| 07 | [Alignment Techniques](07-alignment-techniques.md) | SFT → **RLHF** (and where it leaks: reward hacking, sycophancy), **Constitutional AI**, **DPO**, **scalable oversight** (debate, W2SG, ELK) |
| 08 | [Evaluations, Red Teaming & Dangerous Capabilities](08-evaluations-red-teaming-and-dangerous-capabilities.md) | Measuring an absence, **capability vs propensity**, jailbreaks & transferable attacks, ⭐**Sleeper Agents**, Responsible Scaling |
| 09 | [Introspection, Confabulation & Faithfulness](09-introspection-confabulation-and-faithfulness.md) | ⭐ **The crux:** reporting vs inventing, human confabulation, **unfaithful chain-of-thought**, self-knowledge evidence, the **identification problem** |
| 10 | [Open Problems & Research Landscape](10-open-problems-and-research-landscape.md) | What's unsolved, where it's moving, and **a concrete on-ramp to contributing** |

**Recurring threads across the track:** **behaviour underdetermines mechanism** · **correlation isn't
mechanism — intervene** · **concepts are directions** (probes, SAEs, steering are one idea, three tools) ·
**the alignment layer is thin** · **fluent ≠ faithful** · **precision about what a result does and doesn't
show is the core skill.**

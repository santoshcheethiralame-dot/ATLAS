# Generative AI — Detailed Notes

Beginner-friendly study notes for the Generative AI track — written like a patient teacher. Assumes the
**Transformer** basics from the Deep Learning track (topic 07). One file per topic, mapped 1:1 to the
app's `categorizedGenAIContent.js` sections. Each note carries: plain-language intuition + analogies →
mechanisms explained in words → code → gotchas → "check your understanding" quiz + hands-on exercises.

> Three of these topics (01, 11, 12) are *resource collections* in the app rather than concepts, so their
> notes are **orientation guides** — how to choose a path, what to build, and how to stay current.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [Courses and Tutorials](01-courses-and-tutorials.md) | *Orientation:* what GenAI is, prerequisites, Builder vs Researcher paths, learning order, avoiding tutorial hell |
| 02 | [Transformer Fundamentals](02-transformer-fundamentals.md) | Tokens, context windows, pretraining vs post-training, autoregressive generation, temperature/top-p, **why hallucinations happen**, scaling laws |
| 03 | [Prompt Engineering](03-prompt-engineering.md) | Specificity, roles, formats, **few-shot/in-context learning**, **chain-of-thought**, ReAct, chaining, prompt injection, treating prompts as code |
| 04 | [RAG](04-rag.md) | The open-book-exam idea, chunk→embed→store→retrieve→generate, chunking strategies, **hybrid search + reranking**, RAG vs fine-tuning, RAG evaluation |
| 05 | [Vector Databases & Embeddings](05-vector-databases-and-embeddings.md) | Embeddings as "GPS for meaning", **cosine similarity**, ANN/**HNSW**, metadata filtering, choosing a vector DB |
| 06 | [Fine-tuning & PEFT](06-fine-tuning-and-peft.md) | When (not) to fine-tune, SFT, **LoRA** & **QLoRA**, quantization, **RLHF vs DPO**, dataset quality |
| 07 | [AI Agents & Agentic Workflows](07-ai-agents-and-agentic-workflows.md) | The **ReAct loop**, tool/function calling, MCP, memory, agent patterns, **compounding errors**, the **lethal trifecta** |
| 08 | [Multimodal Models](08-multimodal-models.md) | The shared-embedding-space insight, **CLIP** & contrastive learning, vision-language models, **diffusion**, Whisper |
| 09 | [LLM Evaluation & Benchmarks](09-llm-evaluation-and-benchmarks.md) | Why eval is hard, benchmarks vs **your own eval set**, deterministic checks, **LLM-as-a-judge**, RAG metrics, red teaming |
| 10 | [Deployment & Production](10-deployment-and-production.md) | API vs self-host, **vLLM**, quantization, **TTFT/streaming**, **prompt caching** & cost control, reliability, guardrails, observability |
| 11 | [Implementation Guides](11-implementation-guides.md) | *Orientation:* the **projects ladder** — what to build, in what order, from prompt app → RAG → agent → ship it |
| 12 | [Resources & Latest Trends](12-resources-and-latest-trends.md) | *Orientation:* a durable trend map, a sustainable keeping-up routine, high-signal sources |

**Recurring threads across the track:** try the cheap thing first (prompt → RAG → fine-tune) ·
**RAG for knowledge, fine-tuning for behaviour** · hallucination is inherent, so engineer around it ·
evaluation separates a demo from a product · use the least agentic thing that works.

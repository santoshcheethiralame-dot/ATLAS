# 11 · Implementation Guides — The Projects Ladder

> **This topic in the app is a collection of tutorials and project guides**, so this note isn't a lesson
> on a concept — it's a **build plan.** Knowledge you don't use evaporates. This is the ladder of projects
> that turns everything from topics 01–10 into actual skill, in the order that builds on itself.

---

## 1. Why building matters more than reading

You can read all ten previous notes and still be unable to ship anything. Understanding RAG conceptually
takes 20 minutes; discovering that **your chunking strategy silently ruins retrieval** takes building it
once. The gap between "I know what RAG is" and "I can make RAG work on messy real documents" is entirely
made of projects.

**The rule from topic 01, restated:** for every hour of course/reading, spend two hours building.

**How to build so it sticks:**
- **Ship something ugly and finished** over something beautiful and abandoned. A finished ugly thing
  teaches you the whole pipeline — including deployment, which is where most learning hides.
- **Use your own data.** A RAG bot over *your* notes/PDFs is 10× more motivating (and more instructive)
  than one over a toy dataset.
- **Break it on purpose.** Set `chunk_size=50`. Remove the "say I don't know" line. Crank temperature to
  1.5. You learn the *shape* of the failure, which is what makes you good at debugging later.
- **Write down what surprised you.** That's the real learning.

---

## 2. The Ladder (build these in order)

Each rung uses the previous one's skills and adds exactly one new hard thing.

### 🪜 Rung 1 — The Prompt App *(topics 02–03)*
**Build:** a single-purpose tool — an email-tone rewriter, a code explainer, a meeting-notes summarizer.
Just prompt engineering + one API call, with a tiny UI (Streamlit/Gradio is fine).
**New skill:** calling an API, system prompts, few-shot examples, temperature, streaming.
**Done when:** it's genuinely useful to you, and you've tuned the prompt against ~10 test inputs.
**The lesson:** how much you can achieve with *only* a good prompt. Most people skip straight past this
rung and over-engineer forever after.

### 🪜 Rung 2 — Structured Extraction *(topic 03)*
**Build:** turn messy text into clean data — parse invoices/resumes/reviews into strict JSON.
**New skill:** structured output/JSON mode, schema validation, handling malformed responses.
**Done when:** it produces valid schema-conforming JSON on 50/50 messy inputs, including weird ones.
**The lesson:** LLMs as a *data pipeline component*, not a chatbot. This is a huge chunk of real-world
GenAI work and it's underrated.

### 🪜 Rung 3 — RAG over Your Own Documents *(topics 04–05)* ⭐
**Build:** "chat with my documents." Load your PDFs/notes → chunk → embed → Chroma → retrieve → answer
with citations.
**New skill:** chunking, embeddings, vector search, the augmented prompt, citing sources.
**Done when:** it answers correctly from your docs, cites the source, and **says "I don't know"** when the
answer isn't there.
**The lesson:** this is **the single most valuable project on the ladder** — the most in-demand GenAI
skill, and it teaches you that retrieval, not the LLM, is where quality lives.
**Then break it:** print the retrieved chunks for every query. Try `chunk_size` of 100 vs 5,000. Ask
something your docs don't cover, with and without the "I don't know" instruction.

### 🪜 Rung 4 — Make the RAG Actually Good *(topics 04, 09)*
**Build:** upgrade Rung 3 — add **hybrid search**, a **reranker**, **metadata filtering**, and
**query rewriting** for multi-turn chat. Then build a **20-case eval set** and measure retrieval hit-rate
and faithfulness.
**New skill:** the difference between demo-RAG and real-RAG; evaluation as a habit.
**Done when:** you can *prove with numbers* that your upgrades helped.
**The lesson:** measurement changes everything. You'll find at least one "improvement" that made things
worse — that's the point.

### 🪜 Rung 5 — The Agent *(topic 07)*
**Build:** a ReAct agent with 2–3 tools — e.g. a research assistant with web search + a calculator + your
Rung-3 retriever as a tool.
**New skill:** tool/function calling, the agent loop, max-iteration caps, tracing.
**Done when:** it reliably chains ≥2 tools, and you've added tracing so you can inspect every step.
**Then break it:** remove the iteration cap and give it an impossible task. Watch it loop and burn money.
Try prompt-injecting it via a document it reads.
**The lesson:** compounding errors are real, and observability isn't optional.

### 🪜 Rung 6 — Fine-tune Something *(topic 06)*
**Build:** QLoRA fine-tune a small open model on a narrow, consistent style task (~200–500 examples).
**New skill:** dataset construction, LoRA/QLoRA, Colab GPUs, comparing against a baseline.
**Done when:** you can show it beats a good few-shot prompt on a held-out test set — **or honestly conclude
it doesn't.**
**The lesson:** *"Wow, my dataset quality was the whole problem"* — plus a real feel for when fine-tuning
is and isn't worth it. (Half the value of this rung is discovering prompting was enough.)

### 🪜 Rung 7 — Ship It *(topic 10)*
**Build:** deploy any of the above as a real, public app. Streaming, retries, `max_tokens`, prompt
caching, cost logging, rate limiting, a basic guardrail.
**New skill:** everything that separates a notebook from a product.
**Done when:** a stranger can use it and you can answer "what did it cost last week and what's p95
latency?"
**The lesson:** deployment teaches what all the tutorials skip. Also: your first surprising bill.

### 🪜 Rung 8 (optional, Researcher path) — Build a GPT From Scratch *(DL topic 07)*
**Build:** follow Karpathy's *Zero to Hero* / nanoGPT — implement attention, a Transformer block, and
train a tiny model on a small corpus.
**New skill:** actual internals — attention math, tokenization, training loops.
**Done when:** it generates vaguely-language-shaped text, and you understand every line.
**The lesson:** the mystery evaporates. Highly recommended even for Builders — but *after* Rungs 1–5,
not before. Don't let it block you from shipping.

---

## 3. Project ideas by interest

Same rungs, different flavours — pick what you'd actually use:
- **Personal:** chat with your notes/textbooks (**your ATLAS notes are a perfect corpus!**), an email
  drafter in your voice, a study-question generator from your PDFs.
- **Developer:** a codebase Q&A bot, a PR-description writer, a test generator, a log-error explainer.
- **Data:** a natural-language → SQL tool, a document→JSON extractor, an automatic dataset labeller.
- **Fun:** a text adventure with persistent memory, a Socratic tutor that refuses to give direct answers,
  a debate bot arguing both sides.
- **Portfolio-worthy:** RAG over a public domain corpus with a real eval report showing *measured*
  improvements. The eval report is what makes it stand out — almost nobody does it.

---

## 4. Anti-patterns (how projects die)

- **Starting at Rung 5.** Building an autonomous multi-agent swarm as your first project. It'll half-work,
  you won't know why, and you'll learn nothing. **Climb the ladder.**
- **Framework-first.** Learning LangChain instead of learning RAG. Build it once with plain API calls and
  a `for` loop, *then* use a framework and appreciate what it does for you.
- **Never finishing.** Ten half-built repos teach less than one deployed thing.
- **Toy data only.** Real, messy documents teach the lessons that matter (weird PDFs, tables, scanned
  pages).
- **No evaluation.** Without measurement you're not engineering, you're vibing.
- **Chasing the newest model** instead of improving your retrieval/prompt/eval. The model is rarely your
  bottleneck.

---

## 5. Key Takeaways

- **Building beats reading.** Two hours building per hour of course. Ship something ugly and *finished*.
- **Climb the ladder in order:** prompt app → structured extraction → **RAG over your own docs** ⭐ →
  make the RAG measurably good → agent → fine-tune → **ship it** → (optionally) build a GPT from scratch.
- **Each rung adds exactly one hard thing** and reuses everything below it. Starting at the top teaches
  nothing.
- **Use your own data, and break things on purpose** — failure modes are the real curriculum.
- **The most valuable single project is RAG over your own documents**; the thing that makes it
  *portfolio-worthy* is an **eval report with numbers.**
- **Avoid:** framework-first learning, never finishing, toy data, no evaluation, and chasing new models
  instead of fixing your pipeline.

---

## 6. Check Your Understanding

1. Why does building teach things reading can't? Give a concrete example from RAG.
2. What are the eight rungs, in order? What single new skill does each add?
3. Why is "prompt app" a worthwhile first rung and not a waste of time?
4. Why is RAG-over-your-own-docs the highest-value project on the ladder?
5. What separates Rung 3 (RAG) from Rung 4 (good RAG)? Why does Rung 4 matter more than it looks?
6. What's the honest "success" condition for the fine-tuning rung — even if fine-tuning loses?
7. Name four anti-patterns and why each kills a project.

**Do this now:**
- Pick **one** rung you haven't done. Set a timer for two hours. Build the ugliest possible version.
  Finish it. Then write down the one thing that surprised you.

---

### What's next
→ **12 · Resources & Latest Trends** — how to stay current in a field that changes weekly, without
drowning.

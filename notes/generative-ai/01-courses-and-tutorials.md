# 01 · Courses and Tutorials — How to Learn GenAI

> **Start here to orient yourself.** This topic in the app is a *collection of courses*, so this note
> isn't a lesson on a concept — it's a **map**: what Generative AI actually is, what you need to know
> before starting, which course to pick for *your* situation, and what order to learn things in. Read
> this before diving into the resource links.

---

## 1. What is Generative AI? (and how it differs from what you've learned)

Everything in the ML and DL tracks so far was mostly **predictive/discriminative AI** — the model looks
at input and *judges* it: "is this spam?", "what's this house worth?", "is this a cat?" It picks a label
or a number.

**Generative AI creates new content.** Instead of judging existing data, it *produces* new data that
never existed: text, images, code, audio, video.

| | **Predictive AI** (ML/DL tracks) | **Generative AI** (this track) |
|---|---|---|
| What it does | classifies / predicts | **creates** new content |
| Output | a label or a number | text, images, code, audio |
| Example | "this email is spam" | *writes* the email for you |
| Core question | "which category is this?" | "what comes next?" |

The magic trick behind most of it is deceptively simple: **an LLM is trained to predict the next word,
over and over, on enormous amounts of text.** Do that well enough, at a big enough scale, and you get
something that can write essays, debug code, and hold a conversation. That's the surprise of the last
few years — "just predict the next token" turned out to be *shockingly* powerful.

**Key vocabulary you'll meet constantly:**
- **LLM (Large Language Model)** — a huge Transformer trained on massive text (GPT, Claude, Llama,
  Gemini).
- **Token** — a chunk of text (roughly a word or word-piece). Models read and write in tokens, not
  letters.
- **Prompt** — the instruction/input you give the model.
- **Inference** — running the model to get an answer (as opposed to training it).
- **Foundation model** — a big general-purpose pretrained model you adapt to your needs rather than
  training from scratch.

---

## 2. What you should know *before* starting this track

Be honest with yourself here — starting GenAI without the foundations leads to cargo-culting code you
don't understand.

**Essential:**
- **Python** — you'll be writing it constantly.
- **The Transformer architecture** — attention, self-attention, encoder vs decoder. **This is
  non-negotiable**, because every modern GenAI model is a Transformer. → If it's fuzzy, go do
  **Deep Learning topic 07 (Transformers)** first, seriously.
- **Embeddings** — what they are and why similar meanings sit close together. → Deep Learning topic 08.

**Helpful but not required:**
- Neural network basics (DL topics 01–02) — helps you understand fine-tuning.
- Basic API usage / HTTP — most GenAI work is calling APIs.

**Not required:** you do *not* need to be able to build a Transformer from scratch to be highly
effective here. Most GenAI engineering is **using and adapting** existing models, not creating them.

---

## 3. The two paths: Builder vs Researcher

The single most useful thing to decide early — **which of these are you?** They need different courses.

**🔨 The Builder (most people).** You want to *build applications* with AI: chatbots, RAG systems,
agents, AI features in products. You treat the LLM as a powerful component you call.
- Your path: **Prompt engineering → RAG → Vector DBs → Agents → Deployment.**
- You need: APIs, LangChain/LlamaIndex, vector databases, good engineering.
- You mostly **don't** need: CUDA, backprop math, training from scratch.
- Most jobs and most projects are here.

**🔬 The Researcher / Deep Understander.** You want to know *how it actually works* inside, maybe train
or fine-tune models, or do research.
- Your path: **Transformer internals → build an LLM from scratch → fine-tuning/PEFT → training
  dynamics.**
- You need: strong math, PyTorch, GPUs, patience.

**You can do both** — many people build first, then go deeper. But pick a *primary* path so you don't
drown. Trying to do both at once is the #1 reason people stall.

---

## 4. Suggested learning order (this whole track)

The topics in this roadmap aren't random — here's the sensible sequence and why:

1. **Transformer Fundamentals** (topic 02) — how LLMs actually work. Everything rests on this.
2. **Prompt Engineering** (topic 03) — the cheapest, fastest way to control an LLM. Learn this before
   anything fancier; often it's *all* you need.
3. **Vector DBs & Embeddings** (topic 05) — the retrieval machinery. (Learn this *before* RAG — RAG
   is built on it.)
4. **RAG** (topic 04) — give the model *your* data. The single most in-demand GenAI skill.
5. **Fine-tuning & PEFT** (topic 06) — when prompting and RAG aren't enough.
6. **AI Agents** (topic 07) — let the model take actions and use tools.
7. **Multimodal** (topic 08) — beyond text: images, audio, video.
8. **Evaluation** (topic 09) — how do you know it's any good? (Underrated; do *not* skip.)
9. **Deployment & Production** (topic 10) — shipping it for real.
10. **Implementation Guides / Resources** (topics 11–12) — projects to build, and staying current.

> **The order that matters most:** *Prompting → RAG → Fine-tuning.* Always try the cheap thing first.
> Most people reach for fine-tuning when a better prompt or RAG would have solved it in an afternoon.

---

## 5. How to choose from the course links in this section

The app's resource list has many courses. Rather than doing all of them (you won't), pick by fit:

- **Want to understand the internals deeply?** → Karpathy's *Neural Networks: Zero to Hero* is the gold
  standard — you build a working GPT from scratch, by hand. Slow, hard, and worth it.
- **Want to build apps fast?** → LangChain-focused courses, the DeepLearning.AI short courses (each is
  ~1 hour and very practical), and the LLM Bootcamp.
- **Want a structured academic path?** → Stanford CS224N (NLP with deep learning) or Hugging Face's NLP
  course.
- **Want the fastest overview?** → A short "roadmap" article + one DeepLearning.AI short course, then
  start building.

> **The trap to avoid:** *tutorial hell.* Watching 40 hours of courses teaches you far less than
> building one small ugly project. **Rule: for every hour of course, spend two hours building.** Pick
> ONE course, finish it, ship something small, then pick the next.

---

## 6. What you'll actually use (the tool landscape)

- **Model APIs** — OpenAI, Anthropic (Claude), Google (Gemini). Easiest way to use a top model: an API
  call. Costs money per token.
- **Open models** — Llama, Mistral, Qwen, Gemma. Free to download, run yourself (needs a GPU), full
  control, private.
- **Hugging Face** — the "GitHub of AI": hosts models, datasets, and the `transformers` library. You'll
  live here.
- **LangChain / LlamaIndex** — frameworks for chaining LLM calls, building RAG and agents.
- **Vector databases** — Chroma, Pinecone, FAISS, Weaviate (topic 05).
- **Ollama / LM Studio** — run open models locally on your own machine.
- **Google Colab** — still your friend for anything needing a GPU.

---

## 7. Key Takeaways

- **Generative AI *creates* content** (text, images, code) rather than just classifying it — and the
  core trick behind LLMs is "**predict the next token**," scaled up enormously.
- **Prerequisites that actually matter: Python + Transformers + embeddings.** If Transformers are fuzzy,
  go back to DL topic 07 first — everything here builds on it.
- **Decide if you're a Builder or a Researcher** — they need different paths. Most people are Builders,
  and that's where most jobs are.
- **Learn in this order: Transformers → Prompting → Embeddings/Vector DBs → RAG → Fine-tuning → Agents →
  Eval → Deployment.** Always try the *cheap* option first (prompt before RAG, RAG before fine-tuning).
- **Avoid tutorial hell** — pick one course, finish it, and build something small. Two hours building per
  hour watching.

---

## 8. Check Your Understanding

1. In one sentence, what's the difference between predictive AI and generative AI?
2. What is an LLM fundamentally trained to do? Why is that surprising?
3. Define: token, prompt, inference, foundation model.
4. What are the three things you really need before starting this track?
5. Are you a Builder or a Researcher? What's your path, and what can you safely skip?
6. Why should you learn prompting before RAG, and RAG before fine-tuning?
7. What's "tutorial hell," and what's the rule for avoiding it?

**Try it now (5 minutes):**
- Make one API call to any LLM (or run one locally with Ollama) and get a response. That's it. You're
  officially doing GenAI. Everything else in this track builds on that one call.

---

### What's next
→ **02 · Transformer Fundamentals** — how the Transformer you met in the DL track became the LLMs
powering everything: pretraining, tokens, context windows, and how they generate text.

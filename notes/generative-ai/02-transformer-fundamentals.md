# 02 · Transformer Fundamentals

> **Read top to bottom.** You met the Transformer architecture in DL topic 07 (self-attention, Q/K/V,
> multi-head, positional encoding). **This note assumes that** and picks up where it left off: how a
> Transformer becomes an **LLM** — pretraining, tokens, context windows, how it actually generates text
> word by word, and why scale made these things so capable. This is the foundation for the entire GenAI
> track.

---

## 1. Quick recap (30 seconds)

From DL topic 07: a **Transformer** processes all words at once (no recurrence), and its engine is
**self-attention** — every word looks at every other word to figure out its meaning in context
("river **bank**" vs "**bank** account"). It uses **multi-head attention** (several perspectives at
once) and **positional encoding** (to know word order). Two families:
- **Encoder-only (BERT)** — reads bidirectionally to *understand*.
- **Decoder-only (GPT)** — generates text left-to-right.

**Almost every LLM today is decoder-only.** That's our focus now.

---

## 2. Tokens — how LLMs actually see text

LLMs don't read letters or words. They read **tokens** — chunks of text, roughly ¾ of a word on average.

> "unhappiness" might split into `["un", "happiness"]`, and "ChatGPT is great" into
> `["Chat", "G", "PT", " is", " great"]`.

**Why tokens instead of whole words?** A vocabulary of every possible word would be enormous and would
still fail on new/misspelled words. Splitting into common sub-pieces (via algorithms like **Byte-Pair
Encoding, BPE**) means a fixed vocabulary (~50k–100k tokens) can express *any* text, including words the
model never saw.

**Practical consequences you'll hit constantly:**
- **You're billed per token** (API pricing is per 1k/1M tokens, input and output priced separately).
- **Rough rule of thumb:** 1 token ≈ 4 characters ≈ 0.75 words in English. 1,000 tokens ≈ 750 words.
- **Non-English text and code use more tokens** per word → cost more.
- **This is why LLMs are weirdly bad at spelling/counting letters** ("how many r's in strawberry?") —
  they see chunks, not letters!

---

## 3. The Context Window — the model's working memory

The **context window** is the maximum number of tokens the model can consider at once — your prompt +
its answer + any documents you pasted, all together.

- Older models: ~4k tokens (a few pages). Modern models: 128k–1M+ tokens (a whole book).
- **Everything must fit.** Too long → you must truncate, summarize, or retrieve only the relevant bits
  (that's exactly **why RAG exists** — topic 04).
- **It's not memory across chats.** Each API call is **stateless** — the model remembers nothing from
  before. Chat apps fake memory by resending the whole conversation history every time. That's why long
  chats get expensive and eventually hit the limit.
- **"Lost in the middle"** — even with a huge window, models attend best to the *start* and *end* of the
  context; stuff buried in the middle can get overlooked. Don't assume a giant context solves everything.

---

## 4. How an LLM is Trained (the two-stage story)

This is the part that makes LLMs make sense.

### Stage 1: Pretraining — "read the internet, predict the next token"
Take a giant decoder-only Transformer and train it on an enormous pile of text (books, websites, code —
trillions of tokens) with **one absurdly simple objective**:

> Given the text so far, **predict the next token.**

That's it. No labels, no human annotation — the text *is* its own answer key (the next word is always
right there). This is called **self-supervised** learning, and it's why it can scale to the whole
internet.

**And here's the astonishing part:** to get *really* good at predicting the next token, the model is
forced to implicitly learn grammar, facts, reasoning, style, translation, and code — because all of
those help you predict text better. Capability emerges as a *side effect* of the prediction game. This
stage costs millions of dollars and produces a **base model**.

### Stage 2: Post-training — making it useful and safe
A raw base model just autocompletes; ask it a question and it might reply with *more questions* (because
that's what text looks like). To turn it into a helpful assistant:
- **Instruction tuning (SFT)** — fine-tune on examples of instructions + good responses, so it learns to
  *answer* rather than continue.
- **RLHF (Reinforcement Learning from Human Feedback)** — humans rank different responses; the model
  learns to produce answers people prefer (helpful, harmless, honest). **DPO** is a simpler, popular
  modern alternative. (More in topic 06.)

**Base model = raw autocomplete. Instruct/chat model = the assistant you actually talk to.**

---

## 5. How LLMs Generate Text (and why they're random)

Generation is a loop:
1. Feed in the prompt.
2. The model outputs a **probability for every token** in its vocabulary ("what comes next?").
3. **Pick one** token from that distribution.
4. Append it to the text and **repeat** from step 2.

This is **autoregressive** generation — one token at a time, each one feeding back in. (It's also why
responses *stream* in word by word, and why longer outputs cost more and take longer.)

### The sampling knobs (you'll tune these constantly)
Step 3 — "pick one" — is where you get control:
- **Temperature** — controls randomness.
  - `0` → always pick the most likely token. **Deterministic, focused, repetitive.** Use for factual
    tasks, extraction, code.
  - `~0.7–1.0` → more variety. Use for creative writing, brainstorming.
  - Very high → incoherent nonsense.
- **Top-p (nucleus sampling)** — only consider the smallest set of tokens whose probabilities add up to
  `p` (e.g. 0.9), then sample among those. Cuts off the weird long tail.
- **Top-k** — only consider the `k` most likely tokens.
- **Max tokens** — a hard cap on output length.
- **Stop sequences** — strings that force it to stop generating.

> **This explains two things beginners find confusing:** (1) why you get a *different answer each time*
> (sampling is random unless temperature is 0), and (2) why the model can state falsehoods confidently —
> it's choosing *probable-looking* tokens, not *true* ones.

---

## 6. Why Hallucinations Happen (the crucial mental model)

An LLM has **no database of facts and no notion of truth.** It has statistical patterns about what text
tends to follow other text. When it doesn't "know" something, it doesn't feel uncertainty — it just
produces the most *plausible-sounding* continuation. That's a **hallucination**: fluent, confident, and
wrong.

**This is not a bug you can fully fix with better prompting** — it's inherent to how the thing works.
It's the reason for:
- **RAG** (topic 04) — give it real documents so it doesn't have to guess.
- **Evaluation** (topic 09) — measure how often it's wrong.
- Never trusting an LLM on facts, citations, or numbers without verification.

> **Hold this mental model:** an LLM is an extremely well-read pattern-completer that is *confidently
> fluent*, not a knowledge base. Everything in this track is, in some way, engineering around that fact.

---

## 7. Scale, Scaling Laws, and Emergence

Why did LLMs suddenly get so good? **Scale.**

- **Scaling laws** — researchers found that performance improves *predictably* as you increase
  (a) model size (parameters), (b) data, and (c) compute. Bigger + more data + more compute = reliably
  better. This predictability is *why* companies confidently spend fortunes on training runs.
- **Emergent abilities** — some skills (multi-step reasoning, arithmetic, following complex
  instructions) barely exist in small models and then appear fairly suddenly past a certain scale. You
  don't program them in; they emerge.
- **Parameters** — the model's learned weights (7B = 7 billion, etc.). More parameters ≈ more capable but
  slower/pricier to run. (Modern small models often beat older big ones — better data and training beat
  raw size.)
- **Mixture of Experts (MoE)** — a design where only a fraction of the network activates per token, so you
  get a huge model's quality at a smaller model's inference cost.

---

## 8. Code

```python
# Talking to an LLM via an API — this is 90% of GenAI engineering.
# (Anthropic's SDK shown; OpenAI/Gemini are similar.)
import anthropic

client = anthropic.Anthropic()
resp = client.messages.create(
    model="claude-sonnet-5",
    max_tokens=500,            # cap the output length (and cost)
    temperature=0,             # 0 = deterministic/factual; ~0.8 = creative
    messages=[{"role": "user", "content": "Explain tokens in one sentence."}],
)
print(resp.content[0].text)
print(resp.usage)              # input/output token counts — this is what you're billed for

# Seeing tokenization yourself is genuinely eye-opening:
# from transformers import AutoTokenizer
# tok = AutoTokenizer.from_pretrained("gpt2")
# print(tok.tokenize("unhappiness is unbelievable"))
```

---

## 9. Key Takeaways

- Modern LLMs are **decoder-only Transformers**. They read/write in **tokens** (~¾ of a word) — which is
  what you're billed for, and why they're bad at counting letters.
- The **context window** is the model's working memory (prompt + answer + docs). Each call is
  **stateless** — chat history is resent every time. Long context ≠ perfect recall ("lost in the middle").
- **Pretraining** = predict the next token on internet-scale text (self-supervised). Capability emerges as
  a *side effect*. **Post-training** (instruction tuning + RLHF/DPO) turns a raw base model into a helpful
  assistant.
- Generation is **autoregressive** (one token at a time), and **sampling knobs** (temperature, top-p,
  top-k) control randomness — temperature 0 for facts, higher for creativity.
- **Hallucinations are inherent**: the model predicts *plausible* text, not *true* text. It has no facts
  database and no sense of truth. This single fact motivates RAG, evaluation, and verification.
- LLMs got good because of **scale** (scaling laws), and some abilities **emerge** only past a certain
  size.

---

## 10. Check Your Understanding

1. What is a token, and why don't models just use whole words? Give two practical consequences.
2. Why is an LLM bad at answering "how many r's are in strawberry?"
3. What is the context window? Why does a long chat get more expensive over time?
4. What is an LLM trained to do during pretraining, and why is it called "self-supervised"?
5. Why is a *base* model different from a *chat* model? What's done in between?
6. Explain autoregressive generation in your own words.
7. You need a factual data-extraction task with consistent output. What temperature do you use, and why?
8. Explain *why* hallucinations happen, in terms of what the model is actually doing.
9. What are scaling laws and emergent abilities?

**Try it hands-on:**
- Call an LLM API with the **same prompt at temperature 0 and at temperature 1.0**, five times each.
  Observe determinism vs variety — you've just seen sampling.
- Tokenize a sentence (and a code snippet, and a non-English sentence) with a real tokenizer and compare
  token counts. Now you understand your API bill.
- Ask an LLM a very obscure factual question and watch it confidently invent an answer. That's a
  hallucination — now you know why it happens.

---

### What's next
→ **03 · Prompt Engineering** — the cheapest, fastest, highest-leverage way to control an LLM. Master
this before reaching for anything fancier.

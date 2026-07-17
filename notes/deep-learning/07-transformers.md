# 07 · Transformers

> **The most important architecture in AI today — read top to bottom.** Transformers power ChatGPT,
> BERT, Gemini, Claude, and essentially every modern large language model. They're built entirely on
> the **attention** idea from the last topic (no RNNs at all). We'll build it up piece by piece in
> plain language. Make sure you understood attention (topic 06) first.

---

## 1. Why Transformers replaced RNNs

RNNs and LSTMs (topics 04–05) had two stubborn problems:

1. **They're slow.** RNNs process a sequence **one word at a time**, in order — word 2 can't be
   processed until word 1 is done. You can't parallelize it. On modern GPUs (which love doing many
   things at once), that's a huge waste.
2. **They still struggle with very long-range connections**, even LSTMs, because information has to
   travel step-by-step through the whole chain.

In 2017, a paper titled **"Attention Is All You Need"** proposed a radical fix: **throw away recurrence
entirely and build the whole model out of attention.** The result — the **Transformer** — processes
**all words at once** (massively parallel = fast to train on GPUs) and lets any word directly attend to
any other word (great long-range understanding). It changed everything.

---

## 2. Self-Attention (the core idea)

In topic 06, attention let a *decoder* look back at the *encoder's* words. **Self-attention** turns this
inward: it lets **every word in a sentence look at every *other* word in the same sentence** to build a
context-aware understanding of itself.

**Why that's powerful — the meaning of a word depends on its neighbours.** Consider "**bank**":
- "river **bank**" — self-attention lets "bank" look at "river" and realize it means land by water.
- "**bank** account" — "bank" looks at "account" and realizes it means a financial institution.

Each word updates its own meaning by paying attention to the relevant other words. That's
self-attention.

### 2.1 How it works: Query, Key, Value (the library analogy)
Self-attention gives every word three roles, represented as three vectors (all learned):
- **Query (Q)** — "what am I looking for?"
- **Key (K)** — "what do I contain / what am I about?"
- **Value (V)** — "what actual information do I carry?"

**Analogy — searching a library:**
- Your **Query** is your search request ("books about space").
- Each book has a **Key** (its title/topic, on the spine) that you match your query against.
- The books whose Keys best match your Query — you pull their **Value** (their actual content).

Self-attention does exactly this for each word:
1. Take a word's **Query** and compare it against **every** word's **Key** to get **match scores** (how
   relevant is each other word to me?).
2. Turn scores into weights that sum to 1 (softmax).
3. Build the word's new representation as a **weighted blend of all the Values** — mostly the Values of
   the words it matched strongly.

So each word ends up "informed by" the words most relevant to it. The word "bank" pulls in information
from "river" or "account" depending on context.

### 2.2 The formula (don't panic — it's the above in symbols)
$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V$$
Decoded in plain English:
- `QKᵀ` — compare every Query with every Key → the match scores.
- `÷ √dₖ` — **scale** the scores down (divide by the square root of the vector size) to keep the numbers
  stable — hence "**scaled** dot-product attention." (Without it, big numbers make softmax too extreme.)
- `softmax(...)` — turn scores into weights that sum to 1.
- `× V` — blend the Values using those weights → the output.

That's the entire engine. Everything else is wrapping around it.

### 2.3 Multi-Head Attention (several attentions at once)
Instead of doing self-attention once, Transformers do it **several times in parallel** — each an
"attention head" — and combine the results. Why? Each head can learn to focus on a **different kind of
relationship.** One head might track grammar (subject↔verb), another might track meaning
(pronoun↔referent), another position. **Multi-head attention** = looking at the sentence from several
perspectives at once. It's a big part of why Transformers understand language so richly.

---

## 3. Positional Encoding (putting order back in)

There's a catch. Because a Transformer looks at all words *simultaneously* (not one-by-one like an
RNN), it has **no built-in sense of word order.** But "dog bites man" ≠ "man bites dog" — order is
essential!

**Positional encoding** fixes this: before feeding words in, the model **adds a little "position
signal" to each word's vector** — a unique pattern (built from sine and cosine waves) that encodes
"this is word #1, this is word #2..." Now the model knows *both* what each word is *and* where it sits.
Simple idea, essential fix.

---

## 4. The Full Transformer Architecture

The Transformer keeps the **encoder-decoder** shape from topic 06, but each side is a stack of identical
blocks built from attention. You don't need to memorize this, but here's the shape:

```
   ENCODER (stack of N blocks)          DECODER (stack of N blocks)
   each block:                          each block:
     • Multi-Head Self-Attention          • Masked Multi-Head Self-Attention
     • Add & Normalize                    • Add & Normalize
     • Feed-Forward network               • Cross-Attention (looks at encoder output)
     • Add & Normalize                    • Add & Normalize
                                          • Feed-Forward network
                                          • Add & Normalize
```

The pieces, in plain English:
- **Multi-head self-attention** — the core, as above (each word gathers context from the others).
- **Feed-forward network** — a small ordinary neural network applied to each position, to further
  process the info.
- **Add & Normalize** — "residual connections" (add the input back to the output — a shortcut that helps
  training, like ResNet's skip connections) plus normalization for stability. This is what lets you
  stack *many* blocks deep.
- **Masked self-attention** (decoder only) — when generating text, a word is only allowed to look at
  words *before* it, not future ones (you can't peek at the answer you're about to write). The "mask"
  hides the future.
- **Cross-attention** (decoder only) — the decoder attends to the encoder's output (the original
  topic-06 attention: connecting output to input).

---

## 5. Two Families: BERT vs GPT

Transformers split into two hugely important styles, depending on which half you keep:

- **BERT (encoder-only)** — reads text **bidirectionally** (sees the whole sentence at once) to
  *understand* it. Great for tasks like classification, sentiment, question-answering,
  search. It's an *understander*, not a generator. (Trained by masking random words and predicting
  them — "fill in the blank.")
- **GPT (decoder-only)** — generates text **left-to-right**, predicting the next word over and over.
  This is what powers ChatGPT and most LLMs. It's a *generator*. (Trained by predicting the next word on
  massive amounts of text.)

Both are "just" Transformers, scaled to billions of parameters and trained on enormous text. That
scaling is what produced today's astonishing language abilities.

---

## 6. Why Transformers Won (the summary)

- **Parallel processing** — all words at once → train fast on GPUs → can scale to huge models.
- **Great long-range understanding** — any word directly attends to any other, no fading memory.
- **They scale beautifully** — more data + more parameters keeps making them better, which is exactly
  how we got GPT-4-class models.

This combination is why Transformers are the foundation of essentially all modern AI language systems.

---

## 7. Code (you rarely build one from scratch)

```python
# In practice you use pretrained Transformers via Hugging Face — not build from scratch.
from transformers import pipeline

# Sentiment (uses a BERT-style understander under the hood)
classifier = pipeline('sentiment-analysis')
print(classifier("I love how clearly these notes explain things!"))
# → [{'label': 'POSITIVE', 'score': 0.99}]

# Text generation (a GPT-style generator)
generator = pipeline('text-generation', model='gpt2')
print(generator("Deep learning is", max_length=30)[0]['generated_text'])
```

The real skill today is **using and fine-tuning pretrained Transformers**, not implementing attention by
hand.

---

## 8. Key Takeaways

- **Transformers replaced RNNs** by dropping recurrence: they process **all words in parallel** (fast on
  GPUs) and let any word directly attend to any other (great long-range understanding). Paper: *"Attention
  Is All You Need."*
- **Self-attention** lets every word update its meaning by attending to the relevant other words, using
  **Query, Key, Value** (the "library search" analogy). **Scaled dot-product attention** is the core
  formula.
- **Multi-head attention** runs several attentions in parallel to capture different relationships at once.
- **Positional encoding** injects word-order information (which parallel processing would otherwise lose).
- The architecture stacks **attention + feed-forward + add & normalize** blocks, in an encoder-decoder
  shape (with **masked** attention + **cross-attention** in the decoder).
- **BERT (encoder-only)** understands text bidirectionally; **GPT (decoder-only)** generates text — both
  are Transformers scaled up massively.
- Transformers won because they **parallelize, capture long-range dependencies, and scale.**

---

## 9. Check Your Understanding

1. What two problems with RNNs did Transformers solve?
2. Explain self-attention using the "bank" example — how does a word figure out its meaning?
3. Explain Query, Key, and Value using the library-search analogy.
4. In the attention formula, what does each part do (`QKᵀ`, `÷√dₖ`, softmax, `×V`)?
5. What is multi-head attention, and why use several heads instead of one?
6. Why do Transformers need positional encoding, when RNNs don't?
7. What does the "mask" in the decoder's masked self-attention prevent, and why?
8. BERT vs GPT — which understands and which generates? Which powers ChatGPT?
9. Give the three main reasons Transformers "won."

**Try it hands-on:**
- Use Hugging Face `pipeline` to run sentiment analysis, text generation, and question-answering with
  pretrained Transformers — a few lines each, no training.
- Explore an interactive Transformer visualization (search "Transformer Explainer" by Polo Club) and
  watch attention weights light up between words as you type.
- Fine-tune a small pretrained BERT on a text-classification dataset and compare it to the LSTM you built
  in topic 05.

---

### What's next
→ **08 · Natural Language Processing** — the toolkit for handling text: how raw words become numbers a
network can use (tokenization, embeddings like Word2Vec), and the classic NLP pipeline that underlies
everything above.

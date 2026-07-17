# 06 · Encoder-Decoder Architecture

> **Read top to bottom.** This topic solves a new kind of problem — turning **one whole sequence into
> another** (like translating an English sentence into French) — and introduces **attention**, one of
> the most important ideas in modern AI. Attention directly leads to Transformers (next topic), so this
> note is a crucial bridge. Explained plainly.

---

## 1. The Problem: sequence in → sequence out

The RNN types from topic 04 struggle with a specific, important task: **the input and output are both
sequences, and they can be different lengths.** The classic example is **machine translation:**

> "How are you?" (3 words) → "Comment allez-vous ?" (2 words + punctuation)

You can't just map word-1 → word-1, because word order and count differ between languages. You need to
read the **entire** input sentence, *understand* it, and *then* generate the entire output sentence.
This is called a **sequence-to-sequence (Seq2Seq)** problem. Other examples: text summarization
(article → summary), chatbots (question → answer), image captioning (image → sentence).

---

## 2. The Solution: two networks working together

The **Encoder-Decoder** architecture uses **two** RNNs (usually LSTMs or GRUs):

```
   INPUT sentence                                    OUTPUT sentence
   "How are you ?"                                   "Comment allez-vous ?"
        │                                                    ▲
        ▼                                                    │
   ┌─────────┐      context vector       ┌─────────┐
   │ ENCODER │ ──────────────────────▶   │ DECODER │
   │ (reads) │   (a summary of the       │(writes) │
   └─────────┘    whole input)           └─────────┘
```

- **The Encoder** reads the entire input sequence, one word at a time, and compresses everything it
  understood into a single fixed-size summary called the **context vector** (its final hidden state).
  Think of it as reading a sentence and boiling its full meaning down into one dense "thought."
- **The Decoder** takes that context vector and **generates the output sequence**, one word at a time.
  It produces a word, feeds that word back in as input, produces the next word, and so on, until it
  emits a special "end" token.

**Analogy:** a human translator. First you *read and fully understand* the English sentence (encoder →
context vector = your understanding). Then you *speak* the French sentence, word by word, from that
understanding (decoder). You don't translate word-by-word in isolation — you grasp the whole meaning
first, then express it.

---

## 3. The Bottleneck Problem (why plain Seq2Seq struggles)

There's a serious flaw. **Everything the encoder understood has to be crammed into that one
fixed-size context vector.** For a short sentence, fine. But for a long paragraph? Squeezing 50 words
of meaning into a single small vector is like **trying to summarize an entire book in one sentence** —
information gets lost, especially details from the *beginning* of the input (which the encoder read
long ago).

So plain encoder-decoder models get worse as the input gets longer. The context vector is a
**bottleneck.** We need a way for the decoder to access the *whole* input, not just one squeezed
summary.

---

## 4. Attention — the breakthrough (this is the big one)

**Attention** fixes the bottleneck, and it's one of the most important ideas in deep learning. Read
this slowly.

### 4.1 The idea
Instead of forcing the encoder to cram everything into one vector, **attention lets the decoder look
back at *all* of the encoder's step-by-step outputs** — and, at each moment it generates a word,
**focus on the most relevant parts of the input.**

**Analogy — how a human actually translates:** you don't memorize the whole English sentence and then
recite French with your eyes closed. As you write each French word, you **glance back at the specific
English words** most relevant to it. Translating the French word for "you"? You glance at "you" in the
English. That selective glancing-back is *attention.*

### 4.2 How it works (gently)
When the decoder is about to produce a word, attention:
1. **Compares** the decoder's current state to *every* encoder output (each input word's representation)
   to compute a **relevance score** for each input word.
2. Turns those scores into **weights** (via softmax) that sum to 1 — "pay 60% attention to this word,
   30% to that one, 10% elsewhere."
3. Builds a **custom context vector for this specific step** by taking a weighted blend of all the
   encoder outputs (weighted by relevance).

So instead of *one* fixed context vector for the whole output, the decoder gets a **fresh, focused
context at every step**, drawn from wherever in the input is most relevant right now. Long-input
information loss? Solved — nothing has to be crammed; the decoder can always look back at any input word.

### 4.3 A bonus: interpretability
Because attention produces those weights, you can *visualize* what the model is "looking at." In
translation, you can literally see the model attend to "cat" in English when it writes "chat" in French
— a rare window into a neural network's reasoning.

### 4.4 Flavours (names you'll hear)
- **Bahdanau attention** (additive) — the original (2014) that introduced attention for translation.
- **Luong attention** (multiplicative) — a slightly simpler, faster variant.
The details differ in how the relevance score is computed; the core idea is the same.

---

## 5. Why this matters: the road to Transformers

Attention was such a powerful idea that researchers asked a bold question: *the RNN part is slow
(processes words one at a time) and still struggles with very long sequences — what if we threw away
the RNN entirely and built a model out of **attention alone**?*

That question produced the **Transformer** (2017), whose paper is literally titled *"Attention Is All
You Need."* It kept the encoder-decoder structure and the attention idea, but dropped the recurrence —
unlocking massive parallelism and even better long-range understanding. That's the next topic, and it's
the foundation of every modern large language model. **This note is the bridge to it.**

---

## 6. Code (Keras sketch)

```python
# Conceptual encoder-decoder for translation (simplified).
from tensorflow import keras
from tensorflow.keras import layers

# ENCODER: read the input, keep its final states as the "context"
enc_in = keras.Input(shape=(None,))
enc_emb = layers.Embedding(input_vocab, 256)(enc_in)
_, state_h, state_c = layers.LSTM(256, return_state=True)(enc_emb)  # context = [state_h, state_c]

# DECODER: generate the output, initialized from the encoder's context
dec_in = keras.Input(shape=(None,))
dec_emb = layers.Embedding(output_vocab, 256)(dec_in)
dec_out, _, _ = layers.LSTM(256, return_sequences=True, return_state=True)(
    dec_emb, initial_state=[state_h, state_c])
dec_pred = layers.Dense(output_vocab, activation='softmax')(dec_out)

model = keras.Model([enc_in, dec_in], dec_pred)
# Real systems add an Attention layer between encoder outputs and the decoder.
```

---

## 7. Key Takeaways

- **Encoder-Decoder (Seq2Seq)** turns one whole sequence into another (translation, summarization,
  captioning): the **encoder** reads and compresses the input into a **context vector**; the **decoder**
  generates the output from it, one word at a time.
- Think of it as a translator: **understand the whole input first, then produce the output.**
- The plain version has a **bottleneck** — cramming everything into one fixed vector loses information on
  long inputs.
- **Attention** fixes it by letting the decoder **look back at all the encoder's outputs and focus on the
  most relevant parts at each step** (like a human glancing back at relevant words while translating). It
  gives a fresh, focused context per output word — and is even interpretable.
- Attention was so powerful it led to **Transformers** ("Attention Is All You Need"), which drop the RNN
  entirely — the next topic and the basis of all modern LLMs.

---

## 8. Check Your Understanding

1. Why can't a simple word-by-word mapping handle translation? What makes it a "sequence-to-sequence"
   problem?
2. Describe the roles of the encoder and decoder, using the human-translator analogy.
3. What is the "context vector," and what is the bottleneck problem with it?
4. Explain attention in your own words, using the "glancing back while translating" analogy.
5. At each output step, what three things does attention do (score → weight → blend)?
6. How does attention give us a peek into the model's reasoning?
7. What bold question did attention inspire, and what architecture did it lead to?

**Try it hands-on:**
- Build a small encoder-decoder for a toy translation task (e.g. reversing strings, or date-format
  conversion "2024-01-05" → "5 Jan 2024") and watch it learn to map one sequence to another.
- Add an attention layer and visualize the attention weights as a heatmap — see which input positions
  the model focuses on for each output position.

---

### What's next
→ **07 · Transformers** — the architecture built entirely on attention (no recurrence), the one behind
ChatGPT, BERT, and every modern large language model. The most important architecture in AI today.

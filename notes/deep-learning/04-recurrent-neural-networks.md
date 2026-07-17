# 04 · Recurrent Neural Networks (RNNs)

> **Read top to bottom.** CNNs handle images; **RNNs handle sequences** — text, speech, time series,
> anything where *order matters* and the past shapes the present. The key new idea is **memory.**
> You'll see how RNNs remember, and — importantly — why plain RNNs *forget* too quickly (which sets up
> the next topic, LSTMs). Explained plainly.

---

## 1. Why we need a new kind of network

The networks so far (ANNs, CNNs) treat each input independently and expect a fixed-size input. But lots
of data is **sequential**, where **order carries meaning:**

- **Language:** "the dog bit the man" vs "the man bit the dog" — same words, opposite meaning. Order
  matters.
- **Time series:** stock prices, weather, heart-rate — each value depends on what came before.
- **Speech / audio:** a sound at one moment depends on the sounds around it.

To understand a word in a sentence, you need the **context** of the earlier words. A regular network
has no way to carry that context. We need a network with **memory.**

---

## 2. The Core Idea: a loop that carries memory

An RNN processes a sequence **one element at a time** (word by word, or time-step by time-step), and it
keeps a **hidden state** — a little memory summarizing everything it has seen so far.

**Analogy: reading a sentence.** As you read word by word, you keep a running understanding in your
head. Each new word updates that understanding, which is informed by all the words before it. That
running understanding is the RNN's **hidden state.**

The magic is a **loop**: at each step, the RNN takes (a) the current input **and** (b) its own previous
hidden state (its memory), and produces (c) a new hidden state.

```
   For each step t:
       new_memory = f( current_input  +  previous_memory )
       hidden_state(t) = f( x(t) , hidden_state(t-1) )
```

That reuse of the previous hidden state is what "recurrent" means — the network feeds its own output
back into itself. It's the same small network applied again and again across the sequence, carrying
memory forward.

### 2.1 "Unrolling" the loop (a helpful picture)
It's easier to picture the loop "unrolled" across time — the same network copied for each step, passing
memory along:

```
  x(1)      x(2)      x(3)      x(4)
   │         │         │         │
   ▼         ▼         ▼         ▼
 [RNN] ──▶ [RNN] ──▶ [RNN] ──▶ [RNN] ──▶ output
   │  memory   memory   memory
  (each cell passes its hidden state to the next)
```

Crucially, it's the **same weights reused at every step** (like how a CNN reuses the same filter
everywhere). So an RNN can handle sequences of *any length* with a fixed number of weights.

---

## 3. The Types of RNN (by input/output shape)

RNNs are flexible about how many inputs map to how many outputs:

- **One-to-one** — a single input → single output (basically a normal network; not really sequential).
- **One-to-many** — one input → a sequence out. *Example: image captioning* (one image → a sentence).
- **Many-to-one** — a sequence in → one output. *Example: sentiment analysis* (a whole review → one
  rating: positive/negative).
- **Many-to-many** — a sequence in → a sequence out. *Examples: machine translation* (English sentence
  → French sentence), or *named-entity tagging* (label every word).

This flexibility is why RNNs powered early translation, text generation, and speech systems.

---

## 4. How RNNs Learn: Backpropagation Through Time (BPTT)

RNNs train with the same idea as regular networks — forward pass, compute loss, backpropagate, update —
but with a twist because of the loop.

Since the network is "unrolled" across all the time steps, backpropagation has to flow the error
**backwards through every step in time** — from the last word all the way back to the first. This is
called **Backpropagation Through Time (BPTT).** It's just regular backprop applied to the unrolled
chain of copies. The "assigning blame backwards" intuition from topic 02 now also runs backwards
through *time*, not just through layers.

---

## 5. The Big Problem: RNNs forget (vanishing gradients again)

Here's the catch that limits plain RNNs. Remember the **vanishing gradient problem** from topic 02?
It's *especially* bad for RNNs.

Because the error has to travel back through *many* time steps (each multiplying the gradient by a
number, over and over), the gradient **shrinks toward zero** for the early steps. In plain terms:
**the network can't learn connections between things that are far apart in the sequence.**

**Concrete example:** "I grew up in France... [50 words later] ...so I speak fluent ___." To fill in
"French," the network needs to remember "France" from 50 words ago. A plain RNN's memory of "France"
has faded to nothing by then — the gradient vanished on the long trip back. So RNNs are good at
**short-term** memory but bad at **long-term** dependencies.

(The opposite, **exploding gradients**, can also happen — fixed with "gradient clipping," capping the
gradient size.)

**This forgetting problem is the entire motivation for the next topic — LSTMs and GRUs — which are
RNNs specifically redesigned to remember things long-term.**

---

## 6. Bidirectional RNNs (a useful upgrade)

A normal RNN only reads left-to-right, so it only knows the *past* context. But sometimes the *future*
context helps too. Consider: "He said, 'I'll **bank** on it'" vs "He sat by the river **bank**." To
understand "bank," the words *after* it matter.

A **Bidirectional RNN** runs **two RNNs — one forward, one backward** — and combines them, so each
position knows both what came before *and* after. Great for tasks where the whole sequence is available
at once (like translation or tagging), though not for real-time prediction (you can't see the future
there).

---

## 7. Code (Keras)

```python
from tensorflow import keras
from tensorflow.keras import layers

# Example: sentiment analysis (many-to-one) on tokenized text
model = keras.Sequential([
    layers.Embedding(input_dim=10000, output_dim=64),  # turn word-IDs into vectors (topic 08)
    layers.SimpleRNN(64),                              # the recurrent layer (carries memory)
    layers.Dense(1, activation='sigmoid'),             # output: positive/negative
])
model.compile(optimizer='adam', loss='binary_crossentropy', metrics=['accuracy'])

# A bidirectional version:
# layers.Bidirectional(layers.SimpleRNN(64))
# In practice you'd use LSTM/GRU instead of SimpleRNN — see topic 05.
```

Note: in real projects you almost never use `SimpleRNN` — you use **LSTM** or **GRU** (topic 05)
because of the forgetting problem. `SimpleRNN` is mainly for understanding the concept.

---

## 8. Key Takeaways

- **RNNs process sequences one step at a time**, carrying a **hidden state (memory)** that summarizes
  everything seen so far — perfect for text, time series, and speech, where **order matters.**
- The "**recurrent**" loop feeds the previous hidden state back in; **the same weights are reused at
  every step**, so any-length sequences work.
- RNNs come in shapes: **one-to-many** (image captioning), **many-to-one** (sentiment), **many-to-many**
  (translation, tagging).
- They learn via **Backpropagation Through Time (BPTT)** — backprop across the unrolled steps.
- **Their big weakness: the vanishing gradient makes them forget long-range context** (good short-term
  memory, bad long-term). This is the motivation for LSTMs/GRUs.
- **Bidirectional RNNs** read the sequence both ways to use past *and* future context.

---

## 9. Check Your Understanding

1. Why can't a regular ANN handle a sentence well? What does an RNN add?
2. What is the "hidden state," and what does it represent? Use the "reading a sentence" analogy.
3. What does "recurrent" mean, and why can an RNN handle sequences of any length with fixed weights?
4. Match each to an RNN type (one-to-many / many-to-one / many-to-many): (a) rating a movie review,
   (b) captioning an image, (c) translating a sentence.
5. What is Backpropagation Through Time?
6. Explain, with the "France... French" example, why plain RNNs struggle with long-term dependencies.
7. When would a bidirectional RNN help, and when can you *not* use one?

**Try it hands-on:**
- Train a `SimpleRNN` on a sentiment dataset (e.g. IMDB reviews) and note its accuracy. In topic 05
  you'll swap in an LSTM and compare — the LSTM should handle longer reviews better.
- Take a simple time-series (e.g. a sine wave or daily temperatures) and train an RNN to predict the
  next value. Watch how it uses recent history.

---

### What's next
→ **05 · LSTMs and GRUs** — upgraded RNNs designed specifically to fix the forgetting problem, so they
can remember important information across long sequences.

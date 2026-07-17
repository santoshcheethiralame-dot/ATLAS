# 05 · LSTMs and GRUs

> **Read top to bottom.** This topic fixes the big weakness from the last one: plain RNNs *forget*
> long-range context (the vanishing gradient problem). **LSTMs and GRUs** are cleverly redesigned RNNs
> that can remember important information across long sequences. They powered translation, speech, and
> text generation before Transformers took over. Explained plainly with analogies.

---

## 1. The Problem We're Solving (quick recap)

From topic 04: a plain RNN carries memory in its hidden state, but that memory **fades fast.** By the
time it's read a long sentence, it has forgotten the beginning ("I grew up in France... I speak fluent
___"). The cause is the vanishing gradient over many time steps. Plain RNNs have good *short-term*
memory but bad *long-term* memory.

The fix: give the network a way to **deliberately keep** important information for a long time, and
**deliberately forget** irrelevant stuff — instead of its memory just passively decaying. That's what
LSTMs and GRUs do, using **gates.**

---

## 2. LSTM — Long Short-Term Memory

### 2.1 The key new idea: a separate "memory conveyor belt"
An LSTM adds a second stream of memory called the **cell state** — think of it as a **conveyor belt
running straight through the whole sequence.** Information can ride along it, largely unchanged, for a
long time. The network makes small, controlled edits to what's on the belt at each step. Because
information can travel far along the belt without being repeatedly squashed, long-term memory survives.

### 2.2 The gates (the controls) — the LSTM's real trick
An LSTM controls that conveyor belt with three **gates.** A gate is just a small neural unit that
outputs a number between 0 ("block everything") and 1 ("let everything through") — like a **dial or a
valve.** The network *learns* how to set these dials. The three gates:

1. **Forget gate — "what should I erase from memory?"**
   Looks at the new input and the previous memory, and decides what to *remove* from the conveyor belt.
   (Example: the subject changed from "she" to "they" → forget the old subject.)

2. **Input gate — "what new info should I add to memory?"**
   Decides which new information from the current input is worth *writing* onto the belt.

3. **Output gate — "what should I reveal right now?"**
   Decides what part of the memory to actually *output* at this step (for the prediction), while
   keeping the rest tucked away on the belt for later.

**Putting it together, at each step the LSTM:** forgets some old memory → adds some new memory → outputs
a filtered view of its memory. By *learning* how to open and close these gates, it learns *what to
remember, what to forget, and what to use* — which is exactly what plain RNNs couldn't do.

> **Analogy:** reading a mystery novel. The **forget gate** drops red-herring clues that turned out
> irrelevant. The **input gate** notes down important new clues. The **output gate** decides which
> clues are relevant to the sentence you're reading right now. The conveyor belt is your running case
> file that persists across the whole book.

### 2.3 Why this beats a plain RNN
The conveyor-belt design lets gradients flow back through many steps *without vanishing* (information
has an easy highway to travel along), so LSTMs can learn dependencies **hundreds of steps apart.** That
"France... French" problem? An LSTM handles it.

---

## 3. GRU — Gated Recurrent Unit (the streamlined cousin)

A **GRU** is a simpler, lighter version of the LSTM that often works just as well. It merges things to
use only **two gates** instead of three:

1. **Update gate** — decides how much of the old memory to keep vs how much new info to add (it rolls
   the LSTM's forget + input gates into one).
2. **Reset gate** — decides how much of the past memory to ignore when computing the new candidate
   memory.

And it drops the separate cell state, using just the hidden state. **Fewer gates = fewer parameters =
faster to train and needs less data** — with performance usually very close to an LSTM.

---

## 4. LSTM vs GRU — which to use?

| | **LSTM** | **GRU** |
|---|---|---|
| Gates | 3 (forget, input, output) | 2 (update, reset) |
| Memory | separate cell state + hidden state | just hidden state |
| Parameters | more | fewer |
| Speed / data need | slower, needs more data | faster, needs less data |
| Performance | slightly better on very long/complex sequences | usually comparable |

**Practical advice:** they're close. **Try GRU first** (it's faster); use **LSTM** if you have lots of
data and very long dependencies. Honestly, just try both and keep whichever scores better on your data.

---

## 5. Stacking and Bidirectionality (combining ideas)

- **Stacked (deep) RNNs** — stack multiple LSTM/GRU layers on top of each other. Lower layers learn
  simpler sequence patterns, higher layers learn more abstract ones (like deep CNNs for images).
- **Bidirectional LSTM/GRU** — the bidirectional idea from topic 04 applies here too: run one forward
  and one backward for full past-and-future context. A **BiLSTM** was the workhorse of NLP for years
  (before Transformers).

---

## 6. Code (Keras) — it's a one-word swap from a plain RNN

```python
from tensorflow import keras
from tensorflow.keras import layers

model = keras.Sequential([
    layers.Embedding(input_dim=10000, output_dim=64),
    layers.LSTM(64),                      # just swap SimpleRNN → LSTM (or GRU)
    layers.Dense(1, activation='sigmoid'),
])

# Variations you'll commonly see:
# layers.GRU(64)                                   # the lighter cousin
# layers.Bidirectional(layers.LSTM(64))            # read both directions
# layers.LSTM(64, return_sequences=True)           # needed when stacking RNN layers
model.compile(optimizer='adam', loss='binary_crossentropy', metrics=['accuracy'])
```

That's the beauty: LSTMs/GRUs are drop-in replacements for the `SimpleRNN` from topic 04, with far
better memory.

---

## 7. Key Takeaways

- Plain RNNs **forget long-term** context; **LSTMs and GRUs fix this** with **gates** that learn what to
  remember and what to forget.
- An **LSTM** uses a **cell state** ("conveyor belt") for long-term memory, controlled by three gates:
  **forget** (erase old), **input** (write new), **output** (reveal now).
- A **GRU** is a simpler, faster version with **two gates** (update, reset) and no separate cell state —
  usually about as good, with fewer parameters.
- **Choosing:** try **GRU** first (faster/lighter); use **LSTM** for very long/complex sequences with
  lots of data. Both are drop-in upgrades to a plain RNN.
- **Stacking** and **bidirectional** versions add more power; **BiLSTM** was the NLP workhorse before
  Transformers.

---

## 8. Check Your Understanding

1. In one sentence, what problem do LSTMs and GRUs solve that plain RNNs have?
2. Explain the LSTM "cell state" using the conveyor-belt analogy.
3. Name the three LSTM gates and what each one decides, in plain words.
4. Use the "reading a mystery novel" analogy to describe the forget, input, and output gates.
5. How is a GRU different from an LSTM? What's the practical trade-off?
6. If you have a small dataset and want fast training, would you lean toward LSTM or GRU? Why?
7. What does a bidirectional LSTM add, and when can't you use one?

**Try it hands-on:**
- Take the `SimpleRNN` sentiment model from topic 04 and swap in an `LSTM`. Compare accuracy,
  especially on longer reviews — the LSTM should hold context better.
- Try `GRU` vs `LSTM` on the same task and compare accuracy *and* training time.
- Try a `Bidirectional(LSTM(...))` and see if reading both directions improves results.

---

### What's next
→ **06 · Encoder-Decoder Architecture** — how to turn one whole sequence into another (like translating
a sentence), and the **attention** mechanism — the breakthrough idea that directly leads to
Transformers.

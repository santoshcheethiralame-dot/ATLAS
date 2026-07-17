# 01 · Introduction to Deep Learning

> **New to deep learning? Start here, read top to bottom.** You should be comfortable with the ML
> basics first (supervised learning, overfitting, gradient descent — from the ML track). This note
> builds the mental model of what deep learning *is*, why it suddenly got so powerful, and how it
> differs from the classical ML you already know. No heavy math yet — that's the next note.

---

## 1. What is Deep Learning? (the one-paragraph version)

**Deep learning is a type of machine learning that uses "neural networks" with many layers to learn
patterns directly from raw data.** That word "deep" literally just means "many layers stacked on top
of each other."

You already know that machine learning learns rules from examples (ML track, topic 01). Deep learning
is a *specific, powerful family* of ML — the innermost nesting doll:

```
Artificial Intelligence  ⊃  Machine Learning  ⊃  Deep Learning
```

It's the technology behind the things that feel almost magical: ChatGPT, face recognition,
self-driving car vision, voice assistants, image generators. Whenever you hear about a recent AI
breakthrough, it's almost always deep learning.

---

## 2. The one big difference from classical ML: it learns the features itself

This is the single most important idea in this whole note, so let's take it slowly.

In **classical ML** (the ML track), *you* had to do **feature engineering** — you hand-crafted the
useful inputs. To detect spam, *you* decided "count the links, check for the word 'lottery'." The
algorithm was smart, but *you* were its eyes.

In **deep learning**, the network **figures out the useful features by itself**, straight from raw
data. You just feed it raw pixels, raw audio, or raw text, and it learns — layer by layer — what to
pay attention to.

**Analogy — recognizing a face:**
- **Layer 1** learns to detect tiny things: edges, patches of color.
- **Layer 2** combines edges into simple shapes: corners, curves.
- **Layer 3** combines shapes into parts: an eye, a nose, an ear.
- **Layer 4** combines parts into a whole face.

Nobody *told* it "look for eyes." Each layer automatically builds more complex ideas out of the
simpler ideas from the layer below. This is called **automatic feature learning** (or "representation
learning"), and it's deep learning's superpower. It's exactly why deep learning dominates on messy,
raw data like images, audio, and language — data that's really hard to hand-engineer features for.

> **One-line summary:** Classical ML = you design the features, the model learns the mapping. Deep
> learning = the model designs the features *and* learns the mapping.

---

## 3. What's a Neural Network? (the gentle picture)

A **neural network** is loosely inspired by the brain. The brain has billions of **neurons**
connected together; a neural network has artificial "neurons" (just little math functions) connected
in **layers.**

```
   INPUT layer        HIDDEN layers (the "deep" part)      OUTPUT layer
   (raw data)          (learn features, step by step)      (the answer)

     ○                        ○   ○                            
     ○   ──────────►          ○   ○         ──────────►         ○   ("cat!")
     ○                        ○   ○                            
     ○                        ○   ○                            
```

- The **input layer** takes in your raw data (e.g. the pixels of an image).
- The **hidden layers** in the middle are where the feature-learning magic happens — each layer
  transforms the data into a more useful form. "Deep" = *many* hidden layers.
- The **output layer** produces the final answer (a class, a number, a probability).

Each connection has a **weight** (a number saying how important that connection is), and the network
"learns" by adjusting all these weights. A big network can have *millions* of weights — which is why
it needs lots of data and computing power. (We'll open up exactly how a neuron works, and how the
weights get adjusted, in topic 02.)

---

## 4. Why did Deep Learning explode *now*? (it's not a new idea!)

Here's a surprise: the core ideas of neural networks are **old** — from the 1950s–1980s. For decades
they underperformed and were mostly ignored. So why did they suddenly take over around 2012? Three
things finally came together:

1. **Big Data.** Deep learning is *extremely* data-hungry. The internet, smartphones, and digital
   everything finally produced enough labelled data (millions of images, huge text corpora) to feed
   these giant networks.
2. **Powerful hardware (GPUs).** Training neural networks means doing *enormous* amounts of simple
   math (matrix multiplications). **GPUs** — graphics chips originally built for video games — happen
   to be perfect for exactly this kind of parallel math, making training 10–100× faster. (More
   recently, specialized chips called **TPUs** too.)
3. **Better algorithms & tools.** Improvements like the ReLU activation, better ways to initialize and
   train networks, and easy-to-use software libraries (**TensorFlow, PyTorch, Keras**) made deep
   networks actually trainable and accessible.

**Data + Compute + Algorithms** all arriving together is what set off the deep learning revolution.

> **A rule of thumb worth remembering:** classical ML often *plateaus* — past a point, more data
> barely helps. Deep learning **keeps improving with more data** (and bigger models). That scaling
> behaviour is a huge part of why it's so dominant now.

---

## 5. Where Deep Learning shines (and where it doesn't)

**Deep learning is the clear winner for unstructured, raw data:**
- **Images / video** — recognition, detection, generation, self-driving perception (→ CNNs, topic 03).
- **Text / language** — translation, chatbots, summarization, ChatGPT (→ RNNs, Transformers, topics
  04–08).
- **Audio / speech** — voice assistants, transcription, music generation.

**Classical ML is often the *better* choice for:**
- **Small datasets** — deep learning needs a lot of data; with a few hundred rows, a Random Forest
  will usually beat a neural network.
- **Structured / tabular data** (spreadsheets of numbers and categories) — here, **gradient boosting
  (XGBoost) frequently beats deep learning** and is faster and easier. Don't reach for a neural
  network just because it's fancy.
- **When you need interpretability** — neural networks are "black boxes"; a decision tree or linear
  model is far easier to explain.

> **Don't fall for the hype trap:** deep learning is not automatically better. For a table of
> customer data with 2,000 rows, use XGBoost. Deep learning earns its keep on big, raw, unstructured
> data.

---

## 6. The types of neural networks (a roadmap of what's coming)

This track walks through the major architectures, each suited to a different kind of data:

- **ANN / MLP (Artificial Neural Network / Multi-Layer Perceptron)** — the basic fully-connected
  network. Good for tabular data and the foundation for everything else. **(Topic 02.)**
- **CNN (Convolutional Neural Network)** — specialized for **images** and grid-like data. **(Topic 03.)**
- **RNN (Recurrent Neural Network)** — specialized for **sequences** (text, time series) — it has
  "memory." **(Topic 04.)**
- **LSTM / GRU** — upgraded RNNs that remember long-term better. **(Topic 05.)**
- **Encoder-Decoder (Seq2Seq)** — for turning one sequence into another (translation). **(Topic 06.)**
- **Transformers** — the modern architecture behind all today's large language models. **(Topic 07.)**
- Plus **NLP** techniques for handling text throughout. **(Topic 08.)**

Each is a tool shaped for a particular kind of data. By the end, you'll understand the lineage that
leads all the way to ChatGPT.

---

## 7. The tools you'll use

- **Python** — same as the ML track.
- **TensorFlow / Keras** — Google's deep learning library. **Keras** is its beginner-friendly
  interface — building a network is almost like stacking LEGO blocks. Great for learning.
- **PyTorch** — Meta's deep learning library, loved in research and increasingly everywhere. More
  "Pythonic" and flexible.
- **Google Colab** — again, your best friend: free GPUs in the browser, essential because training on
  a CPU is painfully slow. **Turn on the GPU runtime** before training anything.

A tiny taste of how simple Keras makes it (details in topic 02):
```python
from tensorflow import keras
model = keras.Sequential([
    keras.layers.Dense(64, activation='relu'),   # a hidden layer of 64 neurons
    keras.layers.Dense(1,  activation='sigmoid'), # output layer (binary classification)
])
model.compile(optimizer='adam', loss='binary_crossentropy', metrics=['accuracy'])
model.fit(X_train, y_train, epochs=10)            # train
```

---

## 8. Key Takeaways

- **Deep learning = machine learning with many-layered neural networks**, and it's the tech behind
  most modern AI breakthroughs.
- Its superpower is **automatic feature learning**: it discovers the useful features itself from raw
  data (edges → shapes → parts → objects), instead of you hand-engineering them.
- It exploded recently because **big data + GPUs + better algorithms** finally came together — the
  ideas themselves are decades old.
- A neural network has an **input layer → hidden layers ("deep") → output layer**, connected by
  **weights** that it learns by adjusting.
- Deep learning **dominates on raw/unstructured data** (images, text, audio) but is often **worse than
  classical ML on small or tabular data** — don't use it just because it's trendy.
- Different **architectures** (ANN, CNN, RNN, LSTM, Transformer) suit different data types — that's the
  map of this whole track.

---

## 9. Check Your Understanding

1. In one sentence, how is deep learning different from the classical ML you learned before?
2. Explain "automatic feature learning" using the face-recognition layers analogy.
3. The core ideas of neural networks are old. Name the three things that came together to make deep
   learning explode recently.
4. Why are GPUs so important for deep learning?
5. What does the word "deep" in "deep learning" actually refer to?
6. You have a spreadsheet with 1,500 rows of customer data and want to predict churn. Should you reach
   for a deep neural network? Why or why not?
7. Name the right architecture for each: (a) classifying photos, (b) translating sentences,
   (c) predicting the next word in a sentence.

**Try it hands-on:**
- Open Google Colab, switch the runtime to GPU (Runtime → Change runtime type → GPU), and run the
  tiny Keras snippet above on any beginner dataset. The goal isn't the result — it's to feel how a
  network is built and trained.

---

### What's next
→ **02 · Artificial Neural Networks (ANNs)** — we open up the "neuron," see exactly how a network
makes a prediction (forward propagation) and how it learns (backpropagation), plus the essential
ingredients: activation functions, optimizers, and regularization.

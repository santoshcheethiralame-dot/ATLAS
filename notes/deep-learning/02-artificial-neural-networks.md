# 02 · Artificial Neural Networks (ANNs)

> **This is the foundation of everything in deep learning — take it slowly and read top to bottom.**
> By the end you'll understand exactly how a neural network makes a prediction (**forward
> propagation**) and how it learns (**backpropagation**), plus the key ingredients: activation
> functions, loss functions, optimizers, and the tricks that make training actually work. Math is
> explained in plain words throughout.

---

## 1. The Neuron (the building block)

Everything starts with one artificial **neuron** (also called a "perceptron"). A neuron is just a
tiny math machine that takes some inputs, weighs them, and produces one output. Here's what it does,
step by step:

1. **Take the inputs** `x₁, x₂, x₃...` (e.g. features of a house).
2. **Multiply each by a weight** `w₁, w₂, w₃...` (how important that input is) and add them all up.
   Then add a **bias** `b` (a constant offset). This "weighted sum" is:
   $$z = w_1x_1 + w_2x_2 + \dots + w_nx_n + b$$
   **In plain English:** important inputs (big weights) count more; the bias shifts the result up or
   down. Think of it like a weighted vote.
3. **Pass `z` through an activation function** `f` to get the output: `output = f(z)`. (We'll explain
   activation functions in §3 — for now, it's a function that decides how "strongly" the neuron
   fires.)

**Analogy:** a neuron is like a tiny decision-maker weighing evidence. "Should I go outside? Sunshine
(big positive weight), rain (big negative weight), temperature (medium weight)..." It adds up the
weighted evidence and fires a decision.

The **weights and bias are what the network learns.** Training = finding the right values for all of
them.

---

## 2. From one neuron to a network (the MLP)

One neuron can only draw a straight-line boundary — pretty limited. The power comes from connecting
**many neurons in layers**, forming a **Multi-Layer Perceptron (MLP)** — the classic neural network:

- **Input layer** — one node per feature (just holds the input values).
- **Hidden layers** — one or more layers of neurons where the actual learning/transformation happens.
  "Deep" = many hidden layers.
- **Output layer** — produces the final answer (1 neuron for regression or binary classification;
  several for multi-class).

Every neuron in one layer connects to every neuron in the next ("**fully connected** / dense"). Each
connection has its own weight. A network can have millions of weights.

### 2.1 Forward Propagation (how the network makes a prediction)
**Forward propagation** = pushing the input data *forward* through the network, layer by layer, to get
a prediction. Each layer takes the previous layer's outputs, does the weighted-sum-plus-activation for
every neuron, and passes its results to the next layer. By the output layer, you have a prediction.
That's it — forward prop is just "run the data through to get an answer."

---

## 3. Activation Functions (the secret ingredient)

### 3.1 Why we need them (the crucial idea)
Here's something subtle but vital: if neurons only did the weighted sum (`z`) with **no** activation
function, then stacking many layers would be **pointless** — mathematically, a stack of linear
operations collapses into a single linear operation. Your 50-layer network would be no more powerful
than one neuron!

**Activation functions add non-linearity** — bends and curves — which is what lets the network learn
complex patterns (curved boundaries, intricate shapes). Without them, no matter how deep, the network
can only draw straight lines. **This is why activation functions are essential.**

### 3.2 The common ones
- **Sigmoid** — squashes any number into (0, 1). `σ(z) = 1/(1+e⁻ᶻ)`. Used in the **output layer for
  binary classification** (to get a probability). *Problem:* in hidden layers it causes the
  "vanishing gradient" problem (§7), so it's rarely used there anymore.
- **Tanh** — like sigmoid but squashes into (−1, 1), centered at 0. Slightly better than sigmoid for
  hidden layers, but still has the vanishing-gradient issue.
- **ReLU (Rectified Linear Unit)** — `f(z) = max(0, z)`. **In plain English:** if the input is
  negative, output 0; otherwise output it unchanged. Dead simple, fast, and it mostly avoids the
  vanishing-gradient problem. **This is the default choice for hidden layers.**
  - *Its flaw — "dying ReLU":* neurons stuck outputting 0 forever (if they only ever get negative
    inputs) stop learning.
  - **Leaky ReLU** fixes this by letting a tiny negative slope through instead of a hard 0. (Variants:
    Parametric ReLU, ELU, SELU.)
- **Softmax** — used in the **output layer for multi-class classification.** Turns the raw scores into
  a set of probabilities that add up to 100% (e.g. "70% cat, 20% dog, 10% horse"). (Same softmax from
  the ML classification topic.)

> **Quick guide:** hidden layers → **ReLU** (default). Output layer → **sigmoid** (binary),
> **softmax** (multi-class), or **nothing/linear** (regression).

---

## 4. Loss Functions (measuring how wrong we are)

To learn, the network needs a score of how wrong its predictions are — the **loss** (same idea as the
cost function in the ML track). Training minimizes it. Pick the loss to match the task:
- **Regression** → **Mean Squared Error (MSE)** — average squared difference from the true numbers.
- **Binary classification** → **Binary Cross-Entropy (log loss)** — punishes confident wrong answers
  (from the ML classification topic).
- **Multi-class classification** → **Categorical Cross-Entropy** — the multi-class version.

---

## 5. Backpropagation (how the network actually learns) — the big one

This is *the* algorithm that makes neural networks trainable. Take it slow.

### 5.1 The goal
After forward propagation gives a prediction, we compute the loss (how wrong we were). Now we need to
**adjust every weight in the network to reduce that loss.** But a deep network has millions of
weights — how do we know how to nudge each one? That's what backpropagation figures out.

### 5.2 The intuition
**Backpropagation = "assigning blame backwards."** Imagine a company made a bad decision (big loss).
To fix it, you trace the blame *backwards*: the CEO's decision was influenced by the VPs, whose
decisions were influenced by the managers, and so on. Each person gets a share of the blame
proportional to how much they contributed to the mistake.

Backpropagation does exactly this through the network's layers:
1. **Forward pass** — run the input through, get a prediction, compute the loss.
2. **Backward pass** — starting from the loss at the output, work *backwards* layer by layer,
   computing **how much each weight contributed to the error** (this contribution is called the
   **gradient** — the same "slope" idea from gradient descent).
3. **Update** — nudge each weight in the direction that reduces the loss (using gradient descent):
   `weight = weight − learning_rate × gradient`.

Repeat this (forward → backward → update) thousands of times, and the network gradually gets better.

### 5.3 The one piece of math to appreciate: the chain rule
How does backprop compute each weight's "share of the blame"? With calculus's **chain rule**. You
don't need to derive it, just get the intuition: the loss depends on the output, which depends on the
previous layer, which depends on the layer before it... The chain rule lets you multiply these
step-by-step dependencies together to find how the loss changes with respect to *any* weight, no
matter how deep. Backprop is basically the chain rule applied efficiently, layer by layer, from output
back to input.

> **The whole training loop in one line:** forward pass → compute loss → backpropagate to get
> gradients → update weights with gradient descent → repeat. Everything else in this note is about
> making this loop work *well.*

---

## 6. Training details: epochs, batches, optimizers

### 6.1 Epochs and batches
- **Batch** — a small group of training examples processed together before updating the weights
  (e.g. 32 samples). (This is the mini-batch gradient descent from the ML track.)
- **Epoch** — one full pass through the *entire* training dataset. You train for many epochs.
- The **learning rate** (step size) is still the most important knob — too big overshoots, too small
  crawls.

### 6.2 Optimizers (smarter gradient descent)
Plain gradient descent works, but smarter "optimizers" adjust the weights more cleverly and train
faster:
- **SGD with Momentum** — remembers the direction it's been heading and keeps some of that momentum,
  like a **ball rolling downhill** — it powers through small bumps and flat spots instead of getting
  stuck. Faster, smoother.
- **AdaGrad / RMSProp** — give each weight its *own* learning rate, adapting based on its history
  (features that update rarely get bigger steps).
- **Adam** — combines momentum + adaptive learning rates. **This is the default optimizer** for most
  problems — reliable and fast. When in doubt, use Adam.

*(Behind these is the "exponentially weighted moving average" — a way of smoothing recent gradients so
the optimizer follows the general trend instead of every jittery step.)*

---

## 7. The Vanishing & Exploding Gradient Problem

When backpropagation multiplies many small numbers together across many layers (the chain rule), the
gradients can shrink toward **zero** by the time they reach the early layers — so those layers barely
update and **stop learning.** This is the **vanishing gradient problem**, and it's why very deep
networks were historically hard to train (and why sigmoid/tanh in hidden layers are bad — they shrink
gradients).

The opposite can also happen — gradients blow up to **huge** numbers (**exploding gradients**), making
training unstable.

**The fixes** (a preview of the tricks below): **ReLU** activations, careful **weight initialization**,
**batch normalization**, and (for exploding) **gradient clipping.**

---

## 8. Tricks That Make Training Actually Work

Modern deep learning relies on these. Know what each does:

- **Weight Initialization.** You must start the weights at good random values — not all zeros (then all
  neurons learn the same thing), not too big/small (vanishing/exploding). Smart schemes:
  **Xavier/Glorot** (for sigmoid/tanh) and **He initialization** (for ReLU). Libraries do this for you,
  but know it matters.
- **Batch Normalization.** Normalizes the inputs to each layer (keeping them at a nice scale) *during*
  training. This makes training **faster and more stable**, and helps with vanishing gradients. Widely
  used.
- **Regularization (fighting overfitting)** — deep networks have millions of parameters, so they overfit
  easily. Cures:
  - **Dropout** — during training, randomly "turn off" a fraction of neurons each step. This stops the
    network from over-relying on any single neuron and forces redundancy — like a team where everyone
    can cover for anyone. A very effective, deep-learning-specific trick.
  - **L2 regularization (weight decay)** — penalize large weights (same idea as Ridge in the ML track).
  - **Early stopping** — watch validation performance during training and **stop when it stops
    improving** (before the model starts memorizing). Simple and powerful.
  - **Data augmentation** — create more training data by slightly altering existing examples (covered
    for images in topic 03).

---

## 9. Building one in Keras (it's LEGO)

```python
from tensorflow import keras
from tensorflow.keras import layers

model = keras.Sequential([
    layers.Dense(128, activation='relu', input_shape=(n_features,)),  # hidden layer 1
    layers.Dropout(0.3),                                              # regularization
    layers.Dense(64,  activation='relu'),                            # hidden layer 2
    layers.Dense(1,   activation='sigmoid'),                         # output (binary)
])

model.compile(
    optimizer='adam',                     # the reliable default optimizer
    loss='binary_crossentropy',           # matches binary classification
    metrics=['accuracy'],
)

# EarlyStopping = stop when validation loss stops improving (fights overfitting)
es = keras.callbacks.EarlyStopping(patience=5, restore_best_weights=True)
model.fit(X_train, y_train, validation_split=0.2, epochs=100, batch_size=32, callbacks=[es])
```

Notice: you stack layers, pick an activation per layer, choose a loss + optimizer, and call `.fit`.
Keras handles forward prop, backprop, and the gradient updates for you.

---

## 10. Key Takeaways

- A **neuron** does a weighted sum of inputs + bias, then an **activation function**. A network stacks
  neurons in **layers** (input → hidden → output); the **weights** are what it learns.
- **Forward propagation** runs data through to get a prediction. **Activation functions** add the
  non-linearity that makes deep networks powerful — **ReLU** is the default for hidden layers;
  sigmoid/softmax for outputs.
- **Backpropagation** is how it learns: assign "blame" for the error backwards through the layers
  (using the chain rule) to get each weight's gradient, then **update weights with gradient descent.**
  The loop: forward → loss → backprop → update → repeat.
- **Optimizers** (Adam is the go-to) make gradient descent faster/smarter; **batch size** and
  **epochs** control the training loop.
- **Vanishing/exploding gradients** plague deep networks; fixes include **ReLU, good weight
  initialization, and batch normalization.**
- Deep nets overfit easily — fight it with **dropout, L2, early stopping, and data augmentation.**

---

## 11. Check Your Understanding

1. Describe what a single neuron computes, in plain words (the weighted sum + bias + activation).
2. Why are activation functions essential? What happens to a deep network without them?
3. Which activation would you use for: (a) hidden layers, (b) a binary-classification output,
   (c) a 5-class output?
4. Explain forward propagation vs backpropagation in one sentence each.
5. Explain backpropagation using the "assigning blame backwards" analogy.
6. What is the vanishing gradient problem, and name two things that help fix it.
7. What does dropout do, and why does it reduce overfitting?
8. Why is Adam usually a good default optimizer? What does "momentum" add to gradient descent?
9. What's the difference between a batch and an epoch?

**Try it hands-on:**
- Build the Keras network above on a real tabular dataset. Train it *without* dropout/early stopping
  and watch it overfit (training accuracy ≫ validation accuracy). Then add dropout + early stopping and
  watch the gap shrink.
- Swap the hidden-layer activation from `relu` to `sigmoid` on a deep (5+ layer) network and observe
  training get slower/worse — you're seeing vanishing gradients in action.

---

### What's next
→ **03 · Convolutional Neural Networks (CNNs)** — a special network architecture built for **images**,
using "filters" that scan for visual patterns. The tech behind computer vision.

# 02 · Calculus

> ⭐ **This is how machines learn.** Not a metaphor — gradient descent, the algorithm that trains every
> neural network from linear regression to GPT, is *literally* calculus applied in a loop. If you
> understand one idea from this whole track, make it **the gradient**.
>
> **The one idea: the derivative tells you which way to nudge something to make a number go down.** That
> number is the model's error. Nudge, re-measure, nudge again — that's training.

---

## 1. The derivative is a slope, and a slope is sensitivity

Forget the limits and the $\frac{dy}{dx}$ notation for a second. ⭐ **A derivative answers one question: if
I change the input a tiny bit, how much does the output change?**

- Derivative of 3 → change the input, output barely moves. **Insensitive.**
- Derivative of 100 → a tiny input change swings the output hugely. **Very sensitive.**
- Derivative of 0 → you're at a **flat spot** — a peak, a valley, or a plateau. ⭐ **This one matters
  enormously**, because the bottom of a valley is exactly where a trained model wants to be.

Geometrically it's the **slope** of the curve at a point: steep uphill = large positive, steep downhill =
large negative, flat = zero.

⭐ **The ML translation: "how sensitive is the model's error to this one weight?"** If nudging a weight up
sharply increases the error, the derivative is large and positive — so you nudge it *down*. Do that for
every weight at once and you're training.

---

## 2. The gradient — which way is uphill, in many dimensions

A model has millions of weights, not one. The **gradient** is just ⭐ **the derivative with respect to every
weight, bundled into a vector** (topic 01 — it's a list of numbers). Each entry says "how sensitive is the
error to *this* particular weight?"

⭐ **The gradient points in the direction of steepest *increase*.** It's the compass that says "uphill is
THAT way." So to *reduce* error, you go the opposite way:

$$\text{new weights} = \text{old weights} - \eta \cdot \nabla \text{error}$$

That's **gradient descent**, and that equation *is* machine learning. In words: **stand on the error
landscape, feel which way is downhill, take a small step, repeat.**

- $\nabla \text{error}$ (the gradient) — the uphill compass. The minus sign turns it downhill.
- $\eta$ (**the learning rate**) — your step size. ⭐ **Too big and you leap over the valley and diverge;
  too small and training takes forever.** Tuning it is one of the first knobs you'll touch in practice.

⭐ **"Descending a hill in fog, one downhill step at a time" is the correct and complete mental image for
how every neural network learns.** Everything else is detail.

---

## 3. The chain rule — why "backpropagation" exists

A neural network is functions inside functions inside functions: the input goes through layer 1, whose
output feeds layer 2, and so on for dozens of layers. To train it, you need the derivative of the *final*
error with respect to a weight buried in the *first* layer. How?

⭐ **The chain rule: to differentiate nested functions, multiply the derivatives of each layer together.**
If $y$ depends on $u$ and $u$ depends on $x$:
$$\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$$

Sensitivities *multiply* through a chain. If the error is twice as sensitive to layer 2's output, and
layer 2's output is three times as sensitive to that early weight, then the error is $2 \times 3 = 6$ times
as sensitive to the weight.

⭐ **Backpropagation is the chain rule applied backwards through a network** — start at the error, walk
layer by layer toward the input, multiplying sensitivities as you go. That's the entire algorithm, and it's
this one rule. *(DL topic 02 builds the full picture; the reason it works is right here.)*

⚠️ **This also explains vanishing gradients.** Multiply many numbers smaller than 1 and the product rushes
toward zero — so in a very deep network, the early layers can receive a gradient so tiny they barely learn.
That failure mode, and the architectures invented to dodge it, is a chain-rule consequence.

---

## 4. The little you actually need to compute

You will almost never differentiate by hand — ⭐ **frameworks like PyTorch do it automatically**
("autograd"). But recognising a few shapes lets you read the ML literature:

| Function | Derivative | Where it shows up |
|---|---|---|
| $x^2$ | $2x$ | squared error loss |
| $e^x$ | $e^x$ | softmax, sigmoid |
| $\ln(x)$ | $1/x$ | cross-entropy loss, log-likelihood |
| constant | $0$ | a flat direction |

⭐ **The two facts worth truly internalising:** a derivative of **zero means a flat spot** (candidate
minimum — where training wants to end up), and the **sign tells you direction** (positive = went uphill, so
step back the other way).

---

## 5. Integrals — the other half, lighter touch

Differentiation asks "how fast is this changing?" **Integration** asks the reverse: "add up all these tiny
pieces — what's the total area under the curve?"

You'll meet it far less often in day-to-day ML, but it underpins **probability** (topic 03): the area under
a probability curve between two points is ⭐ **the chance of landing in that range**. "What's the
probability a value falls between 5 and 10?" is an integral. That's the main place it'll surface, so a
working intuition — *integral = accumulated area = total probability* — is enough.

---

## 6. Key Takeaways

- ⭐ **A derivative is sensitivity: change the input a little, how much does the output move?** Zero = a
  flat spot (a minimum, where a trained model wants to be).
- ⭐ **The gradient is every weight's derivative bundled into a vector — the "which way is uphill"
  compass.** Step the opposite way to cut error.
- ⭐ **Gradient descent — `weights -= η · gradient` — IS how models learn.** Downhill in fog, one small
  step at a time. The learning rate $\eta$ is the step size: too big diverges, too small crawls.
- ⭐ **The chain rule multiplies sensitivities through nested functions; backprop is the chain rule run
  backwards through the layers.** ⚠️ Many small factors multiplying toward zero = vanishing gradients.
- ⭐ **You won't differentiate by hand — autograd does it.** But "zero derivative = flat" and "sign =
  direction" are worth owning.
- **Integration = accumulated area**, and it's how a probability curve becomes an actual probability.

---

## 7. Check Your Understanding

1. ⭐ **In plain words, what does a derivative measure?** What's special about a derivative of zero?
2. Translate "the derivative of the error with respect to a weight is large and positive" into an action.
3. ⭐ **What is the gradient, and which direction does it point?** Why does gradient descent subtract it?
4. What does the learning rate control? What happens if it's much too large? Too small?
5. ⭐ **State the chain rule in words** ("sensitivities ___ through a chain"). What algorithm is it the
   engine of?
6. Why can very deep networks suffer vanishing gradients? Tie it to the chain rule.
7. Do you differentiate by hand when training a model? What does it instead?
8. What does an integral compute, and what does the area under a probability curve represent?

**Do this now:**
- ⭐ Watch [3Blue1Brown's "Essence of Calculus," chapter 1](https://www.3blue1brown.com/topics/calculus). It
  builds the derivative from pictures, and it will do more for you than re-reading this.
- In a notebook, define `f = lambda x: x**2` and estimate the slope at $x=3$ numerically:
  `(f(3.001) - f(3)) / 0.001`. ⭐ **You should get ≈ 6, which is $2x$ at $x=3$.** You just did calculus with
  no calculus.

---

### What's next
→ **03 · Probability & Statistics** — because a model's output is rarely a fact; it's a probability.

# 03 · Probability & Statistics

> ⭐ **Machine learning is applied probability wearing a hard hat.** A classifier doesn't say "this is a
> cat" — it says "84% cat." A language model doesn't know the next word — it has a *distribution* over every
> possible next word and samples from it. **Uncertainty isn't a bug in ML; it's the whole subject.**
>
> **The one idea: a model outputs a probability, and training makes those probabilities match reality as
> closely as possible.**

---

## 1. Probability is a number between 0 and 1 for how much you believe something

$0$ = impossible, $1$ = certain, $0.5$ = a coin flip. That's it. Two framings, and ⭐ **ML quietly uses
both**:
- **Frequentist**: "out of 1000 emails like this, 970 were spam" → $P(\text{spam}) = 0.97$.
- **Bayesian**: "given what I've seen, my *belief* it's spam is 0.97" — belief that updates as evidence
  arrives.

⭐ **A model's confidence is exactly this number.** When a network's final layer outputs $0.84$ for "cat,"
that's a probability, produced by a **softmax** (DL topic 02) that squashes raw scores into numbers that are
positive and sum to 1 — i.e. into a valid probability distribution.

---

## 2. Distributions — the shape of what's likely

A **distribution** describes how probability is spread across possible values. A few you'll meet by name:

- ⭐ **Normal (Gaussian)** — the bell curve. Shows up everywhere: measurement noise, weight initialisation,
  the assumption behind least-squares regression. Defined by its **mean** (centre) and **variance**
  (spread). When someone says "assume Gaussian noise," this is it.
- **Bernoulli** — one yes/no event with probability $p$. A single spam/not-spam label.
- **Uniform** — every value equally likely. What `random()` gives you.

⭐ **The mental model: a distribution is a curve, and the area under it between two points is the
probability of landing in that range** (topic 02 — that's the integral). The total area is always exactly
1: *something* has to happen.

---

## 3. Expectation — the long-run average, and the thing you actually optimise

The **expected value** $\mathbb{E}[X]$ is the average outcome if you repeated the experiment forever:
weight each outcome by its probability and sum.

$$\mathbb{E}[X] = \sum (\text{value} \times \text{its probability})$$

A fair die: $\mathbb{E} = 1(\tfrac16) + 2(\tfrac16) + \dots + 6(\tfrac16) = 3.5$. You never *roll* a 3.5 —
it's the long-run average.

⭐ **Why this is central: a loss function is an expectation.** "Average error over all the data" is an
expected value, and ⭐ **training a model is minimising an expected loss** (topic 02's gradient descent does
the minimising). Every time you see $\mathbb{E}$ in an ML paper, read it as "the average of, weighted by how
likely each case is."

---

## 4. Variance and the bias–variance tradeoff — the most important idea in practical ML

**Variance** measures spread: how far outcomes typically sit from the mean. Low variance = tightly
clustered; high variance = all over the place.

That word becomes ⭐ **the central tension in ML — the bias–variance tradeoff** (ML topic 07):

| | **Bias** (too simple) | **Variance** (too complex) |
|---|---|---|
| What it is | model can't capture the real pattern | model memorises noise in the training data |
| Symptom | bad on training *and* test data | great on training, **bad on test** |
| Name | ⭐ **underfitting** | ⭐ **overfitting** |
| Fix | bigger/richer model | more data, regularisation, simpler model |

⭐ **This is the problem you'll fight in every real project.** A model that's too simple misses the signal
(bias); one that's too complex chases the noise (variance). The whole craft is finding the balance — and
it's why you *always* hold out a test set the model never trained on. **Great training accuracy means
nothing if test accuracy is poor; that gap is variance talking.**

---

## 5. Bayes' theorem — updating belief with evidence

⭐ **Bayes' theorem is how you flip a conditional probability around** — how to get $P(\text{disease} \mid
\text{positive test})$ from $P(\text{positive test} \mid \text{disease})$:

$$P(A \mid B) = \frac{P(B \mid A)\, P(A)}{P(B)}$$

The famous, counterintuitive lesson: ⭐ **a positive result on an accurate test for a rare disease is
*still* probably a false alarm**, because the disease being rare ($P(A)$ tiny) drags the answer down. Base
rates dominate. This trips up doctors and engineers alike, and it's why "99% accurate" is a near-meaningless
claim without knowing how common the thing is.

In ML it's the backbone of **Naive Bayes** classifiers (spam filtering, ML topic 04) and the entire
Bayesian view of learning: **start with a prior belief, see data, update to a posterior.** That loop —
prior → evidence → posterior — is Bayes.

---

## 6. The statistics you'll reach for constantly

- ⭐ **Mean vs median** — the median resists outliers, the mean doesn't. One billionaire wrecks a mean
  income; the median shrugs. **Know which your data needs.**
- **Standard deviation** — variance's square root, back in the original units. "Within one std of the mean"
  covers ~68% of a normal distribution.
- ⭐ **Correlation ≠ causation** — the oldest trap in the book, and models fall for it constantly. A model
  that learns "ice-cream sales predict drownings" has found a real correlation and zero causation (summer
  causes both). ⚠️ **This is where deployed models embarrass you.**
- ⭐ **Normalisation / standardisation** — rescaling features to a common range or to mean-0/std-1. Not
  optional: features on wildly different scales (age 0–100 vs income 0–1,000,000) break gradient descent
  and distance calculations. **One of the first things you'll do to real data** (ML topic 02).

---

## 7. Key Takeaways

- ⭐ **A model outputs a probability, not a fact.** "84% cat." Softmax turns raw scores into a valid
  distribution.
- ⭐ **A distribution is the shape of what's likely; area under the curve = probability.** The Normal bell
  curve is the one you'll meet most.
- ⭐ **Expectation is the probability-weighted average — and a loss function is an expectation.** Training
  minimises expected loss.
- ⭐ **Bias–variance is the central practical tension: underfitting vs overfitting.** Always judge on a
  held-out test set; the train/test gap is variance.
- ⭐ **Bayes flips conditionals and updates belief with evidence** — and base rates mean a positive test for
  a rare thing is often a false alarm.
- ⭐ **Mean vs median (outliers), correlation ≠ causation, and normalise your features.** These three save
  you from real, embarrassing mistakes.

---

## 8. Check Your Understanding

1. ⭐ **When a classifier says "0.84 cat," what is that number, and what produced it?**
2. What two numbers define a Normal distribution? What does the area under a probability curve represent?
3. ⭐ **What is expectation in one sentence, and why does "a loss function is an expectation" matter?**
4. ⭐ **Define underfitting and overfitting.** Which one shows great training accuracy but poor test
   accuracy, and what is that a symptom of?
5. Why do you always evaluate on data the model never trained on?
6. ⭐ **A test is 99% accurate and you test positive for a rare disease. Are you probably sick? Why not?**
7. Give an example of correlation without causation. Why is this dangerous for a deployed model?
8. Why must you normalise features before training? What breaks if you don't?

**Do this now:**
- ⭐ In a notebook: `import numpy as np; x = np.random.normal(0, 1, 10000)`. Then `x.mean()`, `x.std()`,
  and `plt.hist(x, bins=50)`. **Watch the bell curve appear** and confirm the mean ≈ 0, std ≈ 1.
- Look up the "false positive paradox" worked example once. ⭐ **The numbers are more convincing than the
  formula** — it's the fastest way to make Bayes intuitive.

---

### What's next
→ **04 · Matrices** — the mechanics behind topic 01: how the transformations are actually computed.

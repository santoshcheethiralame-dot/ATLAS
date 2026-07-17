# 03 · Regression Techniques

> **This is the most math-heavy topic so far — but don't panic.** We'll build every idea slowly,
> explain every symbol in plain English, and use analogies. This is where you meet the
> **"cost function → gradient descent → regularization"** engine that powers a huge amount of ML
> *and* all of deep learning. Worth going slow. Read top to bottom.

---

## 1. What is Regression? (the simple version)

**Regression = predicting a number.** How much will this house sell for? What'll the temperature
be tomorrow? How many units will we sell?

It's a type of **supervised learning** (you have examples with answers), where the answer `y` is a
**continuous number** (any value, not a category). Contrast with classification, which predicts a
category — that's the next topic.

---

## 2. Simple Linear Regression (fitting a straight line)

Let's start with the simplest case: predict `y` from a single feature `x`. For example, predict a
house's price from its size.

The idea: **draw the best straight line through your data points.** A straight line is described by:
$$\hat{y} = mx + b$$
(You might also see it written `ŷ = β₀ + β₁x` — same thing, different letters.) Let's decode it:
- `ŷ` (read "y-hat") = the model's **predicted** value.
- `x` = the input feature (house size).
- `m` = the **slope** — how much `y` goes up when `x` goes up by 1. (Price increase per extra sq ft.)
- `b` = the **intercept** — the predicted `y` when `x` is 0. (Where the line crosses the vertical
  axis.)

So the whole "learning" here is just: **find the best `m` and `b`** — the line that fits the dots
best.

### 2.1 What does "best" mean? (the cost function)
"Best" = the line where the predictions are, on average, closest to the real answers. For each data
point, the **error** (or "residual") is how far off we are: `(real y − predicted y)`.

We measure total badness with the **Mean Squared Error (MSE)**:
$$J(m, b) = \frac{1}{n}\sum_{i=1}^{n}(y_i - \hat{y}_i)^2$$
Decoding it in plain English: for every data point, take the error, **square it** (so negatives and
positives don't cancel out, and big mistakes get punished extra hard), add them all up, and divide
by the number of points `n` to get the average. `J` is the "cost" — how wrong the line is. **We want
`m` and `b` that make `J` as small as possible.** This approach is called **Ordinary Least Squares
(OLS)** — "least squares" because we minimize the squared errors.

### 2.2 The exact answer (a formula that just gives you the best line)
For this simple one-feature case, calculus gives an exact formula for the best `m` and `b` (you set
the "slope of the cost" to zero to find the bottom of the bowl). You don't need to memorize the
derivation, but here's the result:
$$m = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2}, \qquad b = \bar{y} - m\bar{x}$$
In words: the slope is basically "how much x and y vary together, divided by how much x varies on
its own," and the line always passes through the average point `(x̄, ȳ)` (the bars mean "average").

This exact formula is neat, but it doesn't work for most bigger/complex models. So we need a more
general tool — and it's one of the most important ideas in all of ML:

---

## 3. Gradient Descent (the universal "find the bottom" method)

Gradient descent is the workhorse that trains huge numbers of ML and deep learning models. The idea
is beautifully simple.

### 3.1 The analogy
Imagine you're standing on a foggy hill and want to reach the lowest point in the valley, but you
can only see the ground right at your feet. What do you do? **Feel which direction slopes downward,
take a step that way, and repeat.** Eventually you reach the bottom.

That's gradient descent. The "hill" is the cost function `J` (the landscape of how-wrong-the-model-is
for different parameter values). You want the lowest point (smallest cost). You can't see the whole
landscape, but you can feel the *slope* at your current spot and step downhill.

### 3.2 The mechanics
- The **gradient** (written `∇J`) is just a fancy word for "the slope" — it points in the direction
  the cost *increases* fastest. So to go *down*, we step in the **opposite** direction.
- The size of each step is controlled by the **learning rate** `α` (alpha).

The update rule (repeat this over and over):
$$\theta := \theta - \alpha \cdot \nabla J(\theta)$$
In words: "new parameter = old parameter − (step size × slope)." Here `θ` (theta) just stands for
whatever parameters we're adjusting (`m` and `b`). We nudge them downhill, again and again, until
the cost stops shrinking (we've reached the bottom — "convergence").

### 3.3 The learning rate `α` — the make-or-break setting
This one number is critical:
- **Too small** → you take tiny baby steps and take forever to reach the bottom.
- **Too big** → you take giant leaps, overshoot the valley, and might bounce around or even fly
  *out* of it (the cost explodes). 
- **Just right** → smooth, steady descent.

**How to check:** plot the cost after each step. It should smoothly go down. If it's jumping around
or increasing, your `α` is too big. Tip: scaling your features (topic 02) makes the "valley" nicely
round instead of a stretched ravine, so gradient descent converges much faster.

### 3.4 Three flavours of gradient descent
They differ in **how many data points you use to compute each downhill step:**

| Flavour | Points per step | Analogy | Trade-off |
|---|---|---|---|
| **Batch GD** | ALL of them | carefully survey the whole hill before each step | very stable but slow; needs all data in memory |
| **Stochastic GD (SGD)** | just 1 (random) | take a step based on one quick glance | fast but jittery/noisy path |
| **Mini-batch GD** | a small group (e.g. 32) | glance at a handful before stepping | **best of both** — fast AND fairly stable |

**Mini-batch is what's used in practice** (all of deep learning uses it). One full pass through all
your training data is called an **epoch**.

---

## 4. Multiple Linear Regression (many features)

Real problems have many features (house price depends on size *and* bedrooms *and* location...). We
just extend the line into higher dimensions:
$$\hat{y} = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \dots + \beta_d x_d$$
In words: start with a base value `β₀`, then add each feature times its own weight. Each weight `βⱼ`
says how much that feature pushes the prediction up or down. (Geometrically, instead of a line
you're now fitting a flat "plane" or "hyperplane" through the data.)

### 4.1 The exact-answer shortcut (Normal Equation)
Just like the simple case had an exact formula, so does this one — the **Normal Equation:**
$$\hat{\beta} = (X^\top X)^{-1} X^\top y$$
You don't need to derive it, but know the trade-offs:
- ✅ Exact answer, no learning rate to tune, no iterations.
- ❌ It involves "inverting a matrix," which becomes **painfully slow when you have many features**
  (and can outright fail if some features are perfectly correlated). That's exactly when gradient
  descent (or regularization, below) wins.

### 4.2 What linear regression quietly assumes (good to know)
Linear regression works best when: the relationship really is roughly linear, the errors are
independent and have roughly constant spread, and no two features are perfectly correlated. You don't
need to memorize these now — just know that if results look weird, a broken assumption might be why.

---

## 5. Polynomial Regression (fitting curves)

What if the data curves and a straight line won't fit? Trick: **add powers of your feature** (`x²`,
`x³`, ...) as new features, then fit a linear model on them:
$$\hat{y} = \beta_0 + \beta_1 x + \beta_2 x^2 + \dots + \beta_k x^k$$
Now the model can bend and curve to fit the data. The **degree `k`** (highest power) controls how
wiggly it can get — and this is your first taste of a crucial balancing act:
- **Low degree (like 1)** → too rigid, misses the curve (**underfitting**).
- **High degree (like 15)** → so wiggly it threads through every single point including the noise
  (**overfitting**).

Which brings us to the single most important concept in this topic:

---

## 6. The Bias–Variance Trade-off (the heart of ML)

Remember overfitting vs underfitting from topic 01? Here's the precise version. The error a model
makes on new data comes from three sources:

$$\text{Total Error} = \text{Bias}^2 + \text{Variance} + \text{Irreducible Noise}$$

Let's translate each:
- **Bias** = error from the model being **too simple / making wrong assumptions.** High bias =
  **underfitting.** The model is bad on *both* training and new data. (A straight line through curvy
  data.)
- **Variance** = error from the model being **too sensitive to the exact training data.** High
  variance = **overfitting.** Great on training data, bad on new data — it memorized noise. (A
  degree-15 curve.)
- **Irreducible noise** = randomness in the world you can never predict away. Nothing you can do.

**The trade-off:** making a model more complex *lowers bias but raises variance*, and vice versa.
The art is finding the **sweet spot** — complex enough to catch the pattern, simple enough not to
memorize noise.

**How to diagnose which problem you have:** compare training error to validation error.
- Both high and close together → **high bias** (underfitting). Fix: more complex model, better
  features.
- Training error low but validation error much higher (big gap) → **high variance** (overfitting).
  Fix: more data, a simpler model, or **regularization** ↓.

---

## 7. Regularization (the cure for overfitting)

**The idea:** overfit models tend to have big, wild coefficients that swing hard to fit every point.
Regularization **adds a penalty for big coefficients** to the cost function, gently forcing the model
to stay simpler and smoother. This trades a tiny bit of bias for a big drop in variance. (Reminder:
**scale your features first**, or the penalty is unfair to differently-sized features.)

There are three flavours:

### 7.1 Ridge Regression (a.k.a. L2 regularization)
$$J = \underbrace{\sum (y_i - \hat{y}_i)^2}_{\text{normal error}} + \lambda \sum_{j}\beta_j^2$$
In words: the normal squared-error cost, **plus** a penalty equal to the sum of the *squared*
coefficients, scaled by `λ` (lambda). 
- `λ` controls the strength: `λ = 0` is plain regression; big `λ` squeezes coefficients toward zero.
- Effect: it **shrinks** all coefficients toward zero (making the model gentler) but **rarely makes
  any exactly zero.** It keeps all features, just tames them.
- Bonus: it fixes the "perfectly-correlated features" problem the Normal Equation chokes on.

### 7.2 Lasso Regression (a.k.a. L1 regularization)
$$J = \sum (y_i - \hat{y}_i)^2 + \lambda \sum_{j}|\beta_j|$$
Almost the same, but the penalty uses the **absolute value** `|βⱼ|` instead of the square. This tiny
change has a big effect: Lasso drives some coefficients **exactly to zero.** A zero coefficient means
that feature is completely ignored — so **Lasso automatically does feature selection** for you,
producing a simpler model that uses only the important features.

### 7.3 Why does Lasso zero-out features but Ridge doesn't? (the classic question)
Here's the intuition without heavy math:
- Think of the penalty as pulling each coefficient toward zero.
- **Ridge's** pull gets *weaker as the coefficient gets smaller* (because the penalty is squared —
  the slope of `β²` shrinks near zero). So a small coefficient only gets nudged a tiny bit — it
  approaches zero but never quite arrives.
- **Lasso's** pull is a *constant strength* no matter how small the coefficient is (the slope of
  `|β|` is the same everywhere). So it keeps pulling with full force until the coefficient hits
  **exactly zero** — and then it stays there.

(There's also a famous geometric picture: Lasso's constraint region is a diamond with sharp corners
*on the axes*, and the solution tends to land on a corner — where some coefficients are exactly zero.
Ridge's region is a smooth circle with no corners, so it doesn't.)

### 7.4 ElasticNet (the best of both)
$$J = \sum (y_i - \hat{y}_i)^2 + \lambda_1 \sum |\beta_j| + \lambda_2 \sum \beta_j^2$$
Just combines Lasso (L1) and Ridge (L2) penalties. You get Lasso's feature-selection *and* Ridge's
stability. Useful when you have many features, especially correlated ones.

> **Quick guide:** Ridge = keep all features but shrink them (when most features matter). Lasso =
> want a simple model using only the key features. ElasticNet = many/correlated features, or when
> unsure.

---

## 8. How to Judge a Regression Model (metrics)

After training, you measure how good the predictions `ŷ` are versus the real answers `y` **on the
test set.** The main metrics:

- **MAE (Mean Absolute Error)** — average of `|real − predicted|`. **Plain English:** "on average,
  how far off am I?" Same units as your target (e.g. rupees), easy to understand, and it doesn't
  overreact to outliers.
- **MSE (Mean Squared Error)** — average of `(real − predicted)²`. Punishes big mistakes much harder
  (because of the squaring). Downside: its units are squared (rupees², hard to interpret).
- **RMSE (Root Mean Squared Error)** — the square root of MSE. This brings the units back to normal
  (rupees) *and* still punishes big errors. **The most commonly reported metric.**
- **R² (R-squared)** — "how much of the variation did my model explain?" On a scale where:
  - `1.0` = perfect predictions,
  - `0.0` = no better than just guessing the average every time,
  - **negative** = worse than guessing the average (your model is actively bad).
  $$R^2 = 1 - \frac{\text{your model's squared error}}{\text{error from just guessing the average}}$$
- **Adjusted R²** — a fixed-up R². Plain R² has a flaw: it *always* goes up when you add more
  features, even useless random ones. Adjusted R² *penalizes* adding features, so it only rises if a
  new feature genuinely helps. Use it when comparing models with different numbers of features.

> **MAE vs RMSE — which to report?** If you don't want a few big outlier errors to dominate the
> score, use **MAE**. If big errors are especially costly and you want to punish them, use **RMSE**.

---

## 9. Putting It Together (code)

```python
from sklearn.linear_model import LinearRegression, Ridge, Lasso
from sklearn.preprocessing import StandardScaler, PolynomialFeatures
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import numpy as np

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)

# A Ridge model with polynomial features + scaling, all leak-safe inside a pipeline
model = Pipeline([
    ('poly',  PolynomialFeatures(degree=2)),   # let it fit curves
    ('scale', StandardScaler()),               # scale (needed before regularization)
    ('ridge', Ridge(alpha=1.0)),               # alpha is lambda — the penalty strength
])
model.fit(X_tr, y_tr)
pred = model.predict(X_te)
print('RMSE:', np.sqrt(mean_squared_error(y_te, pred)))   # error in the target's units
print('R2  :', r2_score(y_te, pred))                      # fraction of variance explained
# You'd then try different alpha values and pick the best using cross-validation (topic 07).
```

---

## 10. Key Takeaways

- Regression predicts a **number**; the basic tool is fitting a **straight line** by minimizing
  **squared error** (OLS).
- **Gradient descent** is the universal "walk downhill to the lowest cost" method. The **learning
  rate** is the make-or-break knob (too big = overshoot, too small = crawl). Batch/SGD/mini-batch
  trade stability for speed; **mini-batch wins in practice.** Scale features to help it.
- The **Normal Equation** gives an exact answer but is slow with many features.
- **Polynomial degree** and model complexity ride the **bias–variance trade-off** — the master dial
  of under- vs over-fitting.
- **Regularization** cures overfitting by penalizing big coefficients: **Ridge (L2)** shrinks them,
  **Lasso (L1)** zeros some out (= automatic feature selection), **ElasticNet** blends both. Know
  *why* Lasso creates zeros (constant pull vs weakening pull).
- Report the metric that fits your goal: **RMSE/MAE** for typical error size, **R²/Adjusted R²** for
  "how much did I explain."

---

## 11. Check Your Understanding

1. In `ŷ = mx + b`, what do `m` and `b` mean in plain words?
2. Why do we *square* the errors in the cost function instead of just adding them up?
3. Explain gradient descent using the "foggy hill" analogy. What role does the learning rate play?
4. What happens if the learning rate is too big? Too small?
5. Batch vs stochastic vs mini-batch GD — which would you use for a giant dataset, and why?
6. Explain the bias–variance trade-off using polynomial degree (degree 1 vs degree 15).
7. **Why does Lasso set some coefficients to exactly zero while Ridge only shrinks them?** (Use the
   "constant pull vs weakening pull" idea.)
8. Your R² on the test set is −0.2. What does that literally mean about your model?
9. Why can adding a useless random feature raise plain R² but lower Adjusted R²?

**Try it hands-on:**
- Code batch gradient descent for a simple line from scratch in NumPy, and plot the cost after each
  step for learning rates 0.001, 0.01, 0.1, and 1.0. Watch some converge nicely and others explode.
- On a dataset with some irrelevant features, fit Ridge and Lasso and print their coefficients.
  Confirm Lasso sets several to exactly 0 while Ridge just makes them small.

---

### What's next
→ **04 · Classification Techniques** — predicting *categories* instead of numbers: logistic
regression (and the sigmoid/log-loss machinery), decision trees, and the metrics that reveal when
"accuracy" is secretly lying to you.

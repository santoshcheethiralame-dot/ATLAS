# 03 · Regression Techniques

> Track: Machine Learning · Maps to the "Regression Techniques" section.
> Regression is where you meet the **cost function → optimization → regularization** engine
> that powers a huge fraction of ML (and all of deep learning's training loop). Go slow here.

---

## 1. What regression is

Supervised learning where the **target `y` is continuous**. Learn a function `f(X) ≈ y` and
predict a number: price, temperature, demand. Contrast with classification (discrete class).

---

## 2. Simple Linear Regression (one feature)

Model a straight line:
$$\hat{y} = mx + b \quad\text{(often written } \hat{y} = \beta_0 + \beta_1 x)$$
- `m` (slope) = how much `y` changes per unit `x`.
- `b` (intercept) = predicted `y` when `x = 0`.

We want the line that best fits the data. "Best" = smallest total error between predictions
`ŷᵢ` and truth `yᵢ`.

### 2.1 The cost function (MSE)
Use squared errors (so signs don't cancel and big errors are punished harder):
$$J(m, b) = \frac{1}{n}\sum_{i=1}^{n}(y_i - \hat{y}_i)^2 = \frac{1}{n}\sum_{i=1}^{n}(y_i - (mx_i + b))^2$$
This is **Ordinary Least Squares (OLS)** — minimize the sum of squared residuals.

### 2.2 Closed-form solution (derivation)
Minimize `J` by setting partial derivatives to zero.

∂J/∂b = 0:
$$\frac{\partial J}{\partial b} = \frac{-2}{n}\sum (y_i - mx_i - b) = 0 \;\Rightarrow\; \sum y_i = m\sum x_i + nb$$

∂J/∂m = 0:
$$\frac{\partial J}{\partial m} = \frac{-2}{n}\sum x_i(y_i - mx_i - b) = 0$$

Solving these two "normal equations" simultaneously gives the classic closed form:
$$\boxed{\,m = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2}\,}, \qquad b = \bar{y} - m\bar{x}$$
Interpretation: slope = covariance(x, y) / variance(x). The line passes through the mean
point `(x̄, ȳ)`.

---

## 3. Gradient Descent (the general optimizer)

Closed-form OLS is neat but doesn't scale (matrix inversion is O(features³)) and doesn't
exist for most models (logistic regression, neural nets). **Gradient descent (GD)** is the
universal alternative: iteratively step *downhill* on the cost surface.

### 3.1 The idea
The gradient `∇J` points in the direction of steepest *increase*. To minimize, step in the
*opposite* direction, scaled by a **learning rate α**:
$$\theta := \theta - \alpha \,\nabla J(\theta)$$
For linear regression parameters:
$$m := m - \alpha \frac{\partial J}{\partial m}, \qquad b := b - \alpha \frac{\partial J}{\partial b}$$
with (from §2.2)
$$\frac{\partial J}{\partial m} = \frac{-2}{n}\sum x_i(y_i - \hat{y}_i), \qquad \frac{\partial J}{\partial b} = \frac{-2}{n}\sum (y_i - \hat{y}_i)$$
Repeat until the cost stops decreasing (convergence).

### 3.2 Learning rate α (the key hyperparameter)
- **Too small** → converges painfully slowly.
- **Too large** → overshoots, oscillates, or diverges (cost explodes).
- Practical: watch the **cost-vs-iteration curve**; it should decrease smoothly. Tune α on a
  log scale (0.001, 0.01, 0.1…). Feature scaling makes GD converge far faster (round bowl vs
  stretched valley).

For a convex cost (like MSE) GD reaches the **global** minimum. For non-convex costs (neural
nets) it finds a *local* minimum — usually good enough.

### 3.3 Batch vs Stochastic vs Mini-batch GD
The variants differ in **how many samples** are used to compute each gradient step:

| Variant | Samples per update | Pros | Cons |
|---|---|---|---|
| **Batch GD** | all `n` | stable, smooth path to min | slow/expensive per step; needs all data in memory |
| **Stochastic GD (SGD)** | 1 (random) | fast updates, escapes shallow local minima, online-capable | noisy, jittery path, never fully settles |
| **Mini-batch GD** | small batch (e.g. 32) | best of both: fast + reasonably stable, GPU-friendly | extra hyperparameter (batch size) |

**Mini-batch is the default in practice** (all of deep learning uses it). "Epoch" = one full
pass over the training data.

---

## 4. Multiple Linear Regression (many features)

Generalize to `d` features:
$$\hat{y} = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \dots + \beta_d x_d = X\beta$$
in matrix form, where `X` includes a column of 1s for the intercept.

### 4.1 The Normal Equation (closed form)
Minimizing `J(β) = ‖y − Xβ‖²` gives:
$$\boxed{\,\hat{\beta} = (X^\top X)^{-1} X^\top y\,}$$
- Exact, no learning rate, no iterations.
- But `(XᵀX)⁻¹` is **O(d³)** — impractical for many features — and fails if `XᵀX` is singular
  (perfectly correlated features / multicollinearity). That's when GD (or regularization) wins.

### 4.2 Assumptions of linear regression (worth knowing)
1. **Linearity** — relationship between X and y is linear.
2. **Independence** — residuals are independent.
3. **Homoscedasticity** — constant residual variance across X.
4. **Normality of residuals** — residuals ~ normal (for inference/CIs).
5. **No multicollinearity** — features not perfectly correlated (check with VIF).
Violations don't always break prediction but do break statistical inference and stability.

---

## 5. Polynomial Regression (curves with a linear engine)

Add polynomial terms of the features (`x², x³, …`) and fit a linear model on them:
$$\hat{y} = \beta_0 + \beta_1 x + \beta_2 x^2 + \dots + \beta_k x^k$$
Still **linear in the parameters** (that's why it's "linear regression" under the hood), but
fits curves. The **degree `k`** is a bias-variance dial:
- low degree → underfits (too rigid),
- high degree → overfits (wiggles through every point).
`PolynomialFeatures(degree=k)` then `LinearRegression`.

---

## 6. Bias–Variance Trade-off (the heart of it)

Expected test error decomposes:
$$\text{Error} = \underbrace{\text{Bias}^2}_{\text{wrong assumptions}} + \underbrace{\text{Variance}}_{\text{sensitivity to data}} + \underbrace{\sigma^2}_{\text{irreducible noise}}$$
- **High bias / underfitting** — model too simple; high error on *both* train and test.
  (Degree-1 line through curved data.)
- **High variance / overfitting** — model too complex; low train error, high test error;
  memorizes noise. (Degree-15 polynomial.)
- **Sweet spot** — the complexity that minimizes *test* error.

Diagnose with a **learning/validation curve**: train and validation error vs complexity.
Big gap (low train, high val) → variance problem. Both high & close → bias problem.

Levers: more data (fights variance), simpler/complex model, **regularization** (§7).

---

## 7. Regularization (Ridge, Lasso, ElasticNet)

Add a penalty on the size of the coefficients to the cost → discourages complexity → reduces
overfitting/variance (at the price of a little bias). Requires **scaled features**.

### 7.1 Ridge Regression (L2)
$$J(\beta) = \underbrace{\sum (y_i - \hat{y}_i)^2}_{\text{OLS}} + \lambda \sum_{j=1}^{d}\beta_j^2$$
- Penalizes squared coefficients → **shrinks** them toward zero but rarely *exactly* zero.
- Has a closed form: `β̂ = (XᵀX + λI)⁻¹Xᵀy` — the `+λI` also fixes the singular-matrix problem
  (handles multicollinearity beautifully).
- `λ` (alpha) controls strength: `λ=0` → OLS; large `λ` → coefficients → 0 (more bias, less
  variance). Tune via cross-validation.

### 7.2 Lasso Regression (L1)
$$J(\beta) = \sum (y_i - \hat{y}_i)^2 + \lambda \sum_{j=1}^{d}|\beta_j|$$
- Penalizes *absolute* coefficients → drives some coefficients to **exactly zero** →
  **automatic feature selection** (sparse models).
- No closed form (|·| isn't differentiable at 0); solved with coordinate descent /
  sub-gradients.

### 7.3 Why does L1 create sparsity but L2 doesn't? (the classic question)
Geometric view: minimize OLS loss subject to a constraint region on the coefficients.
- **L2** constraint region is a **circle/sphere** (`Σβ² ≤ t`). The elliptical loss contours
  usually touch it at a point with *all* coordinates non-zero (smooth boundary).
- **L1** constraint region is a **diamond** (`Σ|β| ≤ t`) with sharp **corners on the axes**.
  The loss contours tend to hit those corners — and a corner *is* a point where some
  coefficients are exactly 0. Hence sparsity.

Gradient view: L2's gradient of the penalty is `2λβ` → shrinks *proportionally*, so tiny
coefficients shrink only a tiny bit (never reach 0). L1's sub-gradient is `λ·sign(β)` → a
*constant* pull toward 0 regardless of size → small coefficients get pushed all the way to 0.

### 7.4 ElasticNet (L1 + L2)
$$J(\beta) = \sum (y_i - \hat{y}_i)^2 + \lambda_1 \sum |\beta_j| + \lambda_2 \sum \beta_j^2$$
Combines feature selection (L1) with the stability of L2 (handles correlated feature groups,
where pure Lasso arbitrarily picks one). Two knobs: overall strength + the L1/L2 mix ratio.

> **Choosing:** Ridge = keep all features but shrink (good when most features matter). Lasso =
> want a sparse, interpretable subset. ElasticNet = many correlated features / when unsure.

---

## 8. Regression Metrics (how to judge a fit)

Given predictions `ŷᵢ` vs truth `yᵢ` on the **test** set:

- **MAE** — Mean Absolute Error: `(1/n)Σ|yᵢ − ŷᵢ|`. Same units as `y`, robust to outliers,
  intuitive. Doesn't punish large errors extra.
- **MSE** — Mean Squared Error: `(1/n)Σ(yᵢ − ŷᵢ)²`. Punishes big errors hard (squared);
  units are squared (harder to interpret); differentiable (nice for optimization).
- **RMSE** — `√MSE`. Back to `y`'s units *and* still penalizes large errors — the common
  reporting metric. Sensitive to outliers.
- **R² (coefficient of determination)** — fraction of variance explained:
  $$R^2 = 1 - \frac{\sum (y_i - \hat{y}_i)^2}{\sum (y_i - \bar{y})^2} = 1 - \frac{SS_{res}}{SS_{tot}}$$
  `1` = perfect, `0` = no better than predicting the mean, **negative** = worse than the mean.
- **Adjusted R²** — R² penalized for the number of features `d`:
  $$R^2_{adj} = 1 - \frac{(1 - R^2)(n - 1)}{n - d - 1}$$
  Plain R² *never decreases* when you add features (even useless ones); adjusted R² *drops* if
  a new feature doesn't earn its keep. Use it when comparing models with different feature counts.

**MAE vs RMSE choice:** outliers you *don't* want to over-weight → MAE. Large errors are
disproportionately costly → RMSE.

---

## 9. Minimal end-to-end code

```python
from sklearn.linear_model import LinearRegression, Ridge, Lasso
from sklearn.preprocessing import StandardScaler, PolynomialFeatures
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import mean_squared_error, r2_score
import numpy as np

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)

# Ridge with scaling + polynomial features, all leak-safe in a pipeline
model = Pipeline([
    ('poly', PolynomialFeatures(degree=2)),
    ('scale', StandardScaler()),
    ('ridge', Ridge(alpha=1.0)),
])
model.fit(X_tr, y_tr)
pred = model.predict(X_te)
print('RMSE:', np.sqrt(mean_squared_error(y_te, pred)))
print('R2  :', r2_score(y_te, pred))
# tune alpha with cross_val_score across a grid, pick the best
```

---

## 10. Key Takeaways

- Regression predicts a continuous `y`; the workhorse is the straight line fit by **OLS**
  (minimizing squared error).
- **Gradient descent** is the universal minimizer; batch/SGD/mini-batch trade stability for
  speed; **α (learning rate)** is the make-or-break knob; scale features to help it.
- The **normal equation** gives an exact solution but scales badly and breaks under
  multicollinearity.
- **Polynomial degree** and model complexity ride the **bias–variance trade-off** — the
  central dial of over/underfitting.
- **Regularization** tames variance: **Ridge (L2)** shrinks, **Lasso (L1)** zeroes out
  (feature selection), **ElasticNet** blends. Know *why* L1 → sparsity.
- Report the metric that fits the cost of errors: **RMSE/MAE** for magnitude, **R²/adjusted
  R²** for variance explained.

---

## 11. Interview Questions & Exercises

**Conceptual / math:**
1. Derive the closed-form slope for simple linear regression from the MSE cost.
2. Why square the errors instead of taking absolute values in OLS? Give one pro and one con.
3. Write the gradient-descent update rules for `m` and `b`. What happens if α is too large?
4. Batch vs SGD vs mini-batch — which for a 500GB dataset, and why?
5. When does the normal equation fail, and what fixes it?
6. Explain the bias–variance trade-off using a polynomial-degree example.
7. **Why does Lasso zero out coefficients but Ridge only shrinks them?** (Give both the
   geometric and the gradient explanation.)
8. Plain R² vs adjusted R² — why can adding a random feature raise R² but lower adjusted R²?
9. A model has R² = −0.3 on test. What does that mean, literally?

**Applied / exercise:**
- Implement batch gradient descent for simple linear regression from scratch in NumPy; plot
  the cost-vs-iteration curve for α ∈ {0.001, 0.01, 0.1, 1.0} and observe convergence vs
  divergence.
- On a dataset with 50 features (some irrelevant), fit Ridge and Lasso across a grid of α,
  plot the coefficient paths, and confirm Lasso drives some to exactly zero.
- Fit polynomial regression of degrees 1..15; plot train and validation RMSE vs degree and
  identify the bias and variance regimes.

**Gotcha checks:**
- "I regularized but didn't scale." → penalty unfairly hits large-scale features; scale first.
- "R² is high on train." → meaningless without test/CV R²; could be pure overfitting.
- "Adding features always helped R²." → yes, mechanically; check adjusted R² or CV.

---

### Where this leads next
→ **04 · Classification Techniques** — predicting *categories*: logistic regression (and the
sigmoid/log-loss machinery), decision trees, and the metrics that expose when "accuracy" lies.

# 07 · Model Evaluation & Tuning

> Track: Machine Learning · Maps to the "Model Evaluation & Tuning" section.
> How to measure a model **honestly** and search for its best settings without fooling
> yourself. This is the discipline that separates a real result from a lucky one.

---

## 1. The core problem: estimating generalization

You care about performance on **unseen** data, not the data you trained on. Every technique
here exists to get an **unbiased estimate** of that, and to pick settings that maximize it.

### 1.1 Train / Validation / Test — three roles
- **Training set** — fit model parameters.
- **Validation set** — tune hyperparameters and compare models.
- **Test set** — a *locked vault*, touched **once** at the very end for a final unbiased number.

The cardinal sin: tuning against the test set. Do that and your test score becomes optimistic
— you've leaked it into model selection.

### 1.2 The simple hold-out split
`train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)`.
- **`stratify=y`** for classification → preserves class proportions in both splits (essential
  for imbalanced data).
- **`random_state`** → reproducibility.
- Weakness: a single split is **high-variance** — your estimate depends on *which* rows landed
  in test. That's what cross-validation fixes.

---

## 2. Cross-Validation (CV)

Use the data more efficiently and get a **more stable** performance estimate.

### 2.1 k-Fold CV
1. Split data into `k` equal folds (e.g. `k=5` or `10`).
2. For each fold: train on the other `k−1`, evaluate on the held-out fold.
3. Average the `k` scores (and look at their **std** — stability).

Every sample is used for both training and validation (in different rounds). More reliable than
a single split; cost is `k×` the training.

### 2.2 Variants
- **Stratified k-Fold** — preserves class ratios per fold. **Default for classification.**
- **Leave-One-Out (LOOCV)** — `k = n`. Nearly unbiased but extremely expensive and high-variance;
  only for tiny datasets.
- **Repeated k-Fold** — run k-fold multiple times with different splits, average → even more
  stable.
- **Group k-Fold** — when rows are grouped (e.g. multiple records per patient), keep a group
  entirely in one fold to prevent leakage across the split.
- **TimeSeriesSplit** — for temporal data, **never shuffle**: always train on the past, validate
  on the future (expanding/rolling window). Random CV on time series leaks the future.

### 2.3 CV + preprocessing = must use a Pipeline
Preprocessing (scaling, imputation, PCA…) must be **fit inside each fold** on that fold's
training portion only. If you scale the whole dataset before CV, test info leaks into training
and scores are optimistic. Wrapping everything in a `Pipeline` makes `cross_val_score` refit
preprocessing per fold automatically.

---

## 3. Hyperparameter Tuning

Hyperparameters (tree depth, `C`, `k`, learning rate…) are set **before** training and tuned by
validation performance — not learned by the model.

### 3.1 Grid Search
`GridSearchCV` — exhaustively try **every combination** in a specified grid, with CV for each.
- Guarantees you check every listed combo.
- Cost is **combinatorial** — `#values^#params × k` fits. Explodes fast.

### 3.2 Random Search
`RandomizedSearchCV` — sample a fixed number of **random** combinations from distributions.
- Often finds near-optimal settings **far cheaper** than grid search, especially when only a few
  hyperparameters actually matter (you don't waste budget gridding the irrelevant ones).
- Set `n_iter` to control the compute budget.

### 3.3 Smarter search (mention)
- **Bayesian optimization** (Optuna, Hyperopt, `BayesSearchCV`) — model the score surface and
  propose promising points; more sample-efficient for expensive models.
- **Successive halving** (`HalvingGridSearchCV`) — start many configs on little data/few
  resources, keep promoting the best.

### 3.4 Nested CV (when you need an honest final number)
If you tune hyperparameters *and* estimate performance on the same CV, the estimate is slightly
optimistic (you selected the best over many trials). **Nested CV** — an inner CV loop for tuning
inside an outer CV loop for evaluation — removes that bias. Expensive; use when the honesty of
the reported number matters (papers, high-stakes comparisons).

---

## 4. Diagnosing with curves

- **Learning curve** — performance vs *training-set size*. If train and validation scores are
  both low and close → **high bias** (underfit); get a better/complex model or features. If
  there's a big gap (train high, val low) that closes as data grows → **high variance**
  (overfit); more data or regularization helps.
- **Validation curve** — performance vs a single *hyperparameter*. Shows the underfit → sweet
  spot → overfit arc and pinpoints a good value.

---

## 5. Ensemble-specific evaluation (from the Random-Forest angle)

The track's resources spotlight these via Random Forests:

### 5.1 Out-of-Bag (OOB) score
Bagging models (Random Forest) train each tree on a **bootstrap sample** (~63% of rows;
sampling with replacement). The ~37% left out for a given tree are its **out-of-bag** samples.
Predict each row using only the trees that *didn't* see it → a **free, built-in validation
estimate** with no separate hold-out or CV needed. `oob_score=True`.
> Why ~37%? The chance a given row is *not* picked in `n` draws is `(1 − 1/n)ⁿ → 1/e ≈ 0.368`.

### 5.2 Feature importance
- **Impurity-based (MDI)** — how much each feature reduces impurity across all splits, averaged
  over trees (`.feature_importances_`). Fast, but **biased toward high-cardinality / continuous
  features** and misleading with correlated features.
- **Permutation importance** — shuffle one feature's values and measure the drop in validation
  performance. Model-agnostic, more trustworthy, computed on held-out data. Preferred when the
  ranking actually matters.

---

## 6. Minimal code

```python
from sklearn.model_selection import (cross_val_score, StratifiedKFold,
                                     GridSearchCV, RandomizedSearchCV)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from scipy.stats import randint

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

pipe = Pipeline([('scale', StandardScaler()),
                 ('rf', RandomForestClassifier(random_state=42, oob_score=True))])

# baseline CV estimate (preprocessing refits per fold — no leakage)
scores = cross_val_score(pipe, X, y, cv=cv, scoring='f1')
print('CV f1: %.3f ± %.3f' % (scores.mean(), scores.std()))

# random search over the forest's hyperparameters
param_dist = {
    'rf__n_estimators': randint(100, 500),
    'rf__max_depth': randint(3, 20),
    'rf__min_samples_leaf': randint(1, 20),
    'rf__max_features': ['sqrt', 'log2', None],
}
search = RandomizedSearchCV(pipe, param_dist, n_iter=40, cv=cv,
                            scoring='f1', random_state=42, n_jobs=-1)
search.fit(X_train, y_train)
print(search.best_params_, search.best_score_)
final = search.best_estimator_            # evaluate ONCE on the locked test set
```

---

## 7. Choosing the scoring metric (tie back to topic 04)

`scoring=` must reflect the real objective, not habit:
- Imbalanced classification → `f1`, `average_precision` (PR-AUC), `recall`, not `accuracy`.
- Regression → `neg_root_mean_squared_error`, `neg_mean_absolute_error`, `r2`.
- Optimizing the wrong metric during search gives you the "best" model at the wrong thing.

---

## 8. Key Takeaways

- Separate **train / validation / test**; the **test set is touched once**. Tuning on test =
  leakage = optimistic lies.
- A **single split is noisy**; **k-fold CV** (stratified for classification, time-aware for
  series, grouped when rows cluster) gives a stable estimate. Preprocess **inside** the CV via a
  Pipeline.
- Tune with **GridSearchCV** (exhaustive, expensive) or **RandomizedSearchCV** (cheaper, usually
  as good); step up to Bayesian/halving for pricey models; use **nested CV** when the reported
  number must be unbiased.
- Read **learning/validation curves** to tell **bias** (underfit) from **variance** (overfit).
- Random Forests give a **free OOB estimate** (~37% held out per tree); trust **permutation
  importance** over impurity importance when it matters.
- Always search against **the metric that reflects the real cost**.

---

## 9. Interview Questions & Exercises

**Conceptual:**
1. Why keep a separate test set if you already do cross-validation?
2. Explain k-fold CV and why it beats a single train/test split.
3. When must you use stratified CV? Time-series CV? Group CV? Give a scenario for each.
4. Why must preprocessing happen inside CV folds? What leaks otherwise?
5. Grid vs random search — when is random search the smarter default?
6. What problem does nested CV solve, and what's its cost?
7. How do you read a learning curve to distinguish bias from variance?
8. What is the OOB score, and why is ~37% of data out-of-bag per tree? (Derive the 1/e.)
9. Impurity vs permutation feature importance — why can the first mislead?

**Applied / exercise:**
- Compare a single hold-out estimate against 5-fold CV on the same model across several random
  seeds; observe how much the single-split score jumps around versus the CV mean.
- Run GridSearchCV vs RandomizedSearchCV on the same model/budget and compare best score and
  wall-clock time.
- Fit a Random Forest with `oob_score=True` and check the OOB estimate against a held-out test
  score — they should roughly agree.
- Plot a learning curve and a validation curve for `max_depth`; identify the regimes.

**Gotcha checks:**
- "I scaled, then cross-validated." → leakage; scale inside a Pipeline.
- "Test accuracy is lower than my CV score." → possibly you tuned too hard on CV; or a
  distribution shift; nested CV / a fresh test set clarifies.
- "I optimized accuracy but the business needs recall." → wrong `scoring=`.

---

### Where this leads next
→ **08 · Feature Selection & Engineering** — often the highest-leverage work of all: building and
choosing the features that actually carry signal.

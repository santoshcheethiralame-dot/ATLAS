# 09 · Ensemble Learning

> Track: Machine Learning · Maps to the "Ensemble Learning" section.
> Combine many models into one stronger model. This is where classical ML peaks — random
> forests and gradient boosting (XGBoost/LightGBM) win most tabular Kaggle competitions and run
> in production everywhere. The capstone of the ML track.

---

## 1. Why ensembles work

A single model has bias and variance. Combining diverse models cancels out *individual* errors
if the models are **better than random and make *different* mistakes**. Two mechanisms:
- **Reduce variance** by *averaging* many high-variance, low-bias models → **Bagging**.
- **Reduce bias** by *sequentially* correcting a weak model's errors → **Boosting**.

The magic ingredient is **diversity** — identical models add nothing. Diversity comes from
different data samples, different feature subsets, or different algorithms.

The four families: **Voting**, **Bagging**, **Boosting**, **Stacking**.

---

## 2. Voting (the simplest ensemble)

Train several **different** models on the **same** data and combine their outputs.
- **Hard voting** — majority class wins.
- **Soft voting** — average predicted **probabilities**, pick the argmax. Usually better
  (uses confidence), but requires calibrated `predict_proba`.
- **Regression** → average the predictions.

Works best when the base models are **diverse and individually decent** (e.g. logistic
regression + SVM + a tree). `VotingClassifier(voting='soft')`.

---

## 3. Bagging (Bootstrap AGGregatING)

**Goal: reduce variance.** Train many copies of the *same* high-variance model on different
**bootstrap samples** (random sampling **with replacement**, each ~63% unique rows), then
**aggregate** (vote/average).

- Each model overfits its own sample differently; averaging cancels the noise → variance drops,
  bias roughly unchanged.
- Base learners should be **low-bias, high-variance** — deep decision trees are ideal.
- Trees are trained **in parallel** (independent) → fast on multiple cores.
- **OOB score** — the ~37% left out of each bootstrap gives a free validation estimate
  (topic 07).

### 3.1 Random Forest (bagging's star)
Bagging of decision trees **plus one extra trick**: at each split, consider only a **random
subset of features** (`max_features`, e.g. √d for classification). This **decorrelates** the
trees — without it, a few strong features would dominate every tree and they'd all look alike
(defeating the averaging).

- **Bagging vs Random Forest:** plain bagging samples rows; RF samples **rows *and* features per
  split** → more diverse trees → typically better.
- **Why it performs so well:** deep trees = low bias; averaging many decorrelated ones = low
  variance. Best of both, with little tuning.
- Key hyperparameters: `n_estimators` (more trees = more stable, diminishing returns, never
  overfits by adding trees), `max_depth`, `max_features` (the decorrelation knob),
  `min_samples_leaf`, `bootstrap`, `oob_score`.
- Gives **feature importances** and is robust, scale-free, and hard to badly misconfigure.

---

## 4. Boosting

**Goal: reduce bias.** Train weak learners (usually **shallow** trees / "stumps")
**sequentially**, each one focusing on the mistakes of the previous. Then combine as a weighted
sum. Sequential → not parallel across learners; more prone to overfitting than bagging, so it
needs regularization.

### 4.1 AdaBoost (Adaptive Boosting)
Reweight the *data* so each new learner focuses on previously-misclassified points.
1. Start with **equal sample weights** `wᵢ = 1/n`.
2. Train a weak learner; compute its weighted error `ε`.
3. Give the learner a say **`α = ½ ln((1−ε)/ε)`** — lower error → higher `α`.
4. **Increase weights of misclassified** samples, decrease correctly-classified ones; normalize.
5. Repeat; final prediction = **weighted vote** of all learners (by their `α`).

Sensitive to noise/outliers (it keeps chasing the hard, possibly-mislabeled points). Key
hyperparameters: `n_estimators`, `learning_rate` (shrinks each learner's contribution).

### 4.2 Gradient Boosting (the workhorse)
Generalizes boosting to **fit each new tree to the residual errors of the ensemble so far** —
literally gradient descent in *function space* on a loss.
1. Start with a constant prediction `F₀` (e.g. the mean for regression).
2. Compute the **pseudo-residuals** = negative gradient of the loss w.r.t. current predictions.
   For squared-error regression, that's just the residuals `y − F(x)`.
3. Fit a new tree `hₘ` to those residuals.
4. Update: `Fₘ(x) = Fₘ₋₁(x) + ν·hₘ(x)`, where **`ν` = learning rate** (shrinkage, e.g. 0.1).
5. Repeat for `M` trees.

Each tree nudges predictions toward the truth along the loss gradient. Works for regression and
classification (via log-loss gradients).
- **Key trade-off:** small `learning_rate` + many `n_estimators` = better generalization but
  slower. They're coupled — lower `ν` needs more trees.
- Other knobs: `max_depth` (weak learners: 3–8), `subsample` (<1 → *stochastic* gradient
  boosting, adds bagging-like variance reduction), regularization.
- More accurate than RF when well-tuned, but **more tuning-sensitive** and can overfit.

### 4.3 XGBoost (Extreme Gradient Boosting)
An optimized, regularized gradient boosting that dominates tabular ML. What it adds:
- **Regularized objective** — penalizes tree complexity (number of leaves + leaf weights):
  `Obj = Σ loss + Σ Ω(tree)` → fights overfitting directly.
- **Second-order optimization** — uses both gradient *and* Hessian (2nd derivative) of the loss
  for better, faster splits (a 2nd-order Taylor approximation of the objective).
- **Engineering** — parallelized split-finding, cache-aware, sparsity-aware (handles missing
  values natively), out-of-core for big data.
- **Built-in extras** — shrinkage, column subsampling, early stopping.
- Cousins: **LightGBM** (leaf-wise growth, histogram bins → very fast on large data),
  **CatBoost** (excellent native categorical handling).

Core hyperparameters to tune: `n_estimators`, `learning_rate`, `max_depth`, `subsample`,
`colsample_bytree`, `reg_lambda`/`reg_alpha`, plus `early_stopping_rounds`.

---

## 5. Stacking (Stacked Generalization)

Train diverse **base models** (level-0), then train a **meta-model** (level-1) that learns how
to best **combine their predictions**.
- Base models' out-of-fold predictions become the meta-model's input features (out-of-fold to
  avoid leakage — a base model must never predict on rows it trained on).
- The meta-learner (often a simple logistic/linear model) learns *which base model to trust when*.
- Most powerful, most complex; common on the last mile of competitions.

**Blending** — a simpler variant using a single hold-out set instead of out-of-fold predictions;
easier but wastes some data.

---

## 6. Bagging vs Boosting (the summary that gets asked)

| | **Bagging (e.g. Random Forest)** | **Boosting (e.g. XGBoost)** |
|---|---|---|
| Goal | reduce **variance** | reduce **bias** |
| Training | **parallel**, independent | **sequential**, dependent |
| Base learners | strong, deep (low-bias, high-var) | weak, shallow (high-bias) |
| Data focus | random bootstrap samples | reweight/refit toward errors |
| Overfitting | resistant (more trees ≠ overfit) | can overfit; needs `learning_rate`, early stopping |
| Combine | equal vote/average | weighted / additive sum |
| Speed | fast, parallel | slower, sequential |
| Typical winner | robust default, little tuning | higher ceiling, more tuning |

---

## 7. Minimal code

```python
from sklearn.ensemble import (RandomForestClassifier, AdaBoostClassifier,
                              GradientBoostingClassifier, VotingClassifier, StackingClassifier)
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
# from xgboost import XGBClassifier

rf  = RandomForestClassifier(n_estimators=400, max_features='sqrt',
                             oob_score=True, n_jobs=-1, random_state=42)

gb  = GradientBoostingClassifier(n_estimators=300, learning_rate=0.05,
                                 max_depth=3, subsample=0.8, random_state=42)

# xgb = XGBClassifier(n_estimators=500, learning_rate=0.05, max_depth=4,
#                     subsample=0.8, colsample_bytree=0.8,
#                     reg_lambda=1.0, early_stopping_rounds=50, eval_metric='logloss')

vote = VotingClassifier([('lr', LogisticRegression(max_iter=1000)),
                         ('svc', SVC(probability=True)),
                         ('rf', rf)], voting='soft')

stack = StackingClassifier(
    estimators=[('rf', rf), ('gb', gb)],
    final_estimator=LogisticRegression(), cv=5)
```

---

## 8. Key Takeaways

- Ensembles beat single models by combining **diverse** learners that make different errors.
- **Bagging** (random bootstrap samples, parallel, aggregate) **reduces variance**; **Random
  Forest** adds **per-split feature randomness** to decorrelate trees — a robust, low-tuning
  default with free **OOB** validation.
- **Boosting** (sequential, each learner fixes the last's mistakes) **reduces bias**: **AdaBoost**
  reweights samples; **Gradient Boosting** fits new trees to the **negative-gradient residuals**;
  **XGBoost/LightGBM/CatBoost** add regularization, 2nd-order optimization, and speed → the
  tabular state of the art.
- The **`learning_rate` ↔ `n_estimators`** coupling is the central boosting knob; boosting needs
  regularization + early stopping (it *can* overfit; bagging basically can't via more trees).
- **Stacking** trains a meta-model on base models' out-of-fold predictions — the most powerful,
  most complex option.
- Know the **bagging vs boosting** table cold — it's the most-asked ensemble interview question.

---

## 9. Interview Questions & Exercises

**Conceptual / math:**
1. Why do ensembles work? What single property must base learners have besides being decent?
2. Bagging vs boosting across every row of the summary table — reproduce it from memory.
3. What extra randomness does a Random Forest add over plain bagging, and *why* is decorrelating
   the trees necessary?
4. Why does adding more trees never overfit a Random Forest, but adding more rounds *can* overfit
   boosting?
5. Walk through AdaBoost's reweighting loop; write the learner-weight formula `α = ½ln((1−ε)/ε)`
   and explain its behaviour as ε → 0 and ε → 0.5.
6. In gradient boosting, what exactly does each new tree fit? Why is it called "gradient" boosting?
7. Explain the `learning_rate`–`n_estimators` trade-off in boosting.
8. What does XGBoost add over vanilla gradient boosting (name 3 things)?
9. How does stacking avoid leakage when generating the meta-features?
10. When would you reach for Random Forest vs XGBoost on a new tabular problem?

**Applied / exercise:**
- On a tabular dataset, compare a single decision tree, Random Forest, Gradient Boosting, and
  XGBoost by CV score and training time. Explain the ranking.
- For gradient boosting, grid over `learning_rate` × `n_estimators` and visualize the trade-off;
  add `early_stopping_rounds` and see how it picks the tree count.
- Plot Random Forest OOB error vs `n_estimators` and watch it plateau (never rise).
- Build a `StackingClassifier` over RF + GB + logistic regression and check whether it beats the
  best single base model.

**Gotcha checks:**
- "My boosting model overfits." → lower `learning_rate` / `max_depth`, add `subsample`, use early
  stopping.
- "Random Forest with 5,000 trees is slow and no better." → diminishing returns; it won't overfit
  but you're wasting compute.
- "Stacking scored perfectly on train." → leakage; base predictions must be out-of-fold.

---

## Machine Learning track — complete ✅

You've covered the full arc: **framing & fundamentals → data preprocessing → regression →
classification → clustering/SVM/kNN → dimensionality reduction → evaluation & tuning →
feature engineering & selection → ensembles.** Recurring threads that tie it together:

- **Bias–variance** is the spine of everything (regularization, tree depth, ensembles all manage it).
- **Data leakage** is the #1 way to fool yourself — split first, fit transforms on train only,
  select features and tune inside CV.
- **The metric must reflect the real cost** of errors, from RMSE to recall to PR-AUC.
- **scikit-learn's `Pipeline` + CV** is how you keep all of this honest and reproducible.

→ Next track: **Deep Learning** — when the features are too complex to hand-engineer and the
network learns the representation itself.

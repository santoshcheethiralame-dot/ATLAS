# 07 · Model Evaluation & Tuning

> **Read top to bottom.** This topic is the discipline that separates a *real* result from a *lucky*
> one. It's all about answering one question honestly: **"how well will my model do on data it has
> never seen?"** — and then finding its best settings without accidentally cheating. Explained plainly
> with analogies.

---

## 1. The One Thing That Matters: Generalization

A model that does great on the data it *trained* on is like a student who memorized the answers to the
practice test. Impressive-looking, but meaningless. What you actually care about is performance on
**new, unseen data** — that's called **generalization**, and every technique in this topic exists to
measure it honestly.

### 1.1 The three data piles (practice / mock / final exam)
Split your data into three roles — a perfect analogy is studying for an exam:

- **Training set** = your **practice questions.** The model learns from these.
- **Validation set** = your **mock exam.** You use it to tune settings and compare models — to figure
  out what works — *without* touching the real exam.
- **Test set** = the **real, final exam.** Locked in a vault. You look at it **exactly once**, at the
  very end, to get an honest final grade.

**The cardinal sin:** peeking at the test set to make decisions. If you tune your model against the
test set, you've essentially seen the exam answers beforehand — your "final grade" becomes a lie, and
the model will disappoint in the real world.

### 1.2 The simple approach: a hold-out split
Just split off some data for testing: `train_test_split(X, y, test_size=0.2, stratify=y,
random_state=42)`.
- **`stratify=y`** — makes sure both piles have the same mix of classes (essential for imbalanced
  data, so you don't accidentally put all the rare cases in one pile).
- **`random_state`** — makes the split reproducible.
- **The weakness:** with one split, you got *lucky or unlucky* depending on which rows randomly landed
  in test. Your score wobbles based on the split. The fix for that is next.

---

## 2. Cross-Validation (a fairer, more stable test)

Instead of trusting one random split, **cross-validation** rotates through several.

### 2.1 k-Fold Cross-Validation (the standard)
1. Chop your data into `k` equal pieces (called "folds") — say `k = 5`.
2. Do 5 rounds. Each round: train on 4 folds, test on the 1 held-out fold — using a *different* fold
   as the test each time.
3. Average the 5 scores.

Now every data point gets to be in the test set once, and you get **5 scores instead of 1** — so you
see both the average performance *and* how much it varies (stability). Much more trustworthy than a
single split. The cost: you train the model 5 times instead of once.

### 2.2 The variants (use the right one for your situation)
- **Stratified k-Fold** — keeps each fold's class balance matching the whole. **The default for
  classification.**
- **Leave-One-Out (LOOCV)** — the extreme where `k` = number of rows (test on one point at a time).
  Very thorough but very slow; only for tiny datasets.
- **Repeated k-Fold** — do k-fold several times with different random splits; even more stable.
- **Group k-Fold** — when rows come in groups (e.g. several records per patient), keep a whole group
  in one fold so the same patient isn't in both training and test (that would be cheating).
- **TimeSeriesSplit** — for time-based data, **never shuffle!** Always train on the past and test on
  the future. (Random splitting would let the model "see the future," a form of leakage.)

### 2.3 Cross-validation + preprocessing = you MUST use a Pipeline
This is a leakage trap. Your preprocessing (scaling, imputing, PCA) must be re-fit **inside each fold**
using only that fold's training data. If you scale the whole dataset *before* cross-validating, test
information leaks into training and your scores come out falsely high. Wrapping everything in a
`Pipeline` (topic 02) makes cross-validation do this correctly and automatically.

---

## 3. Hyperparameter Tuning (finding the best settings)

Recall from topic 01: **hyperparameters** are the knobs *you* set before training (tree depth, `C`,
number of neighbours `k`, learning rate...). Tuning = systematically trying values to find the best
combination, judged by cross-validation.

### 3.1 Grid Search — try every combination
`GridSearchCV` tries **every combination** of the values you list, with cross-validation for each.
- ✅ Thorough — checks everything you specified.
- ❌ Explodes fast: 4 settings with 5 values each = 5⁴ = 625 combinations × 5 folds = 3,125 model fits.
  Gets expensive quickly.

### 3.2 Random Search — try random combinations
`RandomizedSearchCV` tries a fixed number of **random** combinations instead of all of them.
- Surprisingly, this usually finds a nearly-as-good answer **much faster**, because typically only a
  couple of hyperparameters really matter, and random search doesn't waste time exhaustively gridding
  the ones that don't. **Often the smarter default.** You set `n_iter` to control the budget.

### 3.3 Smarter searches (good to know they exist)
- **Bayesian optimization** (Optuna, Hyperopt) — learns from past attempts to intelligently propose
  promising settings next. More efficient for expensive models.
- **Successive halving** — starts many settings cheaply and progressively drops the losers.

### 3.4 Nested cross-validation (for a truly honest final number)
Subtle point: if you use the same cross-validation to *both* pick the best settings *and* report your
score, the reported score is a little too optimistic (you cherry-picked the best of many tries).
**Nested CV** uses an inner loop to tune and an outer loop to score, removing that bias. It's expensive
— use it when the honesty of the reported number really matters (research, high-stakes comparisons).

---

## 4. Diagnosing Problems with Curves

Two plots tell you *why* a model is struggling (bias vs variance, from topic 03):

- **Learning curve** — plots performance as you feed it more training data.
  - Training and validation scores both poor and close together → **high bias (underfitting).** More
    data won't help; you need a better model or features.
  - A big gap (training great, validation poor) that shrinks as data grows → **high variance
    (overfitting).** More data or regularization will help.
- **Validation curve** — plots performance as you vary *one* hyperparameter. It shows the classic arc:
  underfitting → sweet spot → overfitting, so you can read off a good value.

---

## 5. Two Handy Tools from Random Forests

The track's resources highlight these through Random Forests (topic 09), but they're worth knowing here:

### 5.1 Out-of-Bag (OOB) score — free validation
Random Forests train each tree on a random sample of the data (drawn "with replacement"). It turns out
each tree ends up *not* seeing about **37%** of the data. So you can test each row using only the trees
that didn't see it — giving you a **free validation score** with no separate test set needed! Just set
`oob_score=True`.
> *(Why 37%? If you draw `n` items with replacement from `n`, the chance a specific item is never
> picked settles at about 1/e ≈ 0.37. A fun bit of math, but you can just remember "~37% is left out.")*

### 5.2 Feature importance — which features matter?
- **Built-in (impurity-based)** importance (`.feature_importances_`) — fast, but **biased** toward
  features with many unique values, and misleading when features are correlated.
- **Permutation importance** — shuffle one feature's values and see how much performance drops (a big
  drop = important feature). Slower but **much more trustworthy.** Prefer it when the ranking matters.

---

## 6. Code

```python
from sklearn.model_selection import StratifiedKFold, cross_val_score, RandomizedSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from scipy.stats import randint

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

# Preprocessing + model in ONE pipeline → cross-validation stays leak-free
pipe = Pipeline([('scale', StandardScaler()),
                 ('rf', RandomForestClassifier(random_state=42))])

# 1) A stable performance estimate via 5-fold CV
scores = cross_val_score(pipe, X, y, cv=cv, scoring='f1')
print('CV f1: %.3f ± %.3f' % (scores.mean(), scores.std()))   # average AND stability

# 2) Tune hyperparameters with random search
param_dist = {
    'rf__n_estimators': randint(100, 500),
    'rf__max_depth': randint(3, 20),
    'rf__min_samples_leaf': randint(1, 20),
}
search = RandomizedSearchCV(pipe, param_dist, n_iter=40, cv=cv,
                            scoring='f1', random_state=42, n_jobs=-1)
search.fit(X_train, y_train)
print(search.best_params_)
final = search.best_estimator_       # evaluate this ONCE on the locked-away test set
```

---

## 7. Pick the Right Scoring Metric

Your `scoring=` must reflect the *real* goal (tying back to topic 04):
- Imbalanced classification → `f1`, `average_precision` (PR-AUC), or `recall` — **never bare
  accuracy.**
- Regression → `neg_root_mean_squared_error`, `neg_mean_absolute_error`, or `r2`.
- Tuning to the wrong metric gives you the "best" model at the *wrong* thing.

---

## 8. Key Takeaways

- Keep three data piles — **train (practice) / validation (mock exam) / test (final exam)** — and
  **only look at the test set once.** Tuning on the test set = cheating = lies.
- A single split is **noisy**; **k-fold cross-validation** (stratified for classification, time-aware
  for time series, grouped when rows cluster) gives a stable, trustworthy estimate. **Always preprocess
  inside the CV via a Pipeline** to avoid leakage.
- Tune with **GridSearchCV** (exhaustive, expensive) or **RandomizedSearchCV** (cheaper, usually just
  as good). Use **nested CV** when the reported number must be perfectly honest.
- Read **learning/validation curves** to tell **underfitting** (high bias) from **overfitting** (high
  variance).
- Random Forests give a **free OOB score** (~37% held out per tree); trust **permutation importance**
  over the built-in importance when it matters.
- **Always score against the metric that reflects the real cost.**

---

## 9. Check Your Understanding

1. Explain the train/validation/test split using the exam analogy. Why look at the test set only once?
2. What does k-fold cross-validation do, and why is it more trustworthy than a single split?
3. When must you use stratified CV? Time-series CV? Group CV? Give a scenario for each.
4. Why must preprocessing be done *inside* cross-validation folds? What leaks otherwise?
5. Grid search vs random search — when is random search the smarter choice?
6. What problem does nested cross-validation solve?
7. How do you use a learning curve to tell underfitting from overfitting?
8. What is the OOB score, and roughly what fraction of data is "out of bag" per tree?
9. Why is permutation importance often more trustworthy than the built-in feature importance?

**Try it hands-on:**
- Compare a single hold-out score vs a 5-fold CV score across several random seeds — watch the single
  split jump around while the CV average stays stable.
- Run GridSearchCV and RandomizedSearchCV on the same model with the same time budget; compare best
  score and wall-clock time.
- Fit a Random Forest with `oob_score=True` and check the OOB estimate roughly matches a held-out test
  score.

---

### What's next
→ **08 · Feature Selection & Engineering** — often the single highest-impact work in ML: crafting and
choosing the features that actually carry the signal.

# 09 · Ensemble Learning

> **The grand finale.** Read top to bottom. The big idea: instead of relying on one model, **combine
> many models into a "team" that's smarter than any individual.** This is where classical ML peaks —
> Random Forests and gradient boosting (XGBoost) win most tabular Kaggle competitions and run
> everywhere in industry. Explained plainly with analogies.

---

## 1. Why Teams Beat Individuals ("wisdom of the crowd")

Ever seen those "guess the number of jellybeans in the jar" contests? Any single guess is usually way
off, but the **average of hundreds of guesses** is often eerily accurate. Individual errors (some too
high, some too low) cancel out, leaving the truth.

Machine learning ensembles work the same way. Combine several models, and their individual mistakes
cancel out — *as long as* the models are (a) decent (better than random) and (b) **make *different*
mistakes.** That second point is the secret ingredient: **diversity.** A team of identical models is
useless (they all err the same way); a team of *diverse* models is powerful.

There are two main strategies, tackling the two enemies from topic 03:
- **Bagging** — reduces **variance** (overfitting) by *averaging* many models.
- **Boosting** — reduces **bias** (underfitting) by having models *fix each other's mistakes* in
  sequence.

Plus two more you should know: **Voting** and **Stacking**. Four total.

---

## 2. Voting (the simplest team)

Train several **different** models (say, logistic regression + SVM + a decision tree) on the same data,
then combine their answers:
- **Hard voting** — go with the majority vote.
- **Soft voting** — average their predicted *probabilities* and pick the highest. Usually better,
  because it uses each model's confidence, not just its final vote.
- (For regression → just average their number predictions.)

Works best when the models are **genuinely different** and each is at least decent. Tool:
`VotingClassifier(voting='soft')`.

---

## 3. Bagging & Random Forests (reduce variance by averaging)

### 3.1 Bagging
**Bagging** = **B**ootstrap **Agg**regat**ing**. In plain English:
1. Create many random samples of your training data (each sample drawn "with replacement," so it's a
   slightly different ~63% of the data — this is called a "bootstrap sample").
2. Train a separate model on each sample.
3. **Combine** their predictions (vote for classification, average for regression).

Since each model saw slightly different data, they overfit in *different* ways — and averaging cancels
out that overfitting. So bagging **reduces variance.** It works best with models that are individually
high-variance (they overfit) — **deep decision trees** are perfect. Bonus: the models are independent,
so they train **in parallel** (fast).

### 3.2 Random Forest (bagging's superstar)
A **Random Forest** is bagging of decision trees **plus one extra trick:** at each split in each tree,
only a **random subset of features** is considered.

Why the extra trick? Without it, if one feature is very strong, *every* tree would split on it first
and all the trees would look nearly identical — killing the diversity that makes averaging work.
Forcing each split to consider only some features **decorrelates the trees** (makes them different from
each other), which makes the averaged result much better.

Why Random Forests are so beloved:
- **Deep trees have low bias; averaging many decorrelated ones gives low variance** → best of both.
- **Very little tuning needed** — works great almost out of the box.
- **Won't overfit from adding more trees** (more trees just stabilizes it — you can't hurt it that way,
  though there are diminishing returns).
- Gives you **feature importances** and a **free OOB validation score** (topic 07).

Key settings: `n_estimators` (number of trees), `max_depth`, `max_features` (the decorrelation knob),
`min_samples_leaf`.

---

## 4. Boosting (reduce bias by fixing mistakes in sequence)

Bagging trains models *independently and in parallel*. **Boosting** trains them **one after another,
each new model focusing on the mistakes the previous ones made.** It turns a bunch of weak models
(usually shallow trees / "stumps") into one strong model.

Analogy: a student reviewing for an exam who, after each practice test, **spends extra time on exactly
the questions they got wrong.** Each round targets the current weaknesses. Because it keeps fixing
errors, boosting mainly **reduces bias** — but since it's sequential and eager to fix everything, it
**can overfit**, so it needs careful regularization.

### 4.1 AdaBoost (Adaptive Boosting)
The original. It works by **re-weighting the data:**
1. Start with all data points weighted equally.
2. Train a weak model. See which points it got wrong.
3. **Increase the weight of the wrongly-classified points** (so the next model pays them more
   attention) and decrease the weight of the correct ones.
4. Repeat, building model after model.
5. Final answer = a **weighted vote** of all the models (better models get more say).

Downside: because it obsesses over the hardest points, it's **sensitive to noisy data and outliers**
(it may waste effort chasing mislabeled points). Settings: `n_estimators`, `learning_rate`.

### 4.2 Gradient Boosting (the workhorse)
A more general, more powerful boosting. Instead of re-weighting points, **each new tree is trained to
predict the *errors* (the leftover mistakes) of the combined models so far.**

Step by step, in plain terms:
1. Start with a simple guess (e.g. predict the average for everyone).
2. Look at how far off you are for each point (the "residuals" = the errors).
3. Train a new small tree to **predict those errors.**
4. Add that tree's corrections to your predictions (scaled down by a **`learning_rate`**, so you nudge
   gently rather than overcorrecting).
5. Repeat many times — each tree chips away at the remaining error.

(The name "gradient" comes from the fact that this error-fixing is mathematically a form of gradient
descent — it's descending the loss by adding trees.)

- **The key trade-off:** a **small `learning_rate` + many trees** generalizes better but trains slower.
  These two settings are linked — lower learning rate needs more trees.
- Other settings: `max_depth` (keep trees shallow, e.g. 3–8), `subsample` (train each tree on a random
  fraction of data — adds bagging-like robustness).
- More accurate than Random Forests when well-tuned, but **needs more careful tuning** and **can
  overfit** (use early stopping — see below).

### 4.3 XGBoost (and its cousins) — the tabular champion
**XGBoost** is a turbocharged, industrial-strength gradient boosting. It's what wins most tabular Kaggle
competitions. What it adds on top of plain gradient boosting:
- **Built-in regularization** — directly penalizes overly complex trees, fighting overfitting.
- **Smarter math** — uses more information about the error curve (both its slope *and* its curvature) to
  make better splits, faster.
- **Speed & scale** — parallelized, memory-efficient, handles missing values automatically, works on
  huge data.
- **Early stopping** — automatically stops adding trees once validation performance stops improving (so
  it doesn't overfit or waste time).

Cousins worth knowing: **LightGBM** (even faster on big data) and **CatBoost** (great with categorical
features out of the box). Key settings to tune: `n_estimators`, `learning_rate`, `max_depth`,
`subsample`, `colsample_bytree`, regularization terms, and `early_stopping_rounds`.

---

## 5. Stacking (a manager model on top)

The most sophisticated approach. Train several diverse "base" models, then train a **final model
(a "meta-model") that learns how to best combine their predictions.**

Analogy: a **manager** who knows each team member's strengths and weighs their opinions accordingly —
"trust the SVM on this kind of case, trust the forest on that kind." The base models' predictions become
the inputs to the meta-model, which learns who to trust when.

Important detail: to avoid cheating, the base models' predictions used to train the meta-model must be
made on data those base models *didn't* train on ("out-of-fold" predictions). Powerful, but complex —
usually a last-mile competition trick. (A simpler version using one hold-out set is called **blending.**)

---

## 6. Bagging vs Boosting — the summary everyone gets asked

| | **Bagging (e.g. Random Forest)** | **Boosting (e.g. XGBoost)** |
|---|---|---|
| Main goal | reduce **variance** (overfitting) | reduce **bias** (underfitting) |
| How models train | **in parallel**, independently | **in sequence**, each fixes the last's errors |
| Base models | strong, deep trees (overfit-prone) | weak, shallow trees (stumps) |
| How it combines | equal vote / average | weighted / additive |
| Overfitting | resistant — more trees won't hurt | can overfit — needs `learning_rate` + early stopping |
| Speed | fast (parallel) | slower (sequential) |
| Feel | robust, low-effort default | higher ceiling, more tuning |

---

## 7. Code

```python
from sklearn.ensemble import (RandomForestClassifier, GradientBoostingClassifier,
                              VotingClassifier, StackingClassifier)
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
# from xgboost import XGBClassifier   # the usual competition winner

rf = RandomForestClassifier(n_estimators=400, max_features='sqrt',
                            oob_score=True, n_jobs=-1, random_state=42)     # bagging

gb = GradientBoostingClassifier(n_estimators=300, learning_rate=0.05,
                                max_depth=3, subsample=0.8, random_state=42)  # boosting

vote = VotingClassifier([('lr', LogisticRegression(max_iter=1000)),
                         ('svc', SVC(probability=True)),
                         ('rf', rf)], voting='soft')                        # voting

stack = StackingClassifier(estimators=[('rf', rf), ('gb', gb)],
                           final_estimator=LogisticRegression(), cv=5)       # stacking
```

---

## 8. Key Takeaways

- Ensembles beat single models via the **"wisdom of the crowd"** — combine **diverse** models whose
  errors cancel out.
- **Bagging** (train on random samples, in parallel, then average) **reduces variance**. **Random
  Forest** adds **random feature subsets per split** to keep trees diverse — a robust, low-tuning
  default with free **OOB** validation.
- **Boosting** (sequential, each model fixes the last's mistakes) **reduces bias**: **AdaBoost**
  re-weights hard points; **Gradient Boosting** trains each tree on the leftover errors;
  **XGBoost/LightGBM/CatBoost** add regularization, speed, and early stopping — the state of the art for
  tabular data.
- Boosting's central knob is **`learning_rate` ↔ number of trees** (small rate + more trees =
  better but slower); boosting **can** overfit (use early stopping), bagging basically can't.
- **Stacking** trains a "manager" meta-model to combine diverse base models — most powerful, most
  complex.
- **Know the bagging-vs-boosting table cold** — it's the most-asked ensemble interview question.

---

## 9. Check Your Understanding

1. Explain why ensembles work using the "jellybean guessing" analogy. What's the one property base
   models must have besides being decent?
2. Reproduce the bagging-vs-boosting table from memory.
3. What extra trick does a Random Forest add on top of plain bagging, and *why* is it necessary?
4. Why can't you overfit a Random Forest by adding more trees, but you *can* overfit boosting by adding
   more rounds?
5. Explain AdaBoost's re-weighting loop in plain words. Why is it sensitive to outliers?
6. In gradient boosting, what does each new tree actually try to predict? Why the name "gradient"?
7. Explain the `learning_rate` ↔ number-of-trees trade-off in boosting.
8. Name three things XGBoost adds over plain gradient boosting.
9. In stacking, why must the base models' predictions be "out-of-fold" when training the meta-model?
10. Faced with a fresh tabular dataset, when would you reach for Random Forest vs XGBoost?

**Try it hands-on:**
- On a tabular dataset, compare a single decision tree, a Random Forest, Gradient Boosting, and XGBoost
  by CV score and training time. Explain the ranking you see.
- For gradient boosting, try `learning_rate` of 0.3 vs 0.03 (with more trees for the smaller rate) and
  compare validation scores. Add `early_stopping_rounds` and see how it auto-picks the tree count.
- Build a `StackingClassifier` over a Random Forest + Gradient Boosting + logistic regression, and check
  whether it beats the best single base model.

---

## 🎓 Machine Learning Track — Complete!

You've gone from "what even is ML?" to ensembles that win competitions. The full journey:

**framing & fundamentals → cleaning data → regression → classification → clustering/SVM/kNN →
dimensionality reduction → honest evaluation & tuning → feature engineering & selection → ensembles.**

Four threads tie the whole track together — internalize these and you understand ML:
1. **Bias vs Variance** (overfitting vs underfitting) is the spine of everything — regularization, tree
   depth, and ensembles are all ways to manage it.
2. **Data leakage** is the #1 way to fool yourself — always split first, fit transforms on training data
   only, and select features / tune inside cross-validation.
3. **The metric must match the real cost** of errors — accuracy lies; sometimes recall, precision, RMSE,
   or PR-AUC is what actually matters.
4. **scikit-learn's Pipeline + cross-validation** is how you keep all of this honest and reproducible.

→ **Next track: Deep Learning** — for when patterns are too complex to hand-engineer, and you let a
neural network learn the features itself.

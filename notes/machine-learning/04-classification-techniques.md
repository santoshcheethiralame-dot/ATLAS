# 04 · Classification Techniques

> **Read top to bottom.** Last topic predicted *numbers*; this one predicts *categories* ("spam
> or not?", "which digit?"). You'll learn logistic regression (and the sigmoid + log-loss machinery
> behind it), decision trees, and — really importantly — the metrics that reveal when "accuracy" is
> secretly fooling you. Everything explained plainly.

---

## 1. Classification vs Regression

- **Regression** (last topic) predicts a **number** (house price).
- **Classification** (this topic) predicts a **category / label** (spam or not-spam).

Flavours of classification:
- **Binary** — exactly 2 choices (spam / not-spam; fraud / legit; sick / healthy).
- **Multi-class** — more than 2, but each example is exactly one (a photo is a cat OR dog OR horse;
  a digit is 0–9).
- **Multi-label** — an example can have *several* labels at once (a photo tagged "beach" AND
  "sunset" AND "friends"). A different, harder setup.

Key idea: classifiers usually don't just say "spam." They output a **probability** (like "87%
chance of spam"), and then we apply a **threshold** (like "if over 50%, call it spam").

---

## 2. Logistic Regression (the foundational classifier)

**Confusing name alert:** despite "regression" in the name, logistic regression is a
**classification** algorithm. It's basically linear regression with a clever twist that turns its
output into a probability.

### 2.1 The warm-up idea: a dividing line
Picture spam vs not-spam emails plotted as dots. A classifier tries to **draw a boundary line**
separating the two groups. New email lands on the "spam" side → predict spam. That's the core idea.
Logistic regression finds a good boundary *and*, crucially, gives a probability of how confident it
is (not just a hard yes/no).

### 2.2 The sigmoid function (turning any number into a probability)
Linear regression outputs any number (−∞ to +∞), but a probability must be between 0 and 1. So we
squash the linear output through the **sigmoid function**:
$$\sigma(z) = \frac{1}{1 + e^{-z}} \qquad \text{where } z = w_1x_1 + w_2x_2 + \dots + b$$
Don't be scared of it. All it does: **take any number `z` and squash it into a value between 0 and
1**, which we read as a probability. Its shape is an "S":
- big positive `z` → output near **1** (confident "yes"),
- big negative `z` → output near **0** (confident "no"),
- `z = 0` → output exactly **0.5** (totally unsure).

**The decision rule:** if the probability ≥ 0.5, predict class 1; otherwise class 0. (That 0.5
threshold is adjustable — see §5.)

### 2.3 How it learns: the log-loss cost function
We need a "how wrong am I?" score to minimize (like MSE was for regression). For classification, we
use **Log Loss** (also called **Binary Cross-Entropy**):
$$J = -\frac{1}{n}\sum_{i=1}^{n}\Big[\,y_i \log(p_i) + (1 - y_i)\log(1 - p_i)\,\Big]$$
That looks scary, so here's what it's actually doing in plain English — it's just two cases glued
together:
- **If the true answer is 1** (`yᵢ = 1`): the cost is `−log(pᵢ)`. If the model confidently and
  correctly says `p ≈ 1`, the cost is ~0 (good!). If it confidently says the *wrong* thing (`p ≈ 0`),
  the cost shoots up toward infinity (**confident + wrong = heavily punished**).
- **If the true answer is 0** (`yᵢ = 0`): the mirror image — cost is `−log(1 − pᵢ)`.

So log-loss rewards being confident *and right*, and brutally punishes being confident *and wrong*.

> **Why not just use MSE like in regression?** Because with the sigmoid, MSE creates a bumpy cost
> landscape full of little dips ("local minima") where gradient descent gets stuck. Log-loss creates
> a nice smooth bowl (mathematicians call it "convex") with a single bottom — so gradient descent
> reliably finds the best answer. *(Where does log-loss come from? It falls out of a principle called
> "maximum likelihood" — essentially "pick the model that makes the data we actually saw most
> probable." You don't need the derivation now; just know it's principled, not arbitrary.)*

### 2.4 How it trains
Same gradient descent from topic 03 — walk downhill on the log-loss. Beautifully, the update rule
turns out to be the *same clean form* as linear regression: adjust each weight by `(prediction −
actual) × feature`. Same engine, different cost function.

### 2.5 Curved boundaries and settings
- **Polynomial features:** just like polynomial regression, adding `x²` etc. lets logistic
  regression draw *curved* boundaries instead of just straight lines.
- **Important settings (hyperparameters) in scikit-learn:**
  - **`C`** — controls regularization strength, but *inverted*: **small `C` = strong regularization**
    (simpler, smoother boundary), large `C` = fits the training data harder. (Remember to scale your
    features when using it.)
  - **`penalty`** — `l2` (default), `l1` (also does feature selection), or `elasticnet`.
  - **`class_weight='balanced'`** — helps when one class is much rarer than the other (see §6).

### 2.6 Multi-class: Softmax
For more than 2 classes, the sigmoid generalizes to the **softmax function**. Plain English: it takes
the model's scores for each class and turns them into a set of probabilities that add up to 100%
(e.g. "70% cat, 20% dog, 10% horse"). You then predict the highest one. (An alternative approach,
"One-vs-Rest", trains one yes/no classifier per class.)

---

## 3. Decision Trees (a flowchart of yes/no questions)

A decision tree is exactly what it sounds like: a **flowchart** of questions that leads to an answer.
"Is age > 30? → Yes → Is income > 50k? → No → predict: won't buy." Super intuitive, and you can
literally read the logic. Bonus: trees need **no feature scaling** and handle numbers and categories
together.

### 3.1 How does it decide which question to ask? (purity)
At each step, the tree picks the question (feature + threshold) that best **separates the classes** —
that makes the resulting groups as "pure" as possible (ideally all-spam or all-not-spam). It measures
purity two ways:

- **Entropy** — a measure of "disorder/messiness." Plain English: a group that's all one class has
  entropy 0 (perfectly pure, no mess); a group that's a 50/50 mix has entropy 1 (maximum mess). Formula:
  $$H = -\sum_{k} p_k \log_2 p_k$$
  where `pₖ` is the fraction of the group belonging to class `k`. (You rarely compute this by hand.)
- **Gini impurity** — another purity measure: the chance you'd mislabel a random item if you guessed
  based on the group's class proportions. 0 = pure. `G = 1 − Σ pₖ²`. It's cheaper to compute than
  entropy (no logarithms), so it's **scikit-learn's default**, and gives nearly identical trees.

**Information Gain** = how much a question *reduces* the messiness. The tree greedily picks the
question with the **highest information gain** (the biggest purity improvement), then repeats on each
resulting group.

### 3.2 Regression trees (trees that predict numbers)
Same flowchart idea, but the leaves predict a **number** (the average of the training answers that
landed in that leaf), and splits are chosen to reduce the **variance/spread** of the numbers rather
than class-messiness.

### 3.3 Trees overfit — how we control them (pruning)
Left unchecked, a tree keeps asking questions until each leaf holds a single training example —
essentially memorizing the data (**severe overfitting**). We limit its complexity with settings:
- **`max_depth`** — cap how many questions deep the tree can go. (The biggest lever.)
- **`min_samples_split`** — don't split a group that's already small.
- **`min_samples_leaf`** — require each final group to have at least N examples.
- **`max_features`** — how many features to consider per split.

> A single tree is **"high variance"** — change the data a little and you get a very different tree.
> That instability is exactly what the ensemble methods in **topic 09** (Random Forests) exploit and
> fix by averaging many trees.

---

## 4. Naive Bayes (a fast bonus classifier)

Based on **Bayes' theorem** (a rule for updating probabilities with evidence), with a "naive"
simplifying assumption that all features are independent of each other. That assumption is usually
false, but the method still works surprisingly well — especially for **text classification** (spam
filters, sentiment analysis) — and it's very fast. Good to have in your toolkit.

---

## 5. Judging a Classifier (this is the crucial part!)

### 5.1 Why "accuracy" can be a dangerous lie
Suppose 99% of credit-card transactions are legitimate. A lazy model that *always* predicts "legit"
is **99% accurate** — and 100% useless (it never catches a single fraud!). This is why you can't just
trust accuracy, especially when classes are imbalanced. We need better tools.

### 5.2 The Confusion Matrix
A table of the 4 possible outcomes for a binary classifier:

|                     | **Predicted: Positive** | **Predicted: Negative** |
|---------------------|-------------------------|-------------------------|
| **Actually Positive** | ✅ True Positive (TP)   | ❌ False Negative (FN)  |
| **Actually Negative** | ❌ False Positive (FP)  | ✅ True Negative (TN)   |

Two ways to be wrong, and they have names:
- **False Positive (Type I error)** — a false alarm. You flagged something that was actually fine.
  (Marked a real email as spam.)
- **False Negative (Type II error)** — a miss. You let something bad slip through. (Let a spam email
  into the inbox; missed a real disease.)

### 5.3 The metrics that actually matter
From those four numbers we compute:

- **Accuracy** = (TP + TN) / everything. "What fraction did I get right overall?" (Misleading on
  imbalanced data.)
- **Precision** = TP / (TP + FP). **Plain English:** "Of everything I *flagged* as positive, how much
  was actually positive?" High precision = few false alarms.
- **Recall** (a.k.a. sensitivity) = TP / (TP + FN). **Plain English:** "Of all the *actual* positives
  out there, how many did I catch?" High recall = few misses.
- **F1 score** = a single number that **balances precision and recall** (specifically their "harmonic
  mean", which punishes you if either one is bad): `F1 = 2·(P·R)/(P+R)`. Great for imbalanced data.

### 5.4 The precision–recall trade-off (which one do you want?)
You usually can't max out both — pushing one up drags the other down (by moving that 0.5 threshold).
Which to prioritize depends on **which mistake is more costly:**

- **Prioritize RECALL** when *missing* a positive is catastrophic:
  - Cancer screening — better to false-alarm (extra test) than miss a real tumor.
  - Fraud detection, security threats. *Catch them all, even at the cost of some false alarms.*
- **Prioritize PRECISION** when a *false alarm* is costly:
  - Spam filter — don't you dare send an important real email to the spam folder.
  - Recommending an expensive/risky action. *Only act when you're really sure.*
- **Use F1** when you need one balanced number and the classes are imbalanced.

### 5.5 Threshold-free scores: ROC-AUC and PR curves
- **ROC-AUC** — a single number (between 0.5 and 1.0) summarizing performance across *all* possible
  thresholds. 0.5 = random guessing, 1.0 = perfect. Handy, but **over-optimistic when the positive
  class is very rare.**
- **Precision-Recall (PR) curve / PR-AUC** — the better summary **when positives are rare** (fraud,
  disease). Prefer this over ROC-AUC for heavily imbalanced problems.

### 5.6 Multi-class scoring
For more than 2 classes, compute precision/recall per class then average them: **macro** (treat all
classes equally — good for spotlighting rare classes), **weighted** (weight by class size), or
**micro** (pool everything — roughly equals accuracy).

---

## 6. Handling Imbalanced Classes (a super common real-world issue)

When one class is rare (fraud, disease), do this:
- **Use the right metrics** — precision/recall/F1/PR-AUC, never bare accuracy.
- **`class_weight='balanced'`** — tells the model to care more about mistakes on the rare class.
- **Resampling** — either duplicate/synthesize more of the rare class (**SMOTE** creates realistic
  synthetic examples) or remove some of the common class.
- **Tune the threshold** — move it off 0.5 to trade precision for recall based on your needs.

---

## 7. Code

```python
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.metrics import confusion_matrix, classification_report, roc_auc_score

# Logistic regression needs scaling; trees don't.
logreg = Pipeline([('scale', StandardScaler()),
                   ('clf', LogisticRegression(C=1.0, class_weight='balanced'))])
logreg.fit(X_tr, y_tr)
proba = logreg.predict_proba(X_te)[:, 1]     # probabilities (for threshold tuning)
pred  = (proba >= 0.5).astype(int)           # apply a threshold to get labels

print(confusion_matrix(y_te, pred))          # the 4-cell table
print(classification_report(y_te, pred))     # precision, recall, F1 per class
print('ROC-AUC:', roc_auc_score(y_te, proba))

# A decision tree, kept from overfitting with depth/leaf limits:
tree = DecisionTreeClassifier(max_depth=5, min_samples_leaf=20, criterion='gini')
tree.fit(X_tr, y_tr)
```

---

## 8. Key Takeaways

- Classification predicts **categories**, usually as a **probability + threshold.**
- **Logistic regression:** linear score → squashed by the **sigmoid** into a probability → trained by
  minimizing **log-loss** (which punishes confident-and-wrong hardest, and gives a smooth bowl for
  gradient descent). **Softmax** extends it to multi-class.
- **Decision trees:** flowcharts of yes/no questions, choosing splits that maximize **purity**
  (entropy/gini → information gain). Intuitive and scale-free, but **overfit** without depth limits
  and are **high-variance** (→ ensembles in topic 09).
- **Accuracy lies on imbalanced data.** Live in the **confusion matrix**: **precision** (false
  alarms), **recall** (misses), **F1** (balance). Choose based on **which mistake costs more.**
- **ROC-AUC** summarizes across thresholds; **PR-AUC** is the honest choice when positives are rare.

---

## 9. Check Your Understanding

1. Why is logistic regression a *classifier* even though "regression" is in its name?
2. In one sentence, what does the sigmoid function do?
3. Why do we use log-loss instead of MSE for classification? (Hint: the shape of the cost landscape.)
4. Explain precision and recall in your own words (no formulas).
5. For each, say whether you'd prioritize precision or recall, and why: (a) a cancer screening test,
   (b) an email spam filter, (c) airport security scanning.
6. A model is 98% accurate on a dataset that's 98% one class. Is it good? What do you check instead?
7. What's the difference between a Type I and a Type II error? Give a real example of each.
8. When would you report PR-AUC instead of ROC-AUC?
9. In a decision tree, what does "information gain" measure, and how does the tree use it?
10. Why does a single decision tree tend to overfit, and name two settings that control it.

**Try it hands-on:**
- On an imbalanced dataset (e.g. credit-card fraud), train logistic regression, then sweep the
  decision threshold from 0.1 to 0.9 and plot how precision and recall change. Pick a threshold to
  satisfy a rule like "catch at least 90% of fraud," and see what precision you get.
- Grow a decision tree to full depth (watch train accuracy hit ~100% but test lag), then tune
  `max_depth` and watch the gap close.

---

### What's next
→ **05 · Clustering, SVM & k-NN** — the unsupervised turn (finding groups with *no* labels: k-means,
hierarchical, DBSCAN) plus two powerful supervised companions (SVM and k-NN).

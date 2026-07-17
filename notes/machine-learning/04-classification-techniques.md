# 04 · Classification Techniques

> Track: Machine Learning · Maps to the "Classification Techniques" section.
> Predicting **categories**. You'll learn logistic regression (and its sigmoid + log-loss
> machinery), decision trees (entropy/gini/information-gain), and the evaluation metrics that
> reveal when plain "accuracy" is lying to you.

---

## 1. Classification vs regression

Target `y` is **discrete** — a class label.
- **Binary** — 2 classes (spam / not-spam, fraud / legit).
- **Multi-class** — >2 mutually-exclusive classes (digit 0–9).
- **Multi-label** — each sample can have several labels at once (an image tagged "beach" +
  "sunset"). Different problem; handled by per-label binary classifiers.

We usually predict a **probability**, then threshold it into a class.

---

## 2. Logistic Regression (the foundational classifier)

Despite the name, it's a **classification** algorithm. It's linear regression pushed through
a squashing function so the output is a probability in (0, 1).

### 2.1 The perceptron trick (intuition warm-up)
A perceptron draws a line `w·x + b = 0` and classifies by which side a point falls on. Training
nudges the line toward misclassified points: for a wrong point, `w := w + η·(y − ŷ)·x`. It
finds *a* separating line if data is linearly separable — but gives only a hard 0/1, no
probability, and doesn't converge if data isn't separable. Logistic regression fixes both by
adding a probabilistic output and a smooth cost.

### 2.2 The sigmoid function
$$\sigma(z) = \frac{1}{1 + e^{-z}}, \qquad z = w^\top x + b$$
- Maps any real `z` → (0, 1) → read as `P(y = 1 | x)`.
- S-shaped: `σ(0) = 0.5`, `σ(+∞) → 1`, `σ(−∞) → 0`.
- **Handy derivative:** `σ'(z) = σ(z)(1 − σ(z))` — makes the gradients clean.

Decision rule: predict class 1 if `σ(z) ≥ 0.5` (i.e. `z ≥ 0`), else class 0. The threshold is
tunable (§6).

### 2.3 Why not squared error? → Log Loss (Binary Cross-Entropy)
MSE on top of the sigmoid is **non-convex** (many local minima) → bad for GD. Instead derive
the loss from **Maximum Likelihood Estimation**.

For one sample with true label `y ∈ {0,1}` and predicted `p = σ(z)`, the likelihood is
`p` if `y=1` and `1−p` if `y=0`, compactly:
$$P(y \mid x) = p^{\,y}(1-p)^{\,1-y}$$
Maximize the likelihood over all samples = maximize its log = **minimize the negative
log-likelihood**, giving **Binary Cross-Entropy (BCE) / Log Loss**:
$$J(w) = -\frac{1}{n}\sum_{i=1}^{n}\Big[\,y_i \log p_i + (1 - y_i)\log(1 - p_i)\,\Big]$$
- If `y=1`, cost is `−log(p)` → 0 when `p→1`, blows up when `p→0` (confident and wrong is
  punished hard). Symmetric for `y=0`.
- This cost **is convex** in `w` → gradient descent finds the global minimum.

### 2.4 Gradient (elegant result)
Because of the sigmoid derivative, the gradient collapses to the *same clean form as linear
regression*:
$$\frac{\partial J}{\partial w_j} = \frac{1}{n}\sum_{i=1}^{n}(p_i - y_i)\,x_{ij}$$
Update: `w := w − α·∇J`. "Error × input", just like OLS — a satisfying unification.

### 2.5 Non-linear boundaries & hyperparameters
- **Polynomial features** let logistic regression carve curved boundaries (same trick as
  polynomial regression) — still linear in the transformed space.
- Key hyperparameters (scikit-learn `LogisticRegression`):
  - **`C`** = inverse regularization strength (`C = 1/λ`). Small `C` → strong regularization
    (simpler boundary); large `C` → fits training data harder. **Scale your features.**
  - **`penalty`** = `l2` (default), `l1` (sparse), `elasticnet`.
  - **`solver`** = optimizer (`lbfgs`, `liblinear`, `saga`…); some only support certain penalties.
  - **`class_weight='balanced'`** — reweight for imbalanced classes (§6).

### 2.6 Softmax / Multinomial Logistic Regression (multi-class)
Generalize the sigmoid to `K` classes. For class `k`:
$$P(y = k \mid x) = \frac{e^{z_k}}{\sum_{j=1}^{K} e^{z_j}}, \qquad z_k = w_k^\top x$$
- **Softmax** turns `K` scores into a probability distribution (sums to 1).
- Loss = **Categorical Cross-Entropy** (the multi-class BCE).
- Predict the class with the highest probability.
- Alternative for multi-class: **One-vs-Rest (OvR)** — train one binary classifier per class.

---

## 3. Decision Trees

A flowchart of yes/no questions on features. Each **internal node** splits on a feature
threshold; each **leaf** gives a prediction. Interpretable, handles non-linearity, needs no
feature scaling, mixes numeric + categorical.

### 3.1 How a split is chosen (classification)
At each node, pick the feature+threshold that makes the resulting groups as **pure** (single-
class) as possible. Purity measured by:

**Entropy** (information theory — disorder):
$$H = -\sum_{k=1}^{K} p_k \log_2 p_k$$
- `p_k` = proportion of class `k` in the node. `H=0` when pure (all one class); `H=1` (for
  binary) when a perfect 50/50 mix (max disorder).

**Gini impurity** (probability of misclassifying a random sample):
$$G = 1 - \sum_{k=1}^{K} p_k^2$$
- `G=0` when pure. Similar shape to entropy but no log → **cheaper to compute** → scikit-learn's
  default. Usually gives near-identical trees.

**Information Gain** = reduction in impurity from a split:
$$IG = H_{\text{parent}} - \sum_{\text{child } c} \frac{n_c}{n}\,H_c$$
The tree greedily chooses the split with the **highest information gain** (biggest impurity
drop), then recurses on each child.

### 3.2 Regression trees
Same structure, but leaves predict a **number** (the mean of the training targets in that
leaf), and splits minimize **variance / MSE** instead of entropy/gini:
$$\text{choose the split minimizing } \sum_{c}\frac{n_c}{n}\,\text{Var}(y_c)$$

### 3.3 Overfitting & hyperparameters
A fully-grown tree memorizes the training set (each leaf → one sample) → severe overfitting.
Control complexity (**pruning**) with:
- **`max_depth`** — cap tree depth (the biggest lever).
- **`min_samples_split`** — don't split a node with too few samples.
- **`min_samples_leaf`** — require a minimum in each leaf.
- **`max_features`** — features considered per split.
- **`ccp_alpha`** — cost-complexity (post-)pruning strength.

Trees have **high variance** (small data change → very different tree). That instability is
exactly what **ensembles** (bagging / random forests, topic 09) exploit and fix.

---

## 4. Naive Bayes (quick companion classifier)

Applies **Bayes' theorem** with a "naive" assumption that features are conditionally
independent given the class:
$$P(y \mid x_1,\dots,x_d) \propto P(y)\prod_{j=1}^{d} P(x_j \mid y)$$
Fast, works surprisingly well for **text classification** (spam, sentiment) despite the
unrealistic independence assumption. Variants: Gaussian (continuous), Multinomial/Bernoulli
(counts/binary, e.g. word occurrences).

---

## 5. Classification Metrics (the important part)

**Accuracy alone is a trap.** With 99% legitimate transactions, a model that predicts "legit"
always is 99% accurate and 100% useless. Use the confusion matrix.

### 5.1 Confusion matrix (binary)
|                    | Predicted Positive | Predicted Negative |
|--------------------|--------------------|--------------------|
| **Actual Positive** | True Positive (TP) | False Negative (FN) |
| **Actual Negative** | False Positive (FP) | True Negative (TN) |

- **Type I error = False Positive** — cried wolf (flagged legit as fraud).
- **Type II error = False Negative** — missed it (let fraud through).

### 5.2 The core metrics
$$\text{Accuracy} = \frac{TP + TN}{TP+TN+FP+FN}$$
$$\text{Precision} = \frac{TP}{TP + FP} \quad\text{(of those I flagged positive, how many really were?)}$$
$$\text{Recall (Sensitivity, TPR)} = \frac{TP}{TP + FN} \quad\text{(of all real positives, how many did I catch?)}$$
$$F_1 = 2\cdot\frac{\text{Precision}\cdot\text{Recall}}{\text{Precision} + \text{Recall}} \quad\text{(harmonic mean — punishes imbalance between the two)}$$

**Precision vs Recall trade-off** — raising the decision threshold raises precision but lowers
recall, and vice-versa. Which to favour depends on the cost of each error:
- **Recall matters most** when misses are catastrophic: cancer screening, fraud, security.
  (Better to false-alarm than to miss.)
- **Precision matters most** when false alarms are costly: spam (don't trash a real email),
  recommending an expensive action.
- **F1** when you need one balanced number, especially on imbalanced data.
- **Fβ** tilts the balance (`β>1` favours recall, `β<1` favours precision).

### 5.3 Threshold-independent: ROC & PR curves
- **ROC curve** — TPR (recall) vs FPR (`FP/(FP+TN)`) across all thresholds. **AUC** (area under
  it) ∈ [0.5, 1]: 0.5 = random, 1 = perfect. Good summary, but **over-optimistic on heavy
  imbalance**.
- **Precision-Recall curve** — precision vs recall across thresholds. **Preferred when the
  positive class is rare** (fraud, disease).

### 5.4 Multi-class averaging
Compute per-class precision/recall, then average:
- **macro** — unweighted mean (treats all classes equally; highlights small classes).
- **weighted** — weighted by class support (accounts for imbalance).
- **micro** — pool all TP/FP/FN globally (≈ accuracy for single-label).

---

## 6. Handling class imbalance (recurring real-world issue)

- **Metric choice** — use precision/recall/F1/PR-AUC, never bare accuracy.
- **`class_weight='balanced'`** — penalize errors on the minority class more.
- **Resampling** — oversample minority (**SMOTE** synthesizes new minority points) or
  undersample majority.
- **Threshold tuning** — move the 0.5 cutoff to trade precision/recall for your cost structure.

---

## 7. Minimal code

```python
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.metrics import (confusion_matrix, classification_report,
                             roc_auc_score, precision_recall_curve)

# Logistic regression needs scaling; trees don't.
logreg = Pipeline([('scale', StandardScaler()),
                   ('clf', LogisticRegression(C=1.0, class_weight='balanced'))])
logreg.fit(X_tr, y_tr)
proba = logreg.predict_proba(X_te)[:, 1]      # probabilities for threshold tuning
pred  = (proba >= 0.5).astype(int)

print(confusion_matrix(y_te, pred))
print(classification_report(y_te, pred))       # precision/recall/F1 per class
print('ROC-AUC:', roc_auc_score(y_te, proba))

tree = DecisionTreeClassifier(max_depth=5, min_samples_leaf=20, criterion='gini')
tree.fit(X_tr, y_tr)
```

---

## 8. Key Takeaways

- Classification predicts categories, usually via a **probability + threshold**.
- **Logistic regression** = linear score → **sigmoid** → probability, trained by minimizing
  **log-loss (BCE)**, which is derived from **maximum likelihood** and is convex. **Softmax**
  extends it to multi-class.
- **Decision trees** split to maximize purity (**entropy/gini → information gain**), are
  interpretable and scale-free, but **overfit** without depth/leaf limits and are **high
  variance** (→ ensembles).
- **Accuracy lies on imbalanced data.** Live in the **confusion matrix**: precision (false
  alarms), recall (misses), F1 (balance), and pick based on the **cost of each error type**.
- ROC-AUC summarizes across thresholds; **PR-AUC** is the honest choice when positives are rare.

---

## 9. Interview Questions & Exercises

**Conceptual / math:**
1. Why is logistic regression a classifier despite "regression" in the name?
2. Derive log-loss from maximum likelihood for a single Bernoulli sample.
3. Why not use MSE with a sigmoid? (Answer with the word "convex".)
4. Show that the logistic-regression gradient reduces to `(p − y)·x`.
5. Entropy vs Gini — write both formulas; why is Gini scikit-learn's default?
6. Define information gain and describe how a tree picks a split.
7. Precision vs recall: define both, and say which you'd optimize for (a) cancer screening,
   (b) an email spam filter — justify with the cost of errors.
8. Your model is 98% accurate on a 98%/2% imbalanced problem. Is it good? What do you check?
9. When is PR-AUC preferable to ROC-AUC?
10. What is the F1 score and why the *harmonic* mean rather than arithmetic?

**Applied / exercise:**
- On an imbalanced dataset (e.g. credit-card fraud), train logistic regression; sweep the
  decision threshold and plot precision & recall vs threshold. Pick a threshold for a stated
  business rule ("catch ≥90% of fraud") and report the resulting precision.
- Grow a decision tree to full depth and observe train≈100% / test≪; then tune `max_depth`
  and `min_samples_leaf` and watch the gap close.
- Compare `class_weight='balanced'` vs SMOTE oversampling on F1 for the minority class.

**Gotcha checks:**
- "99% accuracy!" → what's the class balance and the recall on the minority class?
- "I used logistic regression without scaling and regularization behaves oddly." → scale first.
- "My single tree is unstable across runs." → expected (high variance); ensemble it.

---

### Where this leads next
→ **05 · Clustering Algorithms** — the unsupervised turn: finding structure with no labels
(k-means, hierarchical, DBSCAN), plus SVM and k-NN as strong supervised companions.

# 08 · Feature Selection & Engineering

> **Read top to bottom.** Here's a secret pros know: the *features* you feed a model usually matter
> more than *which* model you pick. Andrew Ng put it bluntly — "applied machine learning is basically
> feature engineering." This topic has two halves: **engineering** (creating good features) and
> **selection** (keeping only the useful ones). Explained plainly.

---

## 1. Why this is often the highest-impact work

A model can only find patterns in the features you give it. Give it raw, unhelpful columns and even
the fanciest algorithm flops. Give it clever, informative features and even a simple model shines.

Analogy: cooking. The algorithm is your cooking technique, but **features are your ingredients.** No
technique saves a dish made from spoiled ingredients — and great ingredients make even simple cooking
delicious. Feature work is you preparing the best possible ingredients.

---

# PART A — Feature Engineering (creating good features)

Transforming raw data into features that make the pattern *obvious* to the model.

## 2. Ways to create better features

- **Domain-knowledge features (the biggest wins).** Use what you understand about the problem to build
  features the model couldn't invent on its own:
  - From `price` and `area` → make **`price_per_sqft`** (way more meaningful than either alone).
  - From `weight` and `height` → make **BMI**.
  - From a date → make **`is_weekend`**.
  These encode human understanding directly into the data.

- **Feature splitting.** Break one messy column into useful pieces:
  - A name `"Braund, Mr. Owen"` → extract the **title** `"Mr"` (which hints at age, gender, status —
    surprisingly predictive on Titanic!).
  - An address → split into city / state / pincode.
  - A full datetime → split into year / month / day / hour / day-of-week.

- **Interaction features.** Sometimes two features only matter *in combination*. Example:
  `rooms × neighbourhood_quality`. A plain linear model can't discover interactions on its own, so you
  build them (e.g. multiply two features together). `PolynomialFeatures(interaction_only=True)` can
  auto-create pairwise ones.

- **Aggregation features.** Summary stats as features: a customer's **average purchase**, their
  **number of transactions in the last 30 days**, etc. Very powerful in tabular and time-based problems.

- **Binning.** Turn a continuous number into buckets (age → child/teen/adult/senior) to capture
  non-straight-line effects or add robustness (from topic 02).

## 3. Recap: the transforms from topic 02 ARE feature engineering
Everything you learned about preparing data is feature engineering too:
- **Scaling** (standardize / min-max / robust) for distance & gradient models.
- **Encoding** categories (ordinal / one-hot / and for high-cardinality: frequency or target encoding).
- **Math transforms** (log / power / Box-Cox / Yeo-Johnson) to fix skew.
- **Datetime & cyclical** (sin/cos) encoding.

## 4. Text and other special data (pointer)
- **Text** → turned into numbers via Bag-of-Words, TF-IDF, or embeddings (covered in the NLP part of
  the Deep Learning track).
- **Very high-cardinality categories** (thousands of values) → target/frequency/hashing encoding, or
  embeddings.

> **Feature engineering is a loop:** have a hunch ("maybe time-of-day matters for orders") → build the
> feature → measure whether it improves your cross-validation score → keep or toss. Your hunches come
> from the EDA you did in topic 02.

---

# PART B — Feature Selection (keeping only what helps)

More features isn't always better (remember the curse of dimensionality). Trimming to the useful ones
means **less overfitting, faster training, and easier interpretation.** There are three families —
here's each with a plain analogy.

## 5. Filter methods — quick, cheap pre-screening
**Analogy: scanning résumés by a keyword filter before any interviews.** You score each feature with a
simple statistic — *independently of any model* — and keep the top ones.
- **Variance threshold** — drop features that barely change (a column that's almost always the same
  value tells you nothing).
- **Correlation** — drop features that are highly correlated *with each other* (redundant — keep one),
  and favour features correlated *with the target*.
- **Statistical tests** vs the target (ANOVA, chi-square, mutual information) to rank features by how
  related they are to the answer. Tools: `SelectKBest`, `SelectPercentile`.
- ✅ Fast, scales to tons of features. ❌ Ignores how features *work together* and ignores your actual
  model.

## 6. Wrapper methods — thorough but expensive
**Analogy: actually interviewing candidates in different combinations to see which team performs best.**
You repeatedly *train the model* on different subsets of features and keep the subset that scores best.
- **Forward selection** — start with no features, add the one that helps most, repeat.
- **Backward elimination** — start with all features, remove the least useful, repeat.
- **Recursive Feature Elimination (RFE)** — train, rank features by importance, drop the weakest,
  repeat. (`RFECV` even picks the best *number* of features via cross-validation.)
- ✅ Accounts for feature interactions and the real model. ❌ Slow (trains the model many times) and can
  overfit the selection to your data.

## 7. Embedded methods — selection built into training (the sweet spot)
**Analogy: a hiring process that naturally weeds people out as it goes.** The model does selection *as
part of* learning — best balance of quality and cost.
- **Lasso (L1 regularization)** — automatically drives useless features' coefficients to exactly zero
  (from topic 03).
- **Tree-based importance** — Random Forests / gradient boosting rank feature importance; use
  `SelectFromModel` to keep the important ones.

> **Practical recipe:** start with cheap **filter** methods to prune obvious junk → use **embedded**
> (Lasso or tree importance) for the main selection → only reach for expensive **wrapper/RFE** if you
> have compute to spare and a manageable number of features.

## 8. ⚠️ A leakage warning specific to selection
Any selection that *looks at the target* (statistical tests, RFE, importances) must be done **inside
your cross-validation folds, on training data only.** If you select features using the whole dataset
*before* splitting, you've leaked information about the answer, and your scores will be falsely high —
the same sin as fitting a scaler on all the data (topic 02, §12).

---

## 9. Code

```python
from sklearn.feature_selection import SelectKBest, f_classif, RFECV, SelectFromModel
from sklearn.linear_model import LogisticRegression, LassoCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline

# Filter: keep the 20 best features by an ANOVA F-test
kbest = SelectKBest(score_func=f_classif, k=20)

# Embedded: keep features a Random Forest considers important
from_tree = SelectFromModel(RandomForestClassifier(n_estimators=300, random_state=42),
                            threshold='median')

# Wrapper: RFE that also chooses how many features to keep, via CV
rfe = RFECV(estimator=LogisticRegression(max_iter=1000), cv=5, scoring='f1')

# CORRECT: selection lives inside the pipeline → re-runs per CV fold → no leakage
pipe = Pipeline([('select', from_tree),
                 ('clf', LogisticRegression(max_iter=1000))])
```

---

## 10. Key Takeaways

- **Feature engineering is often the highest-impact step** — domain features, splitting, interactions,
  aggregations, and the topic-02 transforms create the signal. Ingredients beat technique.
- Do it as a **loop**: hunch → build → measure the CV lift → keep or toss.
- **Feature selection** trims to what helps, via three families:
  - **Filter** — cheap, statistics-based, ignores interactions.
  - **Wrapper** — trains the model on subsets, accurate but slow.
  - **Embedded** — selection built into training (Lasso, tree importance) — the best balance.
- Recipe: **filter → embedded → (wrapper if affordable).**
- Any target-aware selection must happen **inside CV folds**, or it leaks.

---

## 11. Check Your Understanding

1. Why is feature engineering often more impactful than swapping algorithms? Use the "ingredients"
   analogy.
2. Give three examples of engineered features (a ratio, a split, an interaction) and why each might
   help.
3. Filter vs wrapper vs embedded selection — explain each with its analogy and its main trade-off.
4. How does Lasso perform feature selection? Why doesn't Ridge?
5. Why can't a plain linear model capture feature interactions on its own, and how do you fix it?
6. Why must target-aware feature selection be done inside cross-validation folds?
7. You have 5,000 features but only 500 rows. What's your selection strategy, and why?

**Try it hands-on:**
- Take a dataset and engineer 3 features (a ratio, a datetime part, an interaction). Measure the
  cross-validation lift versus using the raw features only.
- Compare filter (`SelectKBest`), embedded (`SelectFromModel` with a Random Forest), and wrapper
  (`RFECV`) on the same data — compare how many features each keeps, the CV score, and the runtime.

---

### What's next
→ **09 · Ensemble Learning** — the grand finale: combine many models into one that beats them all
(voting, bagging / random forests, boosting, stacking). The techniques that win Kaggle competitions.

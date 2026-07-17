# 08 · Feature Selection & Engineering

> Track: Machine Learning · Maps to the "Feature Selection & Engineering" section.
> "Applied ML is basically feature engineering." — Andrew Ng. The algorithm is often the
> commodity; the features are where the game is won. Two halves: **engineering** (creating good
> features) and **selection** (keeping the ones that matter).

---

# PART A — Feature Engineering (creating signal)

Transform raw data into features that expose the pattern to the model.

## 1. Feature construction / transformation

- **Domain-driven features** — the biggest wins come from domain knowledge. `price_per_sqft =
  price / area`, `BMI = weight / height²`, `is_weekend` from a date. You encode understanding the
  model can't discover from raw columns alone.
- **Feature splitting** — break a compound column into parts: `"Braund, Mr. Owen"` → title
  ("Mr"), which is predictive; an address → city/state/pincode; a datetime → many parts.
- **Interaction features** — products/ratios of features when the effect is combined
  (`rooms × location_score`). Linear models can't learn interactions unless you build them;
  `PolynomialFeatures(interaction_only=True)` automates pairwise ones.
- **Aggregations** — group-level stats as features (customer's `avg_purchase`, `txn_count_30d`).
  Common in tabular/time-series problems.
- **Binning** — continuous → categorical buckets (age → child/adult/senior) to capture
  non-linear effects or add robustness (see topic 02).

## 2. Recap of transforms from topic 02 (they *are* feature engineering)
- **Scaling** — standardization / min-max / robust (for distance & gradient models).
- **Encoding** — ordinal / one-hot / target/frequency encoding (categoricals → numbers).
- **Mathematical transforms** — log / power / Box-Cox / Yeo-Johnson to fix skew & linearize.
- **Datetime & cyclical** — extract parts; sin/cos encode cyclic features (hour, month).

## 3. Text & other unstructured features (pointer)
- **Text** → Bag-of-Words, TF-IDF, embeddings (covered in the NLP part of the DL track).
- **Categorical high-cardinality** → target/frequency/hashing encoding or embeddings.

> **Feature engineering is iterative and hypothesis-driven:** form a hunch ("time-of-day
> matters"), build the feature, measure the lift via CV, keep or discard. EDA (topic 02) is where
> those hunches come from.

---

# PART B — Feature Selection (keeping what matters)

Fewer, better features → less overfitting, faster training, easier interpretation, and it
fights the curse of dimensionality. Three families:

## 4. Filter methods (model-agnostic, fast)
Score features by statistics **independent of any model**, then keep the top ones.
- **Variance threshold** — drop near-constant features (no information).
- **Correlation** — drop features highly correlated *with each other* (redundant); keep those
  correlated *with the target*.
- **Statistical tests vs the target:** ANOVA F-test (num feature vs categorical target),
  chi-square (categorical vs categorical), mutual information (captures non-linear dependence).
  `SelectKBest`, `SelectPercentile`.

Pros: cheap, scalable, no overfitting to a model. Cons: ignores feature *interactions* and the
downstream model.

## 5. Wrapper methods (model-driven, expensive)
Search subsets of features, training the model to score each subset.
- **Forward selection** — start empty, add the feature that most improves CV score, repeat.
- **Backward elimination** — start with all, remove the least useful, repeat.
- **Recursive Feature Elimination (RFE)** — repeatedly fit, rank by model weights/importance,
  drop the weakest, recurse. `RFE`, `RFECV` (picks the count via CV).

Pros: accounts for interactions and the actual model. Cons: computationally heavy (many model
fits); risk of overfitting the selection to the data (validate honestly).

## 6. Embedded methods (selection *during* training)
The model selects features as part of fitting — best cost/quality balance.
- **Lasso (L1)** — drives coefficients of useless features to exactly 0 (topic 03).
- **Tree-based importance** — Random Forest / gradient boosting `feature_importances_`; use
  `SelectFromModel` to keep those above a threshold.
- Regularization generally acts as soft selection.

> **Rule of thumb:** start with cheap **filter** methods to prune obvious junk, then use
> **embedded** (Lasso / tree importance) for the main selection; reserve **wrapper/RFE** for when
> you have compute and the feature count is already moderate.

## 7. A leakage warning specific to selection
Feature selection that *looks at the target* (filter tests, RFE, importances) must happen
**inside** cross-validation folds, on training data only. Selecting features on the whole dataset
before CV leaks target information and inflates scores — the same sin as fitting a scaler on all
the data.

---

## 8. Minimal code

```python
from sklearn.feature_selection import (VarianceThreshold, SelectKBest, f_classif,
                                       mutual_info_classif, RFECV, SelectFromModel)
from sklearn.linear_model import LassoCV, LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline

# Filter: keep 20 best by ANOVA F-test
kbest = SelectKBest(score_func=f_classif, k=20)

# Embedded: keep features Lasso/tree deem important
from_lasso = SelectFromModel(LassoCV(cv=5))
from_tree  = SelectFromModel(RandomForestClassifier(n_estimators=300, random_state=42),
                             threshold='median')

# Wrapper: RFE with CV to choose the number of features
rfe = RFECV(estimator=LogisticRegression(max_iter=1000), cv=5, scoring='f1')

# CORRECT: selection inside the pipeline → refits per CV fold (no leakage)
pipe = Pipeline([('select', from_tree),
                 ('clf', LogisticRegression(max_iter=1000))])
```

---

## 9. Key Takeaways

- **Feature engineering is frequently the highest-leverage step** — domain features,
  splits, interactions, aggregations, and the topic-02 transforms create the signal.
- Do it **iteratively and hypothesis-driven**, measuring each idea's lift by CV.
- **Feature selection** = **filter** (cheap, stats-based, ignores interactions), **wrapper**
  (model-driven, accurate, expensive), **embedded** (Lasso / tree importance, best balance).
- Selection is a **hierarchy**: filter to prune → embedded for the main cut → wrapper if you can
  afford it.
- Any selection that peeks at the target must run **inside CV folds** or it leaks.

---

## 10. Interview Questions & Exercises

**Conceptual:**
1. Why is feature engineering often more impactful than swapping algorithms? Give an example
   feature that would unlock a linear model.
2. Filter vs wrapper vs embedded selection — define each with an example and its trade-off.
3. How does Lasso perform feature selection? Why doesn't Ridge?
4. Why can't a plain linear model capture feature interactions, and how do you fix that?
5. Why must target-aware feature selection be done inside cross-validation folds?
6. You have 5,000 features and 500 rows — what's your selection strategy and why?
7. When would you bin a continuous variable, and what do you risk by doing it?

**Applied / exercise:**
- Take a dataset and engineer 3 domain features (a ratio, a datetime part, an interaction);
  measure CV lift vs the raw feature set.
- Compare `SelectKBest` (filter), `SelectFromModel` with a Random Forest (embedded), and `RFECV`
  (wrapper) on the same data — compare selected-feature count, CV score, and runtime.
- Deliberately run `SelectKBest` on the full dataset before splitting, then inside a Pipeline
  under CV, and observe the optimistic bias from the leaky version.

**Gotcha checks:**
- "I selected the top-k features on all the data, then cross-validated." → target leakage.
- "One-hot exploded my dimensionality." → high-cardinality; use target/frequency encoding or
  feature selection.
- "More features kept improving train accuracy." → mechanical; check CV and prune.

---

### Where this leads next
→ **09 · Ensemble Learning** — combine many models to beat any single one: voting, bagging /
random forests, boosting (AdaBoost, Gradient Boosting, XGBoost), and stacking. The techniques
that win Kaggle.

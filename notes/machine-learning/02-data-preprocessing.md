# 02 · Data Preprocessing

> Track: Machine Learning · Maps to the "Data Preprocessing" section.
> This is where 70–80% of a real project's effort goes. Master this and everything
> downstream gets easier; skip it and the fanciest model still fails.

---

## 1. Why preprocessing exists

Raw data is almost never model-ready. Algorithms assume: numeric input, no missing values,
comparable scales, no leakage, roughly clean signal. Preprocessing is the bridge from
"messy reality" to "matrix a model can learn from". The mantra: **garbage in → garbage out.**

Pipeline of this topic:
`ingest → understand → EDA → clean (missing/outliers) → transform (scale/encode) → assemble reproducibly`

---

## 2. Ingesting data (getting X into memory)

- **CSV** — `pd.read_csv`. Watch: delimiters, encodings (`utf-8` vs `latin-1`), `na_values`,
  `dtype`, huge files (`chunksize=` for out-of-core).
- **JSON** — `pd.read_json` / `pd.json_normalize` for nested structures → flat columns.
- **SQL** — `pd.read_sql(query, conn)`. Push filtering/joins to the DB; don't pull everything.
- **APIs** — `requests.get(url).json()` → normalize → DataFrame. Handle pagination, rate
  limits, auth, retries.
- **Web scraping** — `requests` + `BeautifulSoup` (or Selenium for JS-rendered pages). Respect
  robots.txt & terms; scraping is brittle (site changes break it).

Goal: land everything as a **pandas DataFrame** (rows = samples, columns = features).

---

## 3. Understanding your data (before you touch it)

First moves on any new DataFrame `df`:

```python
df.shape           # rows, cols
df.head(); df.tail()
df.info()          # dtypes + non-null counts (spot missing + wrong types)
df.describe()      # numeric summary: mean, std, min, quartiles, max
df.describe(include='object')  # categorical summary: unique, top, freq
df.isnull().sum()  # missing per column
df.duplicated().sum()
df.nunique()       # cardinality per column
```

Classify every column: **numerical** (continuous vs discrete) or **categorical**
(nominal = unordered like colour; ordinal = ordered like S/M/L). This classification decides
*how* you encode, scale, and impute it.

---

## 4. Exploratory Data Analysis (EDA)

Understand distributions and relationships; catch problems; build intuition.

- **Univariate** (one variable):
  - Numeric → histogram, KDE, boxplot. Read: central tendency, spread, skew, outliers.
  - Categorical → count/bar plot, value_counts. Read: cardinality, class imbalance.
- **Bivariate** (two variables):
  - num–num → scatter plot, correlation.
  - num–cat → boxplot/violin per category.
  - cat–cat → crosstab / stacked bar / heatmap.
- **Multivariate** — pairplot, correlation heatmap, grouped aggregations.

**Pandas Profiling / ydata-profiling** auto-generates a full EDA report (distributions,
correlations, missing, warnings) in one line — great first pass, but never a substitute for
looking yourself.

**Skewness** matters: many models/tests assume roughly-normal features. Right-skewed
(long right tail, e.g. income) → consider a transformation (§8). Detect via histogram or
`df['col'].skew()` (>1 or <-1 is notably skewed).

---

## 5. Missing Data — mechanisms, then methods

### 5.1 Why the *mechanism* matters
How you should handle missingness depends on **why** it's missing:

- **MCAR (Missing Completely At Random):** missingness unrelated to anything. A sensor
  randomly drops readings. Safest — dropping rows is unbiased (just costs data).
- **MAR (Missing At Random):** missingness depends on *observed* variables, not the missing
  value itself. E.g. men skip a survey question more often — depends on *gender* (observed),
  not on the hidden value. Imputation using other columns works well.
- **MNAR (Missing Not At Random):** missingness depends on the *unobserved* value itself.
  High earners refuse to state income. Hardest — the missingness *is* signal; naive
  imputation biases the model. Sometimes the fact "it was missing" is itself a feature.

> You usually can't *prove* the mechanism, but reasoning about it prevents silently biasing
> your data.

### 5.2 Deletion methods
- **Complete Case Analysis (listwise / `dropna`)** — drop any row with a missing value.
  OK only if data is MCAR *and* you lose a small fraction (rule of thumb <5%). Otherwise
  you throw away signal and can introduce bias.
- **Dropping a column** — if a column is mostly missing (e.g. >50–70%) and not critical.

### 5.3 Univariate imputation (fill using only that column)
**Numerical:**
- **Mean** — fine if roughly symmetric; sensitive to outliers.
- **Median** — robust to outliers/skew (preferred default for skewed numerics).
- **Arbitrary value** (e.g. -999 or 0) — flags "was missing" for tree models; distorts
  distance-based models.
- **End-of-distribution** — impute with mean ± 3σ (treat missing as extreme).

**Categorical:**
- **Mode** (most frequent) — the categorical analogue of mean/median.
- **"Missing" as its own category** — often best: preserves the information that it was
  absent (relevant if MNAR).

`sklearn.impute.SimpleImputer(strategy='mean'|'median'|'most_frequent'|'constant')`.

> **Critical leakage rule:** fit the imputer on **train only**, then apply to train *and*
> test. If you compute the mean over the whole dataset before splitting, test information
> leaks into training and your evaluation is optimistic. This applies to *every* fitted
> transformer (scalers, encoders, PCA…).

### 5.4 Missing indicator
Add a boolean column `col_missing` (1 if the original was missing) *alongside* the imputed
value. Lets the model learn whether "missingness itself" is predictive (crucial for MNAR).
`SimpleImputer(add_indicator=True)`.

### 5.5 Multivariate imputation (fill using *other* columns)
- **KNN Imputer** — impute a missing value from the *k nearest rows* (by the non-missing
  features), using their average. Captures relationships between features; slower, needs
  scaling, struggles in high dimensions.
- **MICE (Iterative Imputer)** — *Multivariate Imputation by Chained Equations*. Model each
  column-with-missing as a regression on all the others, iterate until values stabilize:
  1. Start by mean-imputing all missing.
  2. For each feature with missing values: set its imputed cells back to missing, train a
     regressor on the rows where it's known using the other features, predict the missing.
  3. Cycle through all features repeatedly (each "iteration") until convergence.
  Most principled univariate-free method; more compute; assumes MAR.

---

## 6. Outliers

Points far from the bulk of the data. Can be genuine (a real billionaire) or errors (a typo
adding a zero). They wreck mean-based stats, distance metrics, and linear models.

**Detection:**
- **Z-score** — `|z| = |(x − μ)/σ| > 3` flags outliers. Assumes ~normal.
- **IQR method** — outside `[Q1 − 1.5·IQR, Q3 + 1.5·IQR]`, where `IQR = Q3 − Q1`. Robust,
  distribution-free; this is what a boxplot's whiskers draw.
- **Percentile / winsorizing** — cap below 1st and above 99th percentile.

**Handling:** remove (if error and rare), **cap/clip** (winsorize), or transform (§8 log
compresses tails). Never blindly delete — an "outlier" can be the most important signal
(fraud, disease).

---

## 7. Feature Scaling

Put features on comparable ranges. **Essential** for distance- and gradient-based models
(k-NN, SVM, k-means, PCA, neural nets, any regularized linear model). **Not needed** for
tree-based models (splits are scale-invariant).

### 7.1 Standardization (Z-score normalization)
$$x' = \frac{x - \mu}{\sigma}$$
Result: mean 0, std 1 (not bounded). Best default; robust to varied ranges; assumes roughly
Gaussian-ish. `StandardScaler`.

### 7.2 Normalization (Min-Max scaling)
$$x' = \frac{x - x_{min}}{x_{max} - x_{min}}$$
Result: bounded to [0, 1]. Good when you need a fixed range (e.g. image pixels, some NN
inputs). **Very sensitive to outliers** (one extreme value squashes everything else).
`MinMaxScaler`.

### 7.3 Robust scaling
$$x' = \frac{x - \text{median}}{IQR}$$
Uses median & IQR → **robust to outliers**. Use when outliers are present and you can't
remove them. `RobustScaler`.

### 7.4 MaxAbs scaling
$$x' = \frac{x}{|x|_{max}}$$
Scales to [-1, 1], preserves sparsity (doesn't shift zeros) → good for sparse data.
`MaxAbsScaler`.

> Same leakage rule as imputation: **`scaler.fit(X_train)`**, then `transform` both train and
> test. Never fit on the full dataset.

---

## 8. Mathematical transformations (fixing skew / non-linearity)

Reshape a feature's distribution toward normal or linearize a relationship.

- **Log transform** `x' = log(x)` (or `log1p` for zeros) — compresses right-skew (income,
  population, prices). Requires x > 0.
- **Reciprocal** `1/x`, **square-root** `√x`, **square** `x²` — various skew fixes.
- **Power Transform** — algorithmically finds the best power λ to make data Gaussian:
  - **Box-Cox:** requires **strictly positive** data.
    $$x^{(\lambda)} = \begin{cases}\dfrac{x^\lambda - 1}{\lambda}, & \lambda \neq 0 \\ \ln x, & \lambda = 0\end{cases}$$
  - **Yeo-Johnson:** a Box-Cox generalization that **handles zero and negative** values.
    Prefer it when data isn't strictly positive.
  `PowerTransformer(method='yeo-johnson')`. Verify with a Q-Q plot / histogram after.
- **Function Transformer** — apply any custom function in a pipeline
  (`FunctionTransformer(np.log1p)`).

**Why bother:** linear models, and anything assuming normality/homoscedasticity, behave far
better on symmetric features; it can straighten curved relationships into linear ones.

---

## 9. Binning / Discretization & Binarization

- **Binning (discretization):** convert a continuous feature into categorical bins.
  - **Uniform** — equal-width bins.
  - **Quantile** — equal-frequency bins (each bin has ~same count).
  - **K-means** — bins found by 1-D clustering.
  Uses: tame outliers, capture non-linear effects for linear models, create interpretable
  buckets (age → child/adult/senior). `KBinsDiscretizer`.
- **Binarization:** threshold a numeric into 0/1 (e.g. `num_purchases > 0 → is_buyer`).
  `Binarizer(threshold=...)`.

---

## 10. Encoding categorical variables

Models need numbers. How you encode depends on nominal vs ordinal.

### 10.1 Ordinal Encoding
Map ordered categories to ordered integers (`Low=0, Med=1, High=2`). Use **only** when
order is meaningful. `OrdinalEncoder`.

### 10.2 Label Encoding
Integer per class — but meant specifically for the **target** `y`, not features (it invents
a fake order the model may misread). `LabelEncoder`.

### 10.3 One-Hot Encoding (OHE)
One binary column per category → no fake order. The default for **nominal** features.
`OneHotEncoder` or `pd.get_dummies`.
- **Dummy variable trap:** perfectly correlated columns (sum to 1). Drop one category
  (`drop='first'`) for linear models that need full-rank inputs.
- **High cardinality** (e.g. 10k zip codes) → OHE explodes dimensionality. Alternatives:
  group rare categories into "Other", frequency/target encoding, or embeddings.

### 10.4 Handling date/time
A datetime is a goldmine of features: year, month, day, day-of-week, is_weekend, hour,
quarter, is_holiday, time-since-event. Cyclical features (hour, month) are often encoded with
**sin/cos** so "23:00 and 00:00" are close:
`hour_sin = sin(2π·hour/24)`, `hour_cos = cos(2π·hour/24)`.

### 10.5 Mixed / messy variables
Columns mixing numbers and strings (`"C23"`, `"45"`) → split into components with regex/string
ops (extract letter part and number part into separate features), then treat each properly.

---

## 11. Assembling it reproducibly: ColumnTransformer + Pipeline

Different columns need different treatment (scale numerics, OHE categoricals). Doing this by
hand invites leakage and bugs. scikit-learn's tools make it one reusable object.

```python
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression

num_cols = ['age', 'income']
cat_cols = ['city', 'gender']

num_pipe = Pipeline([
    ('impute', SimpleImputer(strategy='median')),
    ('scale',  StandardScaler()),
])
cat_pipe = Pipeline([
    ('impute', SimpleImputer(strategy='most_frequent')),
    ('ohe',    OneHotEncoder(handle_unknown='ignore')),
])

pre = ColumnTransformer([
    ('num', num_pipe, num_cols),
    ('cat', cat_pipe, cat_cols),
])

model = Pipeline([('pre', pre), ('clf', LogisticRegression())])
model.fit(X_train, y_train)     # every transformer fits on TRAIN only — no leakage
model.predict(X_test)           # test data flows through the same fitted steps
```

**Why this is the correct pattern:**
- **No leakage** — all `fit` happens inside `.fit(X_train)`; test data only ever sees
  `transform`.
- **Reproducible & deployable** — one object encapsulates all preprocessing + the model; save
  with `joblib` and it does the exact same steps in production.
- **Cross-validation-safe** — inside CV, preprocessing refits per fold automatically.

---

## 12. Data leakage — the silent killer (read twice)

Leakage = information from outside the training set (or from the future/target) sneaking into
training, giving fantastic validation scores that **collapse in production**.

Common sources:
1. **Fitting transformers on the full dataset** before splitting (scaler/imputer/PCA
   learning stats from test rows). → Always split first; fit on train only. Pipelines enforce this.
2. **Target leakage** — a feature that encodes the answer (e.g. "was_refunded" when predicting
   "will_churn", or a column populated *after* the event you predict).
3. **Temporal leakage** — using future information for a past prediction. Time-series needs
   time-ordered splits, not random ones.
4. **Duplicate rows across train/test** — the model "sees" test rows during training.

If a result looks too good to be true, suspect leakage first.

---

## 13. Best-practice checklist

1. **Split first** (train/test) — before *any* fitting.
2. Understand + classify every column (num/cat, nominal/ordinal).
3. Handle missing values (reason about the mechanism; fit imputers on train).
4. Handle outliers deliberately (detect → cap/remove/transform).
5. Transform skewed features if using non-tree models.
6. Encode categoricals appropriately (ordinal vs OHE).
7. Scale features for distance/gradient models (fit scaler on train).
8. Wrap it all in a `ColumnTransformer` + `Pipeline`.
9. Never let test data influence a `fit`. Ever.

---

## 14. Interview Questions & Exercises

**Conceptual:**
1. MCAR vs MAR vs MNAR — give a concrete example of each and how handling differs.
2. Why must you fit a `StandardScaler` on train only? Walk through exactly what leaks otherwise.
3. When is mean imputation wrong and median right? When would you add a missing-indicator?
4. Standardization vs Min-Max vs Robust scaling — pick one for: (a) data with outliers,
   (b) neural-net input needing [0,1], (c) general default. Justify.
5. Why don't tree-based models need feature scaling?
6. What's the dummy-variable trap, and which models care about it?
7. Box-Cox vs Yeo-Johnson — when can't you use Box-Cox?
8. Give three distinct examples of data leakage and how a Pipeline prevents the first.

**Applied / exercise:**
- Take the Titanic dataset. Build a full `ColumnTransformer` + `Pipeline`: median-impute +
  scale numerics, most-frequent-impute + OHE categoricals, then `LogisticRegression`. Report
  CV accuracy. Then *deliberately* fit the scaler on the whole dataset before splitting and
  observe the (falsely) higher score — that's leakage you can see.
- Take a right-skewed column (e.g. `Fare`), plot its histogram, apply `log1p` and a
  `PowerTransformer`, and compare Q-Q plots.

**Gotcha checks:**
- "I filled missing values then split." → leakage.
- "One-hot on 8,000 unique IDs." → dimensionality blowup; group/encode differently.
- "Accuracy jumped to 100% after I added a feature." → probably target leakage; inspect that feature.

---

### Where this leads next
→ **03 · Regression Techniques** — your first real models, and the math engine (gradient
descent, OLS, regularization) that a huge fraction of ML is built on.

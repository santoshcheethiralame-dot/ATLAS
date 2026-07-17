# 02 · Data Preprocessing

> **Read top to bottom.** This is the least glamorous and *most important* topic in the whole
> track — it's where 70–80% of a real project's time goes. Raw data is always a mess; this is how
> you clean it up so a model can actually learn from it. Take it slow; every section builds a tool
> you'll use forever.

---

## 1. Why we even need this (the big picture)

Imagine you're teaching someone using a textbook where half the pages are missing, some numbers
are typos, chapters are in random units (some in miles, some in kilometers), and a few pages are
in a language they don't read. They'd learn garbage — no matter how smart they are.

Raw real-world data is exactly that messy textbook. **Preprocessing is cleaning and organizing it
so the model can actually learn.** The golden rule from topic 01 applies hard here:
**garbage in → garbage out.**

Here's the journey this topic takes, step by step:

```
get the data → understand it → explore it → fix missing values → handle outliers
           → put everything in the same "units" (scaling) → turn words into numbers (encoding)
           → package it all so it runs the same way every time
```

We'll walk through each one.

---

## 2. Getting the Data In

Data lives in different places. You load it into a **pandas DataFrame** — think of a DataFrame as
a spreadsheet inside Python (rows and columns you can manipulate with code).

- **CSV files** (`.csv`) — the most common; a plain text table. `pd.read_csv('file.csv')`.
  Watch out for: the wrong separator (commas vs semicolons), text encoding issues (weird
  characters), and huge files that don't fit in memory (load them in chunks).
- **Excel** — `pd.read_excel(...)`.
- **JSON** — data in a nested, key-value format (common from web APIs). `pd.read_json(...)` or
  `pd.json_normalize(...)` to flatten nested bits into columns.
- **SQL databases** — query a database directly with `pd.read_sql(query, connection)`. Tip: let
  the database do the filtering (in the query) instead of pulling everything into Python.
- **APIs** — grab data from a web service. Use the `requests` library to call the API, get JSON
  back, then turn it into a DataFrame. Watch for: pages of results (pagination), rate limits, and
  needing an API key.
- **Web scraping** — extracting data straight from web pages when there's no download or API.
  Tools: `BeautifulSoup` (for simple pages) or `Selenium` (for pages that load with JavaScript).
  It's fragile — if the website changes its layout, your scraper breaks. Also: respect the site's
  rules (robots.txt, terms of service).

Whatever the source, the goal is the same: get it into a tidy DataFrame where **rows = examples**
and **columns = features.**

---

## 3. Understanding Your Data (look before you leap)

Before changing *anything*, get to know your data. These are the first commands you run on any
new dataset `df`:

```python
df.shape            # how many rows and columns?
df.head()           # peek at the first 5 rows
df.info()           # column names, their data types, and how many values are missing
df.describe()       # for number columns: min, max, average, spread, etc.
df.describe(include='object')   # for text/category columns: how many unique values, most common
df.isnull().sum()   # count missing values in each column
df.duplicated().sum()   # how many duplicate rows?
df.nunique()        # how many unique values per column
```

As you look, **sort every column into a type** — this decides how you'll treat it later:

- **Numerical** — actual numbers.
  - *Continuous:* can be any value (height, price, temperature).
  - *Discrete:* whole-number counts (number of kids, number of purchases).
- **Categorical** — labels/categories.
  - *Nominal:* categories with **no order** (color: red/green/blue; city names).
  - *Ordinal:* categories **with an order** (size: Small < Medium < Large; ratings: bad < ok < good).

This "num vs cat, nominal vs ordinal" labelling matters a lot — it decides how you fill missing
values, how you convert to numbers, and whether you need to scale.

---

## 4. Exploring Your Data (EDA)

**EDA = Exploratory Data Analysis** — using charts and summaries to *understand* your data and
*spot problems* before modeling. There are three levels:

**Univariate — looking at ONE column at a time:**
- For numbers: a **histogram** (shows the shape/spread of values) or a **boxplot** (great for
  spotting outliers). You're asking: where do most values sit? Is it lopsided? Any weird extremes?
- For categories: a **bar chart** or `value_counts()`. You're asking: how many categories are
  there? Is one category way more common than others (imbalance)?

**Bivariate — looking at TWO columns together:**
- number vs number → a **scatter plot** (do they rise/fall together?).
- number vs category → a **boxplot per category** (does price differ by city?).
- category vs category → a **crosstab** or heatmap.

**Multivariate — many columns at once:**
- A **correlation heatmap** shows which numeric columns move together.
- A **pairplot** shows scatter plots for every pair.

> **Shortcut:** the library **ydata-profiling** (formerly "pandas profiling") generates a full EDA
> report — every distribution, correlation, and warning — in a single line of code. Use it for a
> fast first look, but never skip looking at the data yourself; automated reports miss context.

**One concept worth knowing now — skewness.** A distribution is "skewed" if it's lopsided with a
long tail on one side. Income is a classic example: most people earn modest amounts, but a few
earn enormous amounts, creating a long tail to the right (**right-skewed**). Many models prefer
roughly symmetric (bell-shaped) data, so we sometimes *transform* skewed columns (§8) to
straighten them out.

---

## 5. Handling Missing Data (the most common headache)

Missing values are everywhere (blank survey answers, sensor glitches). You have to deal with them
because most algorithms crash on blanks. But *how* you deal with them depends on *why* they're
missing.

### 5.1 First, think about WHY it's missing (this changes your strategy)
There are three "mechanisms," and yes the names are jargony, but the idea behind each is simple:

- **MCAR — Missing Completely At Random.** The blanks have no rhyme or reason. A sensor randomly
  dropped some readings. This is the "nice" case — safe to just drop those rows if there aren't
  many.

- **MAR — Missing At Random.** The blanks depend on **something you *can* see** in the data.
  Example: men skip a certain survey question more often. The missingness depends on *gender*
  (which you can see), not on the hidden answer itself. You can cleverly fill these in using the
  other columns.

- **MNAR — Missing Not At Random.** The blanks depend on **the hidden value itself.** Example:
  very high earners refuse to state their income. Here the *fact that it's missing* is itself a
  clue (it hints "probably high income"). This is the hardest case — naively filling it in biases
  your data.

> You usually can't *prove* which one you have, but thinking about it stops you from doing
> something silly, like filling in "probably high" incomes with the average.

### 5.2 Option A — Just delete
- **Drop the rows** with missing values (`df.dropna()`). Fine **only if** the data is MCAR *and*
  you're losing just a small slice (rule of thumb: under ~5%). Otherwise you throw away useful
  information and can bias your data.
- **Drop the whole column** if it's *mostly* empty (say, more than 50–70% missing) and not
  critical.

### 5.3 Option B — Fill it in ("imputation") using just that column
Fill blanks with a sensible stand-in computed from the same column:

**For number columns:**
- **Mean (average)** — okay if the column is fairly symmetric. But the mean gets dragged around by
  outliers.
- **Median (middle value)** — **the safer default**, because it ignores extreme outliers. Use this
  when the column is skewed or has outliers.
- **A fixed value** (like 0 or -999) — sometimes used to literally flag "this was missing."

**For category columns:**
- **Mode (most common category)** — the categorical version of mean/median.
- **A new "Missing" category** — often the *best* choice, because it preserves the information that
  the value was absent (important if it's MNAR!).

The tool: `SimpleImputer(strategy='mean' | 'median' | 'most_frequent' | 'constant')`.

> ### ⚠️ The single most important rule in this whole topic — read it twice.
> When you calculate the fill value (like the mean), calculate it from the **training data ONLY**,
> then apply it to both training and test data. If you compute the mean over the *entire* dataset
> before splitting, information from your test data secretly "leaks" into training, and your
> results will look better than they really are — then fail in the real world. This is called
> **data leakage**, and it applies to *everything* you "fit" (imputers, scalers, encoders...).
> We'll come back to it in §12 because it's *that* important.

### 5.4 Adding a "was it missing?" flag
Sometimes *the fact that a value was missing* is itself useful information. So alongside filling
the value, you can add a new column: `1` if the original was missing, `0` if not. Now the model
can learn "hey, when this was blank, the answer tends to be X." (`SimpleImputer(add_indicator=True)`.)

### 5.5 Option C — Smarter filling using OTHER columns
Instead of using just one column, use the relationships between columns:

- **KNN Imputer** — to fill a blank, it finds the **most similar rows** (based on the columns that
  *aren't* missing) and uses their average. Like asking "what do the most similar people have here?"
  More accurate, but slower and needs scaled data.

- **MICE / Iterative Imputer** — the fanciest. In plain terms: it treats each column-with-blanks as
  a mini prediction problem, using all the *other* columns to predict the missing values, and it
  loops this process repeatedly until the guesses settle down. The most principled method, but the
  most compute-heavy.

---

## 6. Handling Outliers

An **outlier** is a value far away from the rest. Could be real (an actual billionaire in an
income column) or an error (someone typed an extra zero). Outliers can wreck averages and confuse
many models.

**How to detect them:**
- **Z-score method** — measures how many "standard deviations" a point is from the mean. A common
  cutoff: more than 3 away = outlier. Formula (each symbol explained): `z = (x − μ) / σ`, where
  `x` is the value, `μ` (mu) is the column's mean, and `σ` (sigma) is its standard deviation
  (a measure of spread). Assumes a roughly bell-shaped column.
- **IQR method** — more robust, no bell-shape assumption. `IQR = Q3 − Q1` (the range covering the
  middle 50% of your data, where Q1 and Q3 are the 25th and 75th percentiles). Anything below
  `Q1 − 1.5×IQR` or above `Q3 + 1.5×IQR` is flagged. This is exactly what a boxplot's "whiskers"
  draw.

**What to do with them:**
- **Remove** them (only if they're clearly errors and rare).
- **Cap them** (a.k.a. "winsorize") — squash extreme values down to a reasonable limit (e.g. set
  anything above the 99th percentile equal to the 99th percentile).
- **Transform** the column (§8 — a log transform squishes big values down).

> ⚠️ Don't blindly delete outliers. Sometimes the outlier is the *most important* data point —
> the fraud, the disease, the earthquake. Investigate before you delete.

---

## 7. Feature Scaling (putting everything in the same units)

**The problem:** imagine a dataset with `age` (values like 25, 40, 60) and `salary` (values like
30,000, 80,000). Some models measure "distance" between data points, and salary's huge numbers
would completely drown out age — not because salary matters more, but just because its numbers are
bigger. Unfair!

**The fix:** scale features so they're on comparable ranges.

**When you MUST scale:** distance-based and gradient-based models — **k-NN, SVM, k-means, PCA,
neural networks, and any regularized linear model.**
**When you can skip it:** **tree-based models** (decision trees, random forests) — they split on
"is age > 30?" one column at a time, so the scale doesn't matter to them.

The main methods (each formula explained in words):

### Standardization (the go-to default)
$$x' = \frac{x - \mu}{\sigma}$$
**In plain English:** subtract the column's average, then divide by its spread. Result: the column
now has an average of 0 and a spread of 1. Values aren't squeezed into a fixed range, but they're
all comparable. Tool: `StandardScaler`. **Use this by default.**

### Normalization (Min-Max scaling)
$$x' = \frac{x - x_{min}}{x_{max} - x_{min}}$$
**In plain English:** rescale so the smallest value becomes 0 and the largest becomes 1, everything
else in between. Result: everything sits in the range [0, 1]. Good when you need a fixed range
(e.g. image pixels, some neural nets). **Weakness:** one crazy outlier stretches the range and
squashes everything else. Tool: `MinMaxScaler`.

### Robust scaling (when you have outliers)
$$x' = \frac{x - \text{median}}{IQR}$$
**In plain English:** like standardization, but uses the median and IQR (which ignore outliers)
instead of mean and standard deviation (which don't). Use when outliers are present and you can't
remove them. Tool: `RobustScaler`.

> ⚠️ Same leakage rule as before: **fit the scaler on the training data only**, then apply it to
> test data. Never fit on the full dataset.

---

## 8. Mathematical Transformations (fixing lopsided data)

Sometimes a column is badly skewed (that long-tail problem from §4), and many models handle
symmetric, bell-shaped data much better. Transformations reshape the data:

- **Log transform** — `x' = log(x)`. Compresses a long right tail dramatically. Great for things
  like income, prices, population. (Needs positive values; use `log1p` which handles zeros.)
- **Square root / Reciprocal / Square** — milder reshaping tools for various situations.
- **Power Transform** — instead of you guessing which transform to use, this *automatically* finds
  the best "power" to make the column look bell-shaped. Two versions:
  - **Box-Cox** — only works on **strictly positive** data.
  - **Yeo-Johnson** — an upgraded Box-Cox that **also handles zeros and negative numbers.** Prefer
    this one when your data isn't all positive.
  Tool: `PowerTransformer(method='yeo-johnson')`.

**Why bother?** Linear models and anything assuming "normal" (bell-shaped) data behave much better
on symmetric columns. You can check the result with a histogram (did it become more bell-shaped?).

---

## 9. Binning and Binarization

- **Binning (a.k.a. discretization)** — turn a continuous number into categories/buckets. Example:
  turn exact `age` into groups: 0–12 "child", 13–19 "teen", 20–64 "adult", 65+ "senior". Why? To
  capture patterns that aren't a straight line, to reduce the impact of outliers, or just to make
  things interpretable. Methods: equal-width buckets, equal-count buckets ("quantile"), or buckets
  found by clustering. Tool: `KBinsDiscretizer`.
- **Binarization** — turn a number into a simple 0/1 based on a threshold. Example:
  `number_of_purchases > 0` becomes `is_a_buyer` (1 or 0). Tool: `Binarizer`.

---

## 10. Encoding Categorical Variables (turning words into numbers)

Models only understand numbers, but data is full of words ("red", "Mumbai", "Large"). **Encoding**
converts categories to numbers. *How* you do it depends on whether the category has an order.

### Ordinal Encoding — for ordered categories
Map ordered categories to ordered numbers: `Small=0, Medium=1, Large=2`. Use this **only when the
order is real and meaningful.** Tool: `OrdinalEncoder`.

### Label Encoding — for the target (answer) column
Assigns a number to each category. It's meant for your **`y` (the thing you predict)**, not for
input features — because on inputs it accidentally invents a fake order the model might misread.
Tool: `LabelEncoder`.

### One-Hot Encoding — for unordered categories (the default)
For categories with **no natural order** (color, city), you don't want to imply "red < blue." So
instead, create a **separate yes/no (1/0) column for each category:**

| color | → | is_red | is_green | is_blue |
|-------|---|--------|----------|---------|
| red   | → | 1      | 0        | 0       |
| blue  | → | 0      | 0        | 1       |

This is **one-hot encoding**, the default for nominal features. Tools: `OneHotEncoder` or
`pd.get_dummies`.
- **The "dummy variable trap":** those columns are redundant (if it's not red or green, it *must*
  be blue). For linear models, drop one column (`drop='first'`) to avoid problems.
- **High cardinality problem:** if a column has thousands of categories (like 10,000 zip codes),
  one-hot encoding creates 10,000 columns — a disaster. Instead: group rare categories into
  "Other", or use frequency/target encoding, or (in deep learning) embeddings.

### Handling Dates and Times
A single date is secretly a *goldmine* of features. From one date you can extract: year, month,
day, day-of-week, is-it-a-weekend, hour, quarter, is-it-a-holiday, days-since-some-event, and more.
For cyclical things (like hour of day, where 23:00 and 00:00 are actually "close"), a neat trick is
sin/cos encoding so the model understands the wrap-around: `hour_sin = sin(2π·hour/24)`.

### Messy Mixed Columns
Sometimes a column mixes letters and numbers (like ticket codes `"C23"`, `"45"`). Split it into
separate clean features (the letter part, the number part) using string operations, then treat each
appropriately.

---

## 11. Putting It All Together — Pipelines (the professional way)

Different columns need different treatment (scale the numbers, one-hot the categories, fill missing
values). Doing this by hand is error-prone and invites leakage. scikit-learn gives you two tools to
package everything into one tidy, reusable object:

- **ColumnTransformer** — apply different steps to different columns.
- **Pipeline** — chain steps in order (clean → transform → model) as a single unit.

```python
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression

num_cols = ['age', 'income']       # number columns
cat_cols = ['city', 'gender']      # category columns

# For number columns: fill missing with median, then scale
num_pipe = Pipeline([
    ('impute', SimpleImputer(strategy='median')),
    ('scale',  StandardScaler()),
])
# For category columns: fill missing with most common, then one-hot encode
cat_pipe = Pipeline([
    ('impute', SimpleImputer(strategy='most_frequent')),
    ('ohe',    OneHotEncoder(handle_unknown='ignore')),
])

# Apply each mini-pipeline to the right columns
preprocess = ColumnTransformer([
    ('num', num_pipe, num_cols),
    ('cat', cat_pipe, cat_cols),
])

# Chain preprocessing + the model into ONE object
model = Pipeline([('prep', preprocess), ('clf', LogisticRegression())])
model.fit(X_train, y_train)   # everything is "fit" on training data only — no leakage!
model.predict(X_test)         # test data flows through the exact same steps
```

**Why this is the right way:**
1. **No leakage** — all the "learning" (means, scales, categories) happens inside `.fit()` on
   training data only. Test data only ever gets *transformed*, never *learned from*.
2. **Reproducible & shippable** — one object does *all* your preprocessing plus the model. Save it
   and it'll do the exact same steps in production.
3. **Works safely with cross-validation** (topic 07) — it automatically re-does preprocessing
   correctly for each fold.

---

## 12. Data Leakage — the silent killer (the thing that fools everyone)

**Data leakage** = when information the model *shouldn't* have during training sneaks in, making
your test results look amazing — and then the model face-plants in the real world. It's the #1 way
beginners (and pros!) fool themselves. Watch for these:

1. **Fitting on the full dataset before splitting.** Computing a scaler/imputer/PCA using the whole
   dataset (test rows included) before you split. *Fix:* always split first; fit on train only.
   Pipelines enforce this for you.
2. **Target leakage** — using a feature that secretly contains the answer. Example: predicting
   "will this customer churn?" using a column `cancellation_date` — which only exists *after* they
   already churned. The model looks perfect but is useless (it won't have that column for future
   customers).
3. **Time leakage** — using future information to predict the past. For time-based data, never
   shuffle randomly; always train on the past and test on the future.
4. **Duplicate rows** ending up in both train and test — the model "sees" the answers during
   training.

> **Golden heuristic:** if your results look *too good to be true*, suspect leakage first.

---

## 13. Your Clean-Data Checklist

1. **Split into train/test FIRST** — before you fit anything.
2. Understand and label every column (number/category, ordered/unordered).
3. Handle missing values (think about *why* they're missing; fit imputers on train only).
4. Handle outliers deliberately (detect → cap / remove / transform).
5. Fix skewed columns with transforms (if using non-tree models).
6. Encode categories correctly (ordinal for ordered, one-hot for unordered).
7. Scale features for distance/gradient models (fit scaler on train only).
8. Wrap it all in a `ColumnTransformer` + `Pipeline`.
9. **Never let test data influence a `fit`. Ever.**

---

## 14. Key Takeaways

- Preprocessing turns messy real data into something a model can learn from — and it's the
  majority of the work.
- **Missing values:** think about *why* they're missing (MCAR/MAR/MNAR), then delete or fill
  (median is a safe default; sometimes "missing" is its own useful category).
- **Outliers:** detect (z-score/IQR), then cap, remove, or transform — but investigate first.
- **Scaling** (standardization is the default) matters for distance/gradient models, not trees.
- **Encoding:** ordinal for ordered categories, **one-hot for unordered** (watch high cardinality).
- **Transformations** fix skewed data for models that like bell-shaped inputs.
- **Pipelines** package everything cleanly and — crucially — **prevent data leakage**, the #1 way
  to accidentally fool yourself.

---

## 15. Check Your Understanding

1. In your own words, why is "garbage in, garbage out" especially true in ML?
2. Explain MCAR, MAR, and MNAR with a simple example of each. Why does the choice change how you
   handle the blanks?
3. Your income column is very right-skewed with a few billionaires. Should you fill missing values
   with the mean or the median? Why?
4. A column has `age` (25–60) and another has `salary` (₹30k–₹80k). You're using k-NN. What problem
   arises, and how do you fix it?
5. Why don't decision trees need feature scaling?
6. What is one-hot encoding, and why not just number the categories 1, 2, 3?
7. Explain data leakage to a friend using the scaler example. Why does a Pipeline prevent it?
8. Your model got 100% accuracy after you added a new feature. Should you celebrate or be
   suspicious? Why?

**Try it hands-on:**
- Take the Titanic dataset. Build a full `ColumnTransformer` + `Pipeline` (median-impute + scale
  numbers; most-frequent-impute + one-hot categories) feeding a `LogisticRegression`. Then
  *deliberately* fit a scaler on the whole dataset before splitting and watch the score become
  falsely higher — now you've *seen* leakage happen.

---

### What's next
→ **03 · Regression Techniques** — your first real models, and the "cost function → gradient
descent → regularization" engine that powers a huge chunk of ML (and all of deep learning).

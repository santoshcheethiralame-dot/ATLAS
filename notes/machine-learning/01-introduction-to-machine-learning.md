# 01 · Introduction to Machine Learning

> Track: Machine Learning · Maps to the "Introduction to Machine Learning" section.
> Goal of this note: build the mental model of *what ML is, what kinds exist, how a real
> ML project is run, and the vocabulary everything else in the track assumes.*

---

## 1. What is Machine Learning?

**Classical programming:** you write explicit rules. `Input + Rules → Output`. A human
studies the problem, hand-codes the logic, and the computer executes it. This breaks the
moment the rules are too many, too fuzzy, or unknown — e.g. "is this email spam?", "is
this a cat?". Nobody can enumerate every rule for a cat.

**Machine learning flips the arrows:** `Input + Output → Rules`. You show the machine many
examples of inputs *paired with the correct answers*, and it *infers* the rule (a model)
that maps input → output. Then you apply that learned rule to new, unseen inputs.

> **One-line definition (Tom Mitchell, 1997):** A program learns from experience **E** with
> respect to task **T** and performance measure **P**, if its performance at T, measured by
> P, improves with E.
>
> Spam filter: **T** = flag spam, **E** = labelled emails you've seen, **P** = % correctly
> classified. More labelled emails → higher accuracy → it's "learning".

**Why ML instead of rules:**
- Problems where rules are unknown or too complex (vision, speech, language).
- Problems that *drift* over time (spam tactics change) — the model re-learns from new data
  instead of you rewriting rules forever.
- Problems needing personalization at scale (recommendations for millions of users).

**The catch:** ML trades *explicit logic* for *dependence on data*. No good data → no good
model. Garbage in, garbage out is not a slogan here, it's the dominant failure mode.

---

## 2. AI vs ML vs DL (the nesting dolls)

These are **nested subsets**, not synonyms:

- **Artificial Intelligence (AI)** — the broadest goal: make machines do things that would
  need human intelligence. Includes rule-based expert systems, search algorithms, planning,
  *and* ML. An `if/else` chess bot is AI without any ML.
- **Machine Learning (ML)** — the subset of AI where the system *learns from data* instead
  of being explicitly programmed. Linear regression, decision trees, SVMs, k-means.
- **Deep Learning (DL)** — the subset of ML that uses **multi-layer neural networks** to
  learn representations automatically from raw data. It shines on unstructured data (images,
  audio, text) and needs lots of data + compute.

```
┌───────────────────────────────── AI ─────────────────────────────────┐
│  rule-based systems, search, planning …                               │
│   ┌──────────────────────────── ML ────────────────────────────┐     │
│   │  regression, trees, SVM, k-means …                          │     │
│   │    ┌──────────────────── DL ────────────────────┐           │     │
│   │    │  CNNs, RNNs, Transformers …                 │           │     │
│   │    └─────────────────────────────────────────────┘           │     │
│   └──────────────────────────────────────────────────────────────┘     │
└────────────────────────────────────────────────────────────────────────┘
```

**Data Science** is an overlapping *practice* (extracting insight/decisions from data). It
uses ML heavily but also stats, visualization, and domain work. DS ≠ ML; they intersect.

---

## 3. Types of Machine Learning

The primary split is **by the kind of supervision signal** the data carries.

### 3.1 Supervised Learning
Data is **labelled**: every training example has features **X** *and* a known target **y**.
The model learns the mapping `X → y`. Two sub-flavours by the type of `y`:

- **Regression** — target is a *continuous number*. "Predict house price", "predict
  temperature". Output lives on a real-number line.
- **Classification** — target is a *category*. "Spam / not-spam", "cat / dog / horse".
  Output is a discrete class (binary or multi-class).

Mental test: *"Am I predicting how much / how many (regression) or which class (classification)?"*

### 3.2 Unsupervised Learning
Data has **no labels** — only **X**. The model finds *structure* on its own:
- **Clustering** — group similar points (customer segments, k-means, DBSCAN).
- **Dimensionality reduction** — compress many features into few while keeping signal (PCA).
- **Association rule mining** — "people who buy X also buy Y" (market-basket analysis).

You can't compute "accuracy" the usual way — there's no ground truth. Evaluation is
indirect (silhouette score, downstream usefulness, human inspection).

### 3.3 Semi-Supervised Learning
A **small labelled set + a large unlabelled set**. Labelling is expensive (a radiologist
tagging tumours), so you leverage cheap unlabelled data to improve a model trained on the
few labels. Sits between supervised and unsupervised. Real-world example: Google Photos
learning your "face groups" from a few tagged photos.

### 3.4 Reinforcement Learning (RL)
An **agent** takes **actions** in an **environment**, receives **rewards/penalties**, and
learns a **policy** that maximizes long-term reward through trial and error. No fixed
dataset — experience is *generated* by acting. Examples: AlphaGo, robotics, game-playing,
ad-bidding. Key vocabulary: state, action, reward, policy, exploration vs exploitation.

> **Summary table**
>
> | Type            | Data                    | Learns                 | Example            |
> |-----------------|-------------------------|------------------------|--------------------|
> | Supervised      | Labelled (X, y)         | X → y mapping          | Spam filter        |
> | Unsupervised    | Unlabelled (X)          | Hidden structure       | Customer segments  |
> | Semi-supervised | Few labels + many not   | X → y with less labels | Photo face groups  |
> | Reinforcement   | Generated by acting     | Reward-max policy      | Game-playing agent |

---

## 4. Batch (Offline) vs Online Learning

*How does the model consume data over time?*

**Batch / Offline learning:**
- Train once on the **entire dataset**, deploy the frozen model.
- To incorporate new data, you **retrain from scratch** on old + new data, then redeploy.
- Simple, stable, reproducible. Standard for most projects.
- Downsides: can't adapt instantly; retraining is compute-heavy; needs all data in memory
  (or careful chunking).

**Online / Incremental learning:**
- Model learns **one example (or mini-batch) at a time**, updating continuously as data
  streams in. `partial_fit` in scikit-learn.
- Great for: data streams, systems that must adapt fast (stock prices, live traffic),
  datasets too big to fit in memory (**out-of-core** learning).
- **Learning rate** controls how fast it adapts. Too high → forgets the past, chases noise
  (catastrophic). Too low → adapts too slowly.
- **Danger:** if bad data streams in, performance degrades live. Needs monitoring + the
  ability to roll back / pause learning.

> Offline vs online is about *when/how you train*, not about *where the model runs*. An
> offline-trained model can still serve real-time predictions online — those are different
> axes people constantly confuse.

---

## 5. Instance-Based vs Model-Based Learning

*How does the model generalize to new points?*

**Instance-based ("lazy"):**
- **Memorize the training examples**, and at prediction time compare the new point to stored
  ones using a similarity/distance measure.
- Classic: **k-Nearest Neighbours (k-NN)**. No real "training" — just store data; all the
  work happens at query time.
- Pros: simple, adapts to weird decision boundaries. Cons: slow at prediction, stores all
  data, suffers with high dimensions (curse of dimensionality).

**Model-based ("eager"):**
- **Build a model** (a set of parameters, e.g. weights of a line) that *summarizes* the
  training data, then use those parameters to predict — the raw data can be thrown away.
- Classic: **linear/logistic regression, neural nets**. Training finds parameters that
  minimize a cost function; prediction is a quick formula evaluation.
- Pros: fast predictions, compact. Cons: assumes a model form that may not fit reality.

---

## 6. Challenges in Machine Learning

The things that actually sink projects:

1. **Not enough data.** Most algorithms need a lot; complex problems need more. Small data
   → high variance, unreliable models.
2. **Non-representative / sampling bias.** If training data doesn't reflect production data,
   the model is confidently wrong. (Famous: polling only landline users.)
3. **Poor-quality data.** Missing values, outliers, errors, noise → wasted effort. Data
   cleaning is typically the biggest time sink (see the next topic on preprocessing).
4. **Irrelevant features.** "Garbage features in, garbage out." Feature selection /
   engineering matters more than the fancy algorithm.
5. **Overfitting** — model memorizes training data (incl. noise) and fails on new data.
   Low train error, high test error. Symptom of too-complex model / too-little data. Fixes:
   simpler model, regularization, more data, cross-validation.
6. **Underfitting** — model too simple to capture the pattern. High error *everywhere*.
   Fixes: more complex model, better features, less regularization.
7. **Data & concept drift** — the world changes after deployment; yesterday's model rots.
   Needs monitoring and retraining.

> **Overfitting vs underfitting is *the* central tension of ML** — you'll meet it again as
> the **bias–variance trade-off** in the Regression topic. Bias = error from wrong
> assumptions (underfit). Variance = error from sensitivity to the training set (overfit).

---

## 7. Applications of Machine Learning (grounding)

- **Vision:** face unlock, medical imaging, self-driving perception, defect detection.
- **NLP:** translation, spam filters, chatbots, sentiment analysis, autocomplete.
- **Recommenders:** Netflix, YouTube, Amazon, Spotify.
- **Finance:** fraud detection, credit scoring, algorithmic trading.
- **Healthcare:** disease prediction, drug discovery, readmission risk.
- **Ops/IoT:** predictive maintenance, demand forecasting, anomaly detection.

The point: ML is a *tool for pattern-heavy, rule-scarce* problems — recognize that shape.

---

## 8. The Machine Learning Development Life Cycle (MLDLC)

The end-to-end process of a real ML project. It is **iterative**, not linear — you loop back
constantly.

1. **Frame the problem.** What are we predicting? Is it supervised/unsupervised? Regression
   or classification? What's the business metric (money, clicks, safety) vs the ML metric
   (accuracy, RMSE)? Getting this wrong wastes everything downstream. (More in §10.)
2. **Gather data.** APIs, databases (SQL), web scraping, CSV/JSON files, sensors. Assemble a
   dataset that *represents production*.
3. **Data preprocessing.** Clean it: handle missing values, remove duplicates/outliers,
   scale/encode. (Entire next topic.)
4. **Exploratory Data Analysis (EDA).** Understand distributions, relationships,
   correlations, imbalance. Univariate/bivariate/multivariate analysis, visualization. This
   is where you *build intuition* and catch problems.
5. **Feature engineering & selection.** Create/transform/pick the features that carry
   signal. Often the highest-leverage step.
6. **Model training, evaluation & selection.** Try algorithms, tune hyperparameters,
   evaluate with proper validation (train/test split, cross-validation), compare.
7. **Model deployment.** Ship it (API/app/batch job) so it actually makes predictions in
   production. (This is the whole MLOps track in your app.)
8. **Testing & monitoring / optimize.** Watch live performance, detect drift, retrain,
   improve. The loop never truly ends.

> Rule of thumb everyone learns the hard way: **~70–80% of effort is steps 2–5** (data,
> cleaning, EDA, features). Modeling is the glamorous minority.

---

## 9. Data Science Job Roles (who does what)

- **Data Analyst** — describes what happened. SQL, dashboards, reporting, basic stats.
  Answers "what are last quarter's trends?".
- **Data Engineer** — builds and maintains the **data pipelines & infrastructure** (ETL,
  warehouses, streaming). Makes clean data *available* at scale. Heavy software engineering.
- **Data Scientist** — asks *why* and *what will happen*: statistical modeling, ML,
  experimentation, communicating insight. Broad: stats + ML + domain + storytelling.
- **ML Engineer** — productionizes models: scalable training, deployment, serving,
  monitoring (overlaps MLOps). Strongest software-engineering slant of the four.

Reality: titles blur by company. Small startup = you do all four. Big tech = specialized.

---

## 10. How to Frame an ML Problem (the step people skip)

Before touching data, answer:

- **What exactly is predicted, and is ML even needed?** If simple rules suffice, use rules.
- **Supervised or unsupervised?** Is there a label? Can you *get* labels affordably?
- **Regression or classification?** Continuous number vs category.
- **What's the business objective vs the ML metric?** Optimizing accuracy while the business
  needs *recall on fraud* is a classic mismatch. Define the metric that reflects real cost.
- **What data exists, and does it represent production?** Sources, volume, freshness, bias.
- **What's the baseline?** A dumb baseline (predict the mean / most-common class / a simple
  heuristic). If your fancy model can't beat it, you've learned something important.
- **Cost of errors:** are false positives or false negatives worse? (Cancer screening vs
  spam are opposite.) This shapes the metric and the threshold.

> A well-framed problem is half-solved. A badly framed one produces a technically-correct
> model that's useless.

---

## 11. Core Vocabulary (locks in the rest of the track)

- **Feature (X):** an input variable/column. Also "predictor", "independent variable",
  "attribute".
- **Target / Label (y):** the thing you predict. Also "dependent variable", "output".
- **Instance / Sample / Example / Row:** one data point (one row of features + its label).
- **Model:** the learned mapping from X to y (parameters + form).
- **Training:** the process of fitting the model to data (finding good parameters).
- **Inference / Prediction:** using the trained model on new inputs.
- **Parameters:** learned *from data* (e.g. weights of a line). Set by training.
- **Hyperparameters:** set *by you before training* (e.g. k in k-NN, learning rate, tree
  depth). Tuned via validation, not learned by the model.
- **Training / Validation / Test sets:** train = fit; validation = tune hyperparameters &
  compare models; test = final unbiased estimate of generalization (touched *once*).
- **Generalization:** performance on *unseen* data — the only thing that actually matters.
- **Cost / Loss function:** a number measuring how wrong the model is; training minimizes it.

### Tensors (you'll hear this constantly in DL)
A **tensor** is just an n-dimensional array — the generalization of scalars/vectors/matrices.
- **0-D** = scalar (`5`)
- **1-D** = vector (`[1,2,3]`) — e.g. one sample's features
- **2-D** = matrix (rows × cols) — e.g. a whole tabular dataset (samples × features)
- **3-D** = e.g. a colour image (height × width × channels)
- **4-D** = a batch of images (batch × H × W × channels)
Everything in ML/DL is ultimately tensor math. "Shape" = the size along each dimension.

---

## 12. Tooling & Environment (so you can actually run things)

- **Anaconda** — a Python distribution bundling Python + data-science libraries
  (NumPy, pandas, scikit-learn, Jupyter) + the `conda` environment manager. Easiest local
  setup for beginners.
- **Jupyter Notebook** — interactive cells mixing code, output, plots, and notes. The
  standard for exploration and learning (run code piece-by-piece, see results inline).
- **Google Colab** — Jupyter in the cloud, **free GPUs/TPUs**, nothing to install. Ideal
  when your laptop is weak or you need a GPU for DL. Just needs a browser + Google account.
- **The core library stack you'll live in:**
  - **NumPy** — fast numerical arrays / tensor math.
  - **pandas** — tabular data (DataFrames): load, clean, transform.
  - **Matplotlib / Seaborn** — plotting & visualization.
  - **scikit-learn** — the classical-ML workhorse: models, preprocessing, evaluation, all
    with one consistent `fit` / `predict` API.

```python
# The scikit-learn pattern you'll repeat forever:
from sklearn.linear_model import LinearRegression
model = LinearRegression()     # 1. pick a model
model.fit(X_train, y_train)    # 2. train (learn parameters)
preds = model.predict(X_test)  # 3. predict on new data
# 4. evaluate preds vs y_test with a metric
```

---

## 13. End-to-End Toy Project (how the pieces connect)

A minimal supervised project, start to finish:

1. **Frame:** predict house price from size (regression, supervised).
2. **Get data:** load a CSV into a pandas DataFrame.
3. **Preprocess:** handle missing values, maybe scale features.
4. **EDA:** scatter-plot size vs price, check correlation.
5. **Split:** `train_test_split` → train + test.
6. **Train:** `LinearRegression().fit(X_train, y_train)`.
7. **Evaluate:** predict on test, compute error (e.g. RMSE), compare to a baseline (predict
   the mean price).
8. **Iterate:** add features, try another model, tune, repeat.
9. **Deploy (later):** wrap in an API so an app can query it.

This skeleton — frame → data → clean → EDA → split → train → evaluate → iterate — is the
same for almost every project in this track. Everything after here is *filling in each box
with more powerful tools.*

---

## 14. Key Takeaways

- ML learns rules *from data* instead of you hand-coding them; it's for pattern-heavy,
  rule-scarce, changing problems.
- AI ⊃ ML ⊃ DL. Know exactly which layer a technique lives in.
- Classify any problem along the axes: **supervised/unsupervised/RL**, **regression/
  classification**, **batch/online**, **instance/model-based**.
- The eternal enemy is **overfitting vs underfitting** (bias–variance) — every later topic
  is partly about managing it.
- Real projects are **mostly data work** (MLDLC steps 2–5); framing the problem correctly is
  the highest-leverage step of all.
- Get comfortable in **Colab/Jupyter + NumPy/pandas/sklearn** — that's your workbench for the
  rest of the track.

---

## 15. Interview Questions & Exercises

**Conceptual:**
1. Define ML in Mitchell's T/E/P terms for a fraud-detection system.
2. Give an example of AI that is *not* ML. Why isn't it ML?
3. You have 10M product images and want to group visually-similar ones — supervised or
   unsupervised? Which task?
4. Difference between a parameter and a hyperparameter? Give two of each for linear regression.
5. Why is the *test set* touched only once? What goes wrong if you tune on it?
6. Explain overfitting to a non-technical manager in two sentences.
7. Batch vs online learning — when would online be mandatory, not optional?
8. Instance-based vs model-based: which stores the training data at prediction time, and why
   does that hurt in high dimensions?

**Applied / exercise:**
- Take any Kaggle tabular dataset. Write down: the task type, the target, 3 candidate
  features, a dumb baseline, and the metric that reflects the real objective — *before*
  modeling.
- Load a CSV in pandas, do `train_test_split`, fit a `LinearRegression`, and beat a
  "predict-the-mean" baseline on RMSE. If you can't, diagnose why.

**Gotcha checks:**
- "My model has 99% accuracy!" — on what data, and what's the class balance? (99% accuracy
  is trivial if 99% of emails are not-spam.)
- "It works great in the notebook." — is the test data representative of production?

---

### Where this leads next
→ **02 · Data Preprocessing** — the unglamorous, decisive work of turning messy raw data into
something a model can actually learn from.

# 05 · Clustering, SVM & k-NN

> **Read top to bottom.** Two threads here. **Part A** is *unsupervised* clustering — finding
> natural groups when you have **no labels** (k-means, hierarchical, DBSCAN). **Part B** is two
> powerful *supervised* companions: **SVM** (a smart boundary-drawer) and **k-NN** (the "ask your
> neighbours" method). Everything explained plainly with analogies.

---

# PART A — Clustering (grouping without answers)

**Clustering** = automatically sorting your data into groups where members of a group are similar to
each other and different from other groups. There are **no labels** — the algorithm discovers the
groups itself. (Remember the "sort the box of LEGO with no instructions" analogy from topic 01.)

Real uses: grouping customers into segments for marketing, grouping news articles by topic, spotting
anomalies (things that don't fit any group), compressing images.

---

## 1. k-Means Clustering (the most popular one)

### 1.1 The idea
You tell it how many groups you want (`k`), and it finds `k` "centers" and assigns each point to its
nearest center. Think of it as **placing `k` magnets and letting each data point stick to the closest
one**, then repeatedly repositioning the magnets to sit in the middle of their stuck points.

Its goal, stated precisely: put points into `k` clusters so that each point is as close as possible to
its cluster's center. (The "cost" it minimizes is the total squared distance from points to their
centers, called **inertia**.)

### 1.2 How it runs (step by step)
1. **Pick `k` starting centers** (e.g. randomly).
2. **Assign** each point to its nearest center.
3. **Move** each center to the average position of the points assigned to it.
4. **Repeat** steps 2–3 until the centers stop moving. Done.

### 1.3 The practical stuff you must know
- **How do you choose `k`?** You have to pick it, which is tricky. Two helpers:
  - **Elbow method** — run k-means for `k = 1, 2, 3...`, plot the inertia (total tightness) for each,
    and look for the "elbow" where the curve stops dropping sharply. That bend is a good `k`.
  - **Silhouette score** — measures how well-separated the clusters are (from −1 to 1; higher is
    better). Pick the `k` with the highest score.
- **Bad starting positions** can give bad results. The fix, **k-means++**, spreads the initial centers
  out smartly. (It's scikit-learn's default — just leave it on.)
- **You must scale your features first** (it uses distances — see topic 02).
- **Its weakness:** k-means assumes clusters are round-ish blobs of similar size. It **fails** on
  stretched, weird, or intertwined shapes, and it gets confused by outliers (they drag centers
  around).

---

## 2. Hierarchical Clustering (building a family tree of groups)

Instead of picking `k` upfront, this builds a **tree** of clusters:
1. Start with every point as its own tiny cluster.
2. Repeatedly **merge the two closest clusters.**
3. Keep going until everything is one big cluster.

The result is a tree diagram called a **dendrogram.** The beauty: you can **"cut" the tree at any
height afterward** to get however many clusters you want — so you decide `k` *after* seeing the
structure, not before.

- **"Closest" can be defined a few ways (linkage):** by the nearest pair of points (single), the
  farthest pair (complete), the average distance (average), or the merge that keeps clusters tightest
  (**Ward** — the most popular).
- **Downside:** it's slow on big datasets. Best for smaller data where you want to *see* the structure.

---

## 3. DBSCAN (finding dense blobs and outliers)

DBSCAN groups points by **density** — clusters are crowded regions separated by empty regions. You give
it two settings: **`eps`** (how close counts as "neighbours") and **`min_samples`** (how many neighbours
make a "crowd").

It labels every point as one of three types:
- **Core point** — sits in a crowded area (has `min_samples` neighbours within `eps`).
- **Border point** — on the edge of a crowd (near a core point but not crowded itself).
- **Noise / outlier** — out in the empty space, belonging to no cluster.

**Why it's great:**
- Finds **weirdly-shaped clusters** (crescents, rings) that k-means can't.
- **Figures out the number of clusters by itself** (no `k` needed).
- **Automatically labels outliers** — hugely useful for anomaly detection.

**Its weakness:** struggles when different clusters have very different densities, and it's sensitive to
those two settings. (Still needs scaling.)

> **Which clustering method?** k-means = fast, for round blobs, when you roughly know `k`. Hierarchical
> = small data, want to see the tree and decide `k` later. DBSCAN = weird shapes, outliers present,
> unknown number of clusters.

---

# PART B — Two supervised companions

## 4. Support Vector Machines (SVM)

SVM is a **classifier** (has labels — supervised). Its clever idea: don't just draw *any* boundary
between two classes — draw the one with the **widest possible gap** on either side.

### 4.1 The "widest street" idea
Imagine separating two groups of dots with a road. Lots of roads would separate them, but SVM finds
the road with the **widest margins** — the most breathing room between the road's edges and the nearest
dots of each class. A wider gap means the boundary is more robust and generalizes better to new data.

- The **margin** is that gap (the width of the street).
- The nearest points that touch the edges of the street are the **support vectors** — and they're the
  *only* points that matter. Move any other point and the boundary doesn't change. (That's why it's
  called a *support vector* machine.)

### 4.2 Hard margin vs soft margin (dealing with messy data)
- **Hard margin** — demands a perfect separation with no points inside the street. Only works if the
  data is perfectly separable (rare and fragile).
- **Soft margin** — the realistic version: allows a few points to sit inside the street or on the wrong
  side, controlled by a setting **`C`:**
  - **small `C`** → tolerant of violations → wider street → simpler model (more regularization).
  - **large `C`** → strict about violations → narrower street → risks overfitting.

(The "loss function" behind soft-margin SVM is called **hinge loss** — it charges nothing for points
safely outside the street and charges more the deeper a point intrudes.)

### 4.3 The kernel trick (drawing curved boundaries)
What if the two classes can't be separated by a straight line at all? SVM's magic move: imagine
**lifting the data into a higher dimension** where it *can* be separated by a flat boundary, then the
boundary looks curved back in the original space.

Here's the clever part — the "trick": SVM never actually computes those extra dimensions (which could be
infinite and impossible). A **kernel** is a shortcut that gets the same result *as if* it had, but
cheaply. Common kernels:
- **Linear** — plain straight boundary.
- **RBF (Gaussian)** — the popular default, handles complex curved boundaries. It has a setting **`γ`
  (gamma)**: large `γ` → very wiggly boundary (can overfit), small `γ` → smooth boundary.

**Key settings:** `C` (how strict) and `γ` (boundary wiggliness, for RBF). SVMs need **scaled features**
and get slow on very large datasets.

---

## 5. k-Nearest Neighbours (k-NN)

The simplest classifier there is — and the classic **"lazy" / instance-based** learner from topic 01.

### 5.1 The idea
"You are the average of your neighbours." To classify a new point, k-NN looks at the **`k` closest
training points** and takes a **majority vote** of their labels. That's it — no training, it just
memorizes the data and looks stuff up at prediction time.

Example (`k = 5`): a new email's 5 most-similar past emails were spam, spam, spam, not-spam, spam →
majority is spam → predict spam.

(For *regression*, k-NN instead **averages** the neighbours' numbers.)

### 5.2 Choosing `k`
- **Small `k`** (like 1) → very sensitive to noise, jagged boundary, easily fooled by one weird
  neighbour (**overfitting / high variance**).
- **Large `k`** → smoother, steadier boundary, but can blur real distinctions (**underfitting / high
  bias**).
- Use an **odd `k`** for binary problems to avoid tie votes; pick the best `k` with cross-validation
  (topic 07).

### 5.3 What to watch out for
- **Scale your features** (it's all about distance).
- **Slow at prediction time** — it compares the new point to *every* stored point.
- **The "curse of dimensionality"** — in datasets with *lots* of features, all points end up roughly
  equally far apart, so "nearest neighbour" loses meaning and k-NN degrades. Reduce dimensions first
  (topic 06) if you have many features.

---

## 6. Code

```python
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

Xs = StandardScaler().fit_transform(X)   # scale first for ALL distance-based methods

# --- Clustering (unsupervised: no y) ---
km = KMeans(n_clusters=4, init='k-means++', n_init=10, random_state=42).fit(Xs)
print('silhouette:', silhouette_score(Xs, km.labels_))
db = DBSCAN(eps=0.5, min_samples=5).fit(Xs)      # label -1 means "outlier"

# --- Supervised (need labels y, and scaled X) ---
svm = SVC(kernel='rbf', C=1.0, gamma='scale').fit(X_tr, y_tr)
knn = KNeighborsClassifier(n_neighbors=5).fit(X_tr, y_tr)
```

---

## 7. Key Takeaways

- **Clustering** finds natural groups with **no labels.** **k-means** (fast, round blobs, needs `k`
  + scaling; use elbow/silhouette to choose `k`), **hierarchical** (builds a tree/dendrogram, decide
  `k` after, best for small data), **DBSCAN** (density-based: handles weird shapes, finds outliers,
  no `k` needed).
- Evaluate clusters with **inertia/elbow** and **silhouette** (there's no answer key to score against).
- **SVM** draws the boundary with the **widest margin**; **`C`** trades strictness for simplicity; the
  **kernel trick** (RBF, `γ`) buys curved boundaries cheaply. Scale features.
- **k-NN** = "ask your `k` nearest neighbours and vote." Lazy, simple, but scale features, tune `k`,
  and beware the **curse of dimensionality**.

---

## 8. Check Your Understanding

1. Describe the 4 steps of k-means using the "magnets" analogy.
2. How do the elbow method and silhouette score help you choose `k`?
3. Give a cluster shape where k-means fails but DBSCAN succeeds. Why?
4. What are core, border, and noise points in DBSCAN? What do `eps` and `min_samples` control?
5. What is the "margin" in an SVM, and what are support vectors? Why prefer the widest margin?
6. What does the `C` setting trade off in a soft-margin SVM?
7. Explain the kernel trick in plain English. Why is it called a "trick" — what does it avoid doing?
8. Why is k-NN called "lazy"? What happens with a very small `k` vs a very large `k`?
9. Why does k-NN break down when you have hundreds of features?

**Try it hands-on:**
- Run k-means on the "two moons" dataset and watch it fail (it cuts the moons wrong); then run DBSCAN
  and watch it nail the crescent shapes.
- Plot inertia vs `k` (elbow) and silhouette vs `k` for a real dataset; see if they agree.
- Train an RBF SVM and grid-search `C` and `γ`; visualize the boundary going from smooth (small γ) to
  overfit-wiggly (large γ).

---

### What's next
→ **06 · Dimensionality Reduction** — the cure for that "curse of dimensionality" we just met: PCA, a
way to shrink many features into a few while keeping the important information.

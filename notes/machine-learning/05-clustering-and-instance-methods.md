# 05 · Clustering, SVM & k-NN

> Track: Machine Learning · Maps to the "Clustering Algorithms" section (which also bundles
> **SVM** and **k-NN**). Two threads here: **unsupervised clustering** (k-means, hierarchical,
> DBSCAN) and two powerful **supervised** companions (SVM with its margin/kernel math, and the
> lazy learner k-NN).

---

# PART A — Clustering (unsupervised)

Group samples so that points in a cluster are similar and points across clusters are
different. **No labels.** Uses: customer segmentation, anomaly detection, image compression,
document grouping.

## 1. k-Means

### 1.1 The objective
Partition `n` points into `k` clusters, minimizing **within-cluster sum of squares (inertia)**:
$$J = \sum_{i=1}^{k}\sum_{x \in C_i} \lVert x - \mu_i \rVert^2$$
where `μᵢ` is the centroid (mean) of cluster `Cᵢ`.

### 1.2 Lloyd's algorithm (how it runs)
1. **Init** — pick `k` initial centroids.
2. **Assign** — assign each point to its nearest centroid (Euclidean).
3. **Update** — recompute each centroid as the mean of its assigned points.
4. **Repeat** 2–3 until assignments stop changing (convergence).

It's coordinate descent on `J` → converges, but only to a **local** minimum (result depends on
init).

### 1.3 Practical issues & fixes
- **Choosing k** — you must specify it. Tools:
  - **Elbow method** — plot inertia vs `k`; pick the "elbow" where the drop flattens.
  - **Silhouette score** — measures how well-separated clusters are (∈ [−1, 1], higher =
    better); pick `k` maximizing it.
- **Bad initialization** → poor local minimum. **k-means++** seeds centroids spread apart
  (scikit-learn default) → far more reliable.
- **Must scale features** (Euclidean distance is scale-sensitive).
- **Assumes spherical, similar-size clusters** → fails on elongated / varied-density / non-
  convex shapes.
- Sensitive to outliers (they drag centroids).

---

## 2. Hierarchical (Agglomerative) Clustering

Build a tree of clusters bottom-up:
1. Start with each point as its own cluster.
2. Repeatedly **merge the two closest clusters**.
3. Continue until one cluster remains → produces a **dendrogram**.

**Cut the dendrogram** at a chosen height to get `k` clusters — you can decide `k` *after*
seeing the structure (advantage over k-means).

**Linkage** (how "distance between clusters" is defined) changes results:
- **Single** — min pairwise distance (can "chain").
- **Complete** — max pairwise distance (compact clusters).
- **Average** — mean pairwise distance.
- **Ward** — merge that minimizes total within-cluster variance (most common; k-means-like).

Cost is O(n²)–O(n³) → doesn't scale to huge datasets. No need to pre-specify `k`; deterministic.

---

## 3. DBSCAN (density-based)

Clusters = **dense regions** separated by sparse regions. Two hyperparameters: **`eps`**
(neighborhood radius) and **`min_samples`** (density threshold).

Point types:
- **Core point** — has ≥ `min_samples` points within `eps`.
- **Border point** — within `eps` of a core point but not itself core.
- **Noise** — neither → labeled an **outlier**.

Clusters grow by connecting core points and their neighborhoods.

**Strengths:** finds **arbitrary-shaped** clusters, **auto-detects the number of clusters**,
and **labels outliers** natively. **Weaknesses:** struggles with **varying density**, and is
sensitive to `eps`/`min_samples` (tune via a k-distance plot). Still needs scaling.

> **When to use which:** k-means = fast, spherical, known-ish k. Hierarchical = want the tree /
> small data / decide k later. DBSCAN = weird shapes, outliers, unknown k, roughly uniform density.

---

# PART B — Supervised companions

## 4. Support Vector Machines (SVM)

A classifier that finds the **decision boundary (hyperplane) with the maximum margin** — the
widest possible "street" between classes. Wider margin → better generalization.

### 4.1 The margin
For a hyperplane `w·x + b = 0`, the **margin** is the distance to the nearest points from each
class. Those nearest points are the **support vectors** — the only points that matter; move any
other point and the boundary doesn't change.

**Hard-margin SVM** (linearly separable): maximize the margin `2/‖w‖` subject to every point
being correctly classified with room to spare:
$$\min_{w,b}\ \tfrac{1}{2}\lVert w \rVert^2 \quad\text{s.t.}\quad y_i(w^\top x_i + b) \ge 1\ \ \forall i$$
Maximizing margin ⇔ minimizing `‖w‖`.

### 4.2 Soft-margin SVM (real, noisy data)
Allow some violations via slack variables `ξᵢ` and a penalty **`C`**:
$$\min_{w,b,\xi}\ \tfrac{1}{2}\lVert w \rVert^2 + C\sum_i \xi_i \quad\text{s.t.}\quad y_i(w^\top x_i + b) \ge 1 - \xi_i,\ \ \xi_i \ge 0$$
- **`C` small** → wider margin, more violations tolerated (more regularization, more bias).
- **`C` large** → fewer violations, narrower margin (risk of overfitting).

### 4.3 Hinge loss (the equivalent unconstrained view)
$$J = \tfrac{1}{2}\lVert w \rVert^2 + C\sum_i \max\big(0,\ 1 - y_i(w^\top x_i + b)\big)$$
`max(0, 1 − y·f(x))` = 0 if a point is correctly classified beyond the margin, else grows
linearly. This is what "hinge loss" means — the SVM's loss function.

### 4.4 The kernel trick (non-linear boundaries)
Some data isn't linearly separable. Map it to a higher-dimensional space where it *is*, via
`φ(x)`. The magic: the SVM's **dual formulation** only ever needs **dot products** `φ(xᵢ)·φ(xⱼ)`,
which a **kernel** `K(xᵢ, xⱼ)` computes **without ever building `φ` explicitly** — the "trick".

Common kernels:
- **Linear** — `K = xᵢ·xⱼ` (no mapping).
- **Polynomial** — `K = (γ xᵢ·xⱼ + r)^d`.
- **RBF / Gaussian** — `K = exp(−γ‖xᵢ − xⱼ‖²)` — the default; maps to *infinite* dimensions;
  `γ` controls reach (large γ → wiggly/overfit, small γ → smooth).

Key hyperparameters: **`C`** (regularization) and **`γ`** (kernel width, for RBF). SVMs need
**scaled features** and don't scale well to very large `n` (training is roughly O(n²)–O(n³)).

---

## 5. k-Nearest Neighbours (k-NN)

The archetypal **instance-based / lazy** learner. No training — just store the data.

**Predict:** for a new point, find the **k closest training points** (by Euclidean/Manhattan
distance) and:
- **Classification** → majority vote of their labels.
- **Regression** → average of their values.

**Choosing k:**
- small `k` → low bias, high variance (noisy, jagged boundary; `k=1` memorizes).
- large `k` → smoother boundary, higher bias (can wash out real structure).
- odd `k` avoids ties in binary classification; tune via cross-validation.

**Must-knows:**
- **Scale features** (distance is scale-sensitive).
- **Curse of dimensionality** — in high dimensions everything is roughly equidistant, so
  "nearest" loses meaning → k-NN degrades. Reduce dimensions first (topic 06).
- Prediction is **slow** (compares against all training points; speed up with KD-trees/ball-trees).
- Simple, no assumptions about data shape, naturally multi-class.

---

## 6. Minimal code

```python
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

Xs = StandardScaler().fit_transform(X)          # scale for all distance-based methods

km = KMeans(n_clusters=4, init='k-means++', n_init=10, random_state=42).fit(Xs)
print('inertia:', km.inertia_, 'silhouette:', silhouette_score(Xs, km.labels_))

db = DBSCAN(eps=0.5, min_samples=5).fit(Xs)     # -1 labels = outliers

svm = SVC(kernel='rbf', C=1.0, gamma='scale').fit(X_tr, y_tr)   # scale X_tr/X_te too
knn = KNeighborsClassifier(n_neighbors=5).fit(X_tr, y_tr)
```

---

## 7. Key Takeaways

- **Clustering** finds structure without labels. **k-means** (fast, spherical, needs `k` +
  scaling + k-means++), **hierarchical** (dendrogram, decide `k` after, small data),
  **DBSCAN** (arbitrary shapes, outliers, no `k`, struggles with varying density).
- Evaluate clusters with **inertia/elbow** and **silhouette** (no ground truth to score against).
- **SVM** maximizes the **margin**; **soft margin (`C`)** tolerates noise via **hinge loss**;
  the **kernel trick** (RBF, `γ`) buys non-linear boundaries by computing dot products in a
  high-D space implicitly. Scale features.
- **k-NN** is lazy: store data, predict by nearest neighbours. Scale features, choose `k` by CV,
  beware the **curse of dimensionality**.

---

## 8. Interview Questions & Exercises

**Conceptual / math:**
1. Write k-means's objective and its 4-step algorithm. Why can it land in a bad solution, and
   how does k-means++ help?
2. Elbow vs silhouette for choosing `k` — how does each work?
3. When does k-means fail, and would DBSCAN or hierarchical do better? Give a shape example.
4. What are core / border / noise points in DBSCAN? What do `eps` and `min_samples` control?
5. What is the SVM margin, and what are support vectors? Why maximize the margin?
6. Hard vs soft margin — what does `C` trade off? Write the hinge loss.
7. Explain the kernel trick. Why is it a "trick" (what do we avoid computing)? What does `γ`
   do in the RBF kernel?
8. Why is k-NN called "lazy"? How do small vs large `k` sit on the bias–variance spectrum?
9. Why does k-NN break in high dimensions?

**Applied / exercise:**
- Run k-means on the two-moons and blobs datasets; show it succeeds on blobs and fails on
  moons, then show DBSCAN succeeds on moons.
- Plot inertia and silhouette vs `k` for a real dataset and reconcile the two suggestions.
- Train an RBF SVM; grid-search `C` × `γ` and visualize how the decision boundary changes
  from smooth (small γ) to wiggly/overfit (large γ).
- Sweep `k` in k-NN and plot train vs validation accuracy to see the bias–variance shift.

**Gotcha checks:**
- "k-means gave different clusters each run." → local minima / init; use k-means++, `n_init>1`.
- "I clustered without scaling." → the largest-range feature dominates distance.
- "My RBF SVM overfits." → `γ` too large and/or `C` too large; regularize.

---

### Where this leads next
→ **06 · Dimensionality Reduction** — fighting the curse of dimensionality itself: PCA (with its
covariance/eigenvector derivation) to compress features while keeping the signal.

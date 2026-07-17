# 06 · Dimensionality Reduction

> Track: Machine Learning · Maps to the "Dimensionality Reduction" section.
> Fewer features, same signal. The star is **PCA** — worth deriving properly because its
> covariance/eigenvector machinery reappears everywhere.

---

## 1. The Curse of Dimensionality (why we bother)

As the number of features `d` grows:
- **Data gets sparse.** To keep the same density, required samples grow *exponentially* in `d`.
  Fixed data in high-D → mostly empty space.
- **Distances lose meaning.** In high dimensions the nearest and farthest points become nearly
  equidistant → k-NN, k-means, SVM-RBF (all distance-based) degrade.
- **Overfitting risk rises** — more features = more parameters = more ways to memorize noise.
- **Compute & storage** blow up; visualization beyond 3-D is impossible.

**Dimensionality reduction** counters this by projecting data into fewer dimensions while
keeping as much structure/variance as possible. Two families:
- **Feature selection** — *keep* a subset of original features (topic 08).
- **Feature extraction** — *construct* new features that are combinations of the originals (PCA).

---

## 2. PCA — Principal Component Analysis

**Goal:** find a new set of axes (**principal components**) — orthogonal directions along which
the data **varies the most** — and project onto the top few. It's an unsupervised, linear
technique.

### 2.1 Intuition
Imagine a 2-D cloud shaped like a tilted cigar. Most of the spread is along the cigar's long
axis; little is across it. PCA rotates the axes to align with those directions of maximum
spread. Keeping only the long axis (1-D) loses almost nothing. Generalize to `d` → `k`.

Two equivalent framings:
- **Maximize variance** of the projected data (keep the most spread).
- **Minimize reconstruction error** (the squared distance from points to their projection).
Both give the same answer.

### 2.2 The math (derivation)
Let `X` be **centered** (subtract each feature's mean — essential). Project onto a unit
direction `w` (`‖w‖=1`): the projection of `xᵢ` is the scalar `wᵀxᵢ`. The **variance** of the
projections is:
$$\text{Var} = \frac{1}{n}\sum_i (w^\top x_i)^2 = w^\top \Big(\underbrace{\tfrac{1}{n}X^\top X}_{\Sigma}\Big) w = w^\top \Sigma w$$
where **Σ** is the **covariance matrix** of the features (`d×d`, symmetric).

Maximize `wᵀΣw` subject to `‖w‖² = 1`. Lagrangian:
$$L = w^\top \Sigma w - \lambda(w^\top w - 1) \;\Rightarrow\; \frac{\partial L}{\partial w} = 2\Sigma w - 2\lambda w = 0 \;\Rightarrow\; \boxed{\Sigma w = \lambda w}$$
That's the **eigenvector equation**. So:
- The **principal components are the eigenvectors of the covariance matrix Σ**.
- The **variance captured by each PC is its eigenvalue λ**.
- The **1st PC** = eigenvector with the largest eigenvalue (direction of most variance); the
  **2nd PC** = next-largest, and it's automatically **orthogonal** to the first (Σ is
  symmetric → eigenvectors are orthogonal); and so on.

### 2.3 The algorithm (steps)
1. **Standardize** the data (center to mean 0; usually scale to unit variance too — see §2.5).
2. Compute the **covariance matrix** Σ (or use the SVD of X directly — more numerically stable).
3. Compute its **eigenvectors & eigenvalues** (`Σ = VΛVᵀ`).
4. **Sort** eigenvectors by eigenvalue descending.
5. **Pick top `k`** eigenvectors → projection matrix `W` (`d×k`).
6. **Project:** `X_reduced = X·W` (`n×k`).

> In practice scikit-learn's `PCA` uses **SVD** of `X` (`X = UΣVᵀ`) rather than eigen-decomposing
> the covariance matrix — same result, better numerics.

### 2.4 How many components (`k`)?
- **Explained variance ratio** — each PC's `λᵢ / Σλ` = fraction of total variance it captures.
- **Cumulative explained variance** — plot it vs number of components; keep enough PCs to reach
  a target (e.g. **95%** of variance). This is the standard rule.
- **Scree plot** — eigenvalues vs component index; look for the "elbow".

### 2.5 Practical notes & gotchas
- **Standardization matters.** PCA chases variance, so a feature measured in large units (e.g.
  salary in ₹) would dominate purely because of scale. Scale first (unless features are already
  comparable).
- **PCs are not interpretable** — each is a linear mix of all original features; you trade
  meaning for compactness.
- **Linear only** — PCA can't capture non-linear manifolds. For those use **Kernel PCA**, or
  **t-SNE / UMAP** (below).
- **Uses:** speed up training, denoise, fight the curse of dimensionality, **visualize** high-D
  data in 2-D/3-D, decorrelate features.
- **Don't** blindly PCA before every model — trees don't need it, and you can lose signal that
  had low variance but high predictive value (PCA is unsupervised — it ignores `y`).

---

## 3. Non-linear / visualization methods (brief)

- **t-SNE** — non-linear, excels at **visualizing** clusters in 2-D by preserving *local*
  neighborhoods. Great pictures, but: not for feature engineering (no reusable transform on new
  data in the standard form), distances/cluster sizes between clusters aren't meaningful, and
  it's sensitive to `perplexity`.
- **UMAP** — like t-SNE but faster, better preserves *global* structure, and can transform new
  data. Increasingly the default for high-D visualization.
- **LDA (Linear Discriminant Analysis)** — a *supervised* cousin of PCA: finds axes that
  maximize **class separation** (uses `y`), not just variance. Good when you have labels and
  want discriminative low-D features.

---

## 4. Minimal code

```python
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
import numpy as np

Xs = StandardScaler().fit_transform(X)         # center + scale first

pca = PCA(n_components=0.95)                    # keep enough PCs for 95% variance
X_reduced = pca.fit_transform(Xs)
print('kept components:', pca.n_components_)
print('explained variance ratio:', np.round(pca.explained_variance_ratio_, 3))
print('cumulative:', np.cumsum(pca.explained_variance_ratio_))

# Leak-safe use before a model:
model = Pipeline([('scale', StandardScaler()),
                  ('pca', PCA(n_components=0.95)),
                  ('clf', LogisticRegression())])
```

---

## 5. Key Takeaways

- The **curse of dimensionality** makes high-D data sparse and distance-based methods unreliable
  — the motivation for reducing dimensions.
- **PCA** finds orthogonal directions of **maximum variance** = the **eigenvectors of the
  covariance matrix**, ordered by **eigenvalue** (= variance captured). Keep the top `k`.
- Choose `k` by **cumulative explained variance** (e.g. 95%) or a scree elbow.
- **Standardize first**; PCs are **not interpretable**; PCA is **linear and unsupervised** (may
  drop low-variance-but-predictive signal).
- For non-linear structure/visualization use **t-SNE/UMAP**; for supervised low-D use **LDA**.

---

## 6. Interview Questions & Exercises

**Conceptual / math:**
1. Explain the curse of dimensionality and two concrete ways it hurts ML.
2. Derive that PCA's directions are the eigenvectors of the covariance matrix (start from
   maximizing projected variance under `‖w‖=1`).
3. What do the eigenvalues represent? How do you use them to choose the number of components?
4. Why must you standardize before PCA? What goes wrong if you don't?
5. Are principal components interpretable? Why or why not?
6. PCA vs LDA — what's the key difference (and which uses labels)?
7. Why might t-SNE be great for a plot but wrong for feature engineering?
8. When would you *not* apply PCA before modeling?

**Applied / exercise:**
- Run PCA on a high-D dataset (e.g. digits, 64 features); plot cumulative explained variance and
  report how many components reach 95%. Reconstruct images from `k` components and watch quality
  vs `k`.
- Compare a classifier's accuracy and training time with vs without PCA — quantify the
  speed/accuracy trade-off.
- Visualize a high-D dataset in 2-D with PCA vs t-SNE vs UMAP and compare cluster separation.

**Gotcha checks:**
- "PCA didn't help my tree model." → trees don't need it; PCA can even hurt by mixing features.
- "I ran PCA on unscaled data." → the big-unit feature dominates; standardize first.
- "PC1 means income." → no; PC1 is a blend of all features.

---

### Where this leads next
→ **07 · Model Evaluation & Tuning** — how to validate honestly (cross-validation), search
hyperparameters (Grid/Random search), and avoid fooling yourself.

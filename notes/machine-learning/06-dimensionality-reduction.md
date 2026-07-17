# 06 · Dimensionality Reduction

> **Read top to bottom.** "Dimensions" just means "number of features/columns." This topic is about
> **shrinking many features down to a few** without losing the important information — which speeds
> up models, fights overfitting, and lets you *visualize* complex data. The star is **PCA**, and
> we'll build it up gently with analogies before touching any math.

---

## 1. The Curse of Dimensionality (why too many features hurt)

More features sounds better, right? More information! But past a point, it backfires. This is the
famous **"curse of dimensionality."** In plain terms, as you add more and more features (dimensions):

- **Your data becomes sparse — spread thin in a vast empty space.** Analogy: 10 people standing on a
  1-meter line are crowded together. Spread those same 10 people across a huge multi-story building
  (many dimensions) and everyone is isolated, far from everyone else. Your data points get lonely.
- **"Distance" stops being meaningful.** When everything is far from everything else, "nearest
  neighbour" loses its meaning — so distance-based methods (k-NN, k-means, SVM) get worse.
- **Overfitting gets easier** — more features = more ways for the model to memorize noise.
- **Everything gets slower**, and you can't visualize beyond 3 dimensions anyway.

**The fix — dimensionality reduction** — comes in two styles:
- **Feature selection** — *keep* a subset of your original columns, throw away the rest (topic 08).
- **Feature extraction** — *create* a few brand-new columns that are smart combinations of the
  originals. **PCA** is the classic here, and it's what this topic is about.

---

## 2. PCA — Principal Component Analysis

**Goal:** squash many features into a few new ones, while keeping as much of the "information" as
possible. PCA measures "information" as **variance** (how spread out / how much the data varies).

### 2.1 The intuition (the shadow analogy)
Imagine a 3-D object — say, a teapot. You want to describe it with a flat 2-D photo (reducing 3-D → 2-D).
Which camera angle do you pick? The one that shows the **most detail / spread** — you'd photograph the
teapot from the side (where you see its full shape), not from directly above (where it's just a blob).

PCA does exactly this: it finds the **best "angles" to view your data from** — the directions where the
data is most spread out — and keeps those, discarding the boring flat directions where nothing much
varies.

Another analogy: a cloud of points shaped like a **cigar**. Most of the spread runs along the cigar's
long axis; there's barely any spread across its width. If you had to describe each point with a single
number, you'd measure its position *along the cigar's length* — that captures almost everything. PCA
automatically finds that "length" direction.

### 2.2 What PCA actually produces
PCA gives you new axes called **principal components (PCs):**
- **PC1** = the single direction of *most* spread in your data.
- **PC2** = the direction of the *next-most* spread, at a right angle to PC1.
- ...and so on.

You then **keep only the first few PCs** (the ones capturing most of the spread) and drop the rest.
That's your dimensionality reduction.

### 2.3 The math — explained gently
You don't need to derive this, but here's what's going on under the hood so it's not a black box:

1. PCA looks at how your features vary and **co-vary** together, summarized in something called the
   **covariance matrix** (a table of "how much does feature A move together with feature B?").
2. It then finds special directions of this matrix called **eigenvectors**, each with a number called
   an **eigenvalue.** Translated to plain English:
   - Each **eigenvector** *is* a principal component — a direction in your data.
   - Its **eigenvalue** tells you **how much variance (spread) that direction captures.**
3. Sort the directions by their eigenvalue (most spread first). The top one is PC1, next is PC2, etc.
   They automatically come out at right angles to each other.

That's the whole idea: **the principal components are the directions of maximum spread, and their
eigenvalues rank how important each one is.** (Behind the scenes, scikit-learn uses a numerically
stable method called SVD to compute these — same result.)

### 2.4 The steps
1. **Standardize** your data (mean 0, similar scales) — this is essential (see §2.6).
2. Compute the directions of maximum variance (the principal components).
3. **Rank them** by how much variance each captures.
4. **Keep the top `k`** and project your data onto them → you now have `k` features instead of many.

### 2.5 How many components should you keep? (`k`)
Each PC captures a certain **percentage of the total variance** ("explained variance ratio"). The
standard approach:
- Add up the explained variance of PC1, PC2, PC3... and **keep enough components to reach a target,
  usually 95% of the total variance.** (`PCA(n_components=0.95)` does this automatically.)
- Or plot the explained variance per component (a **"scree plot"**) and look for the elbow where extra
  components stop adding much.

### 2.6 Important gotchas
- **You MUST standardize first.** PCA chases variance, so a feature measured in big units (salary in
  rupees) would look "important" just because its numbers are big, drowning out a feature in small
  units (age). Scaling puts everyone on equal footing.
- **The new components aren't human-readable.** PC1 might be "0.4×income + 0.3×age − 0.2×debt +..." —
  a blend of everything, with no simple meaning. You trade interpretability for compactness.
- **PCA is linear and unsupervised.** It only captures straight-line structure, and it ignores your
  target `y` — so it can occasionally throw away a low-spread feature that was actually great at
  predicting `y`. Don't PCA blindly before every model (and trees don't need it at all).
- **What it's great for:** speeding up training, removing noise, fighting the curse of dimensionality,
  and especially **visualizing** high-dimensional data by squashing it to 2-D or 3-D for a plot.

---

## 3. Other Methods (for non-linear data and visualization)

PCA is linear. When data curves in complex ways, or you specifically want a beautiful 2-D picture,
there are alternatives:

- **t-SNE** — fantastic for **visualizing** clusters in 2-D (it keeps similar points close together in
  the picture). Caveats: it's *only* for visualization (you can't reuse it as a feature transformer in
  the standard way), and the distances/sizes *between* clusters in its plots aren't meaningful — don't
  over-read them.
- **UMAP** — like t-SNE but faster, and it preserves the *big-picture* structure better. Increasingly
  the go-to for visualizing high-dimensional data.
- **LDA (Linear Discriminant Analysis)** — a *supervised* cousin of PCA. Instead of finding directions
  of most spread, it finds directions that best **separate your labelled classes** (it uses `y`). Great
  when you have labels and want discriminative low-dimensional features.

---

## 4. Code

```python
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
import numpy as np

Xs = StandardScaler().fit_transform(X)          # ALWAYS standardize before PCA

pca = PCA(n_components=0.95)                     # keep enough PCs to retain 95% of variance
X_small = pca.fit_transform(Xs)                 # your data, now with far fewer columns
print('components kept:', pca.n_components_)
print('variance explained by each:', np.round(pca.explained_variance_ratio_, 3))
print('cumulative:', np.cumsum(pca.explained_variance_ratio_))
```

---

## 5. Key Takeaways

- The **curse of dimensionality**: too many features make data sparse and distances meaningless —
  that's why we reduce dimensions.
- **PCA** finds the **directions of maximum spread** (the principal components = eigenvectors of the
  covariance matrix), ranked by how much variance each captures (their eigenvalues). Keep the top few.
- Choose how many to keep by **cumulative explained variance** (commonly 95%).
- **Always standardize first.** PCA's components are **not interpretable**, it's **linear and
  unsupervised** (can drop useful-but-low-spread features), and it's excellent for **visualization**.
- For non-linear structure or pretty 2-D plots, use **t-SNE / UMAP**; for supervised dimensionality
  reduction, use **LDA**.

---

## 6. Check Your Understanding

1. Explain the curse of dimensionality using the "people spread across a building" analogy.
2. What's the difference between feature *selection* and feature *extraction*?
3. Explain what PCA does using the "best camera angle / shadow" analogy.
4. In plain English, what does a principal component represent, and what does its eigenvalue tell you?
5. How do you decide how many principal components to keep?
6. Why must you standardize your data before PCA? What goes wrong if you don't?
7. Are principal components interpretable? Why or why not?
8. Why might you use t-SNE instead of PCA, and what's a caveat of t-SNE plots?
9. How is LDA different from PCA?

**Try it hands-on:**
- Run PCA on the digits dataset (64 features) and plot cumulative explained variance — see how many
  components reach 95%. Then reconstruct the digit images from just a few components and watch quality
  vs number of components.
- Compare a classifier's accuracy and training time with vs without PCA — measure the trade-off.
- Squash a high-D dataset to 2-D with PCA vs t-SNE vs UMAP and compare how clearly the clusters separate.

---

### What's next
→ **07 · Model Evaluation & Tuning** — how to test your models *honestly* (cross-validation), find their
best settings (Grid/Random search), and avoid the many ways of accidentally fooling yourself.

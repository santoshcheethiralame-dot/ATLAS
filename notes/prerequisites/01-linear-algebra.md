# 01 · Linear Algebra

> ⭐ **The single most important maths for machine learning**, and the most misunderstood. School taught it
> as "rules for pushing numbers around grids." That framing is why it felt pointless. **The real subject is
> geometry: vectors are arrows in space, and matrices are ways of moving that space around.**
>
> **The one idea: every datapoint in ML is a vector, and every layer of a neural net is a matrix that
> transforms vectors.** Get comfortable here and half of deep learning stops being mysterious.

---

## 1. A vector is just a list of numbers — which is also a point in space

A house with 3 bedrooms, 1200 sq ft, built in 2001 is the vector $[3, 1200, 2001]$. ⭐ **That's the whole
trick behind ML: turn anything — a house, an image, a sentence — into a list of numbers, and now maths can
work on it.** An image is a vector of pixel brightnesses. A word, after embedding (GenAI topic 05), is a
vector of ~1000 numbers.

Two ways to picture the same thing, and ⭐ **you need both**:
- **A list**: $[3, 1200, 2001]$ — how it's stored in memory.
- **An arrow**: from the origin to a point in space — how to *reason* about it. $[2, 3]$ is an arrow going 2
  right and 3 up.

⭐ **"How similar are these two datapoints?" becomes "how close are these two arrows?"** — and closeness is
something geometry can measure. That's the bridge from data to maths.

---

## 2. The two operations everything is built from

You can do exactly two things to vectors, and ⭐ **every neural network is these two, repeated millions of
times**:

**Add them** (tip to tail): $[1, 2] + [3, 1] = [4, 3]$. Combine two directions.

**Scale them** (stretch/shrink): $3 \times [1, 2] = [3, 6]$. Same direction, longer arrow. A negative scale
flips it around.

⭐ **"Linear" means: the only things allowed are scaling and adding.** No squaring, no bending. That
restriction sounds limiting and is exactly what makes it tractable — and it's why the *nonlinear*
activation functions in deep learning (DL topic 02) matter so much. They're the one place the network is
*allowed* to bend, and without them a 100-layer net would collapse into a single linear one.

---

## 3. Span and basis — the space you can reach

Take a few vectors, and ask: by scaling and adding them, **what points can I reach?** That set is their
**span**.

- Two arrows pointing in different directions in 2D → you can reach **every point in the plane**. They
  *span* 2D.
- Two arrows pointing the *same* way → you can only ever reach points on that one line. ⭐ **They're
  redundant** — the second adds nothing.

⭐ **This is the intuition behind dimensionality reduction (ML topic 06).** Real data often "lives" in far
fewer dimensions than it's stored in — 1000 pixel values that really only vary along 20 meaningful
directions. Finding those few directions that actually span your data is the whole game.

A **basis** is a minimal set of vectors that spans the space — the axes you measure everything against.
$[1,0]$ and $[0,1]$ are the obvious basis for 2D, but ⭐ **choosing a *better* basis is what PCA does**: it
picks new axes lined up with where the data actually varies.

---

## 4. The dot product — the workhorse of ML

Given two vectors, the **dot product** multiplies them element-wise and sums:
$$[a_1, a_2] \cdot [b_1, b_2] = a_1 b_1 + a_2 b_2$$

One number out. And that number ⭐ **measures alignment**:
- **Large positive** → the arrows point the same way.
- **Zero** → they're **perpendicular** (unrelated).
- **Negative** → they point in opposite directions.

⭐ **Why you'll meet it constantly:**
- **"How similar are these?"** — cosine similarity, the dot product normalised, is how a RAG system (GenAI
  topic 04) finds documents relevant to your question.
- **A single neuron computes a dot product** — `inputs · weights`, then adds a bias and applies an
  activation. ⭐ **That's the atom of a neural network**, and it's this one operation.
- **Matrix multiplication is just dot products in bulk** (topic 04).

---

## 5. Matrices are transformations, not grids

Here's the reframe that makes everything click. ⭐ **A matrix is a function that takes a vector and returns
a new vector.** It moves space around — rotating, stretching, squishing, shearing.

When you multiply a matrix by a vector, you're asking: *"where does this arrow land after the
transformation?"*

$$\begin{bmatrix} 2 & 0 \\ 0 & 3 \end{bmatrix} \begin{bmatrix} 1 \\ 1 \end{bmatrix} = \begin{bmatrix} 2 \\ 3 \end{bmatrix}$$

That matrix stretched everything 2× horizontally and 3× vertically. The point $[1,1]$ landed at $[2,3]$.

⭐ **A neural network layer is exactly this: `output = W · input` (plus a bias).** The matrix $W$ — the
**weights** — is what the network *learns*. Training a network **is** searching for the matrices that
transform raw inputs into useful outputs. When you hear "a model has 7 billion parameters," those
parameters are the numbers inside these matrices. *(The mechanics of multiplication live in topic 04; this
is the meaning.)*

---

## 6. Eigenvectors — the directions a transformation leaves alone

Most vectors get knocked off their line when a matrix transforms them. But some special ones just get
**scaled** — they keep pointing the same way. Those are **eigenvectors**, and how much they're scaled is the
**eigenvalue**.

⭐ **Why care?** They're the "natural axes" of a transformation — the skeleton it's built around. This is
the machinery under **PCA** (the eigenvectors of the data's covariance matrix *are* the principal
components), under how Google's original PageRank ranked the web, and under understanding why some networks
train stably and others explode. You don't need to compute them by hand — `numpy.linalg.eig` does that —
but ⭐ **knowing "eigenvector = the direction the transformation doesn't rotate" is enough to read the ML
literature.**

---

## 7. Key Takeaways

- ⭐ **A vector is a list of numbers AND an arrow in space.** ML turns everything — houses, images, words —
  into vectors so maths can operate on it. Hold both pictures at once.
- ⭐ **Two operations only: scale and add.** "Linear" means nothing else is allowed, which is why deep
  learning needs nonlinear activations to bend.
- ⭐ **Span = what you can reach; basis = a minimal set of axes.** Choosing a better basis is what
  dimensionality reduction and PCA do.
- ⭐ **The dot product measures alignment** and returns one number. A neuron is a dot product; similarity
  search is a dot product; matrix multiply is dot products in bulk.
- ⭐ **A matrix is a transformation of space, not a grid of numbers.** A neural net layer is `W · input`,
  and training learns the matrix $W$. Billions of "parameters" = the numbers in these matrices.
- ⭐ **Eigenvectors are the directions a transformation only scales** — the natural axes behind PCA.

---

## 8. Check Your Understanding

1. ⭐ **Give three examples of real things turned into vectors for ML.** What does each number mean?
2. What are the only two operations linear algebra allows? Why does that make activation functions
   necessary in deep learning?
3. Two vectors point the same direction. Do they span a plane? Why not — and what does "redundant" mean
   here?
4. ⭐ **What does the dot product measure?** What does a dot product of zero tell you?
5. A single neuron computes what linear-algebra operation on its inputs and weights?
6. ⭐ **Reframe "matrix" in one sentence** without the words "grid" or "table."
7. In `output = W · input`, which part does a neural network learn? What are "parameters"?
8. What's an eigenvector, in plain words? Name one ML technique built on them.

**Do this now:**
- ⭐ In a notebook: `import numpy as np`, make two vectors, and compute `np.dot(a, b)`. Try two aligned
  vectors, then two perpendicular ones ($[1,0]$ and $[0,1]$). **Watch the number go to zero.**
- Watch **one** [3Blue1Brown linear algebra video](https://www.3blue1brown.com/topics/linear-algebra) —
  "Vectors" or "Linear transformations and matrices." Ten minutes there beats an hour of this note.

---

### What's next
→ **02 · Calculus** — how a model *learns*: following the slope downhill.

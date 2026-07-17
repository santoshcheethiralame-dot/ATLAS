# 04 · Matrices

> **Topic 01 told you *what* a matrix means — a transformation of space. This is the *how*: the mechanics
> you'll actually type and debug.** Boring? A little. But ⭐ **the single most common error in all of
> practical ML is a shape mismatch**, and it comes straight from here. An hour with this note saves you a
> hundred `ValueError: shapes (3,4) and (5,6) not aligned`.

---

## 1. A matrix is a grid of numbers — with a shape that rules everything

A matrix has **rows × columns**. A $2 \times 3$ matrix has 2 rows, 3 columns:
$$\begin{bmatrix} 1 & 2 & 3 \\ 4 & 5 & 6 \end{bmatrix}$$

⭐ **The shape is not bookkeeping — it's the thing that determines whether an operation is even legal.**
"$2 \times 3$" is said "two by three," rows first, always. In code a dataset is usually
`(number of examples) × (number of features)`: 1000 houses with 5 features each is a $1000 \times 5$ matrix.
⭐ **Rows are datapoints, columns are features** — internalise that and ML data stops being confusing.

---

## 2. Multiplication — the one rule that generates every shape bug

This is the operation that matters, and it has ⭐ **one rule you must know cold: the inner dimensions must
match.**

To multiply $A \times B$: if $A$ is $(m \times n)$, then $B$ **must** be $(n \times p)$. The shared $n$ is
the "inner" dimension. The result is $(m \times p)$ — the "outer" dimensions.

$$(m \times \underbrace{n) \cdot (n}_{\text{must match}} \times p) = (m \times p)$$

⭐ **Read it as dominoes: `(m × n)(n × p)` — the touching numbers must be equal, and they cancel to leave
`(m × p)`.** $(1000 \times 5) \cdot (5 \times 3) = (1000 \times 3)$: legal. $(1000 \times 5) \cdot (3 \times
5)$: ⚠️ **illegal**, the 5 and 3 don't touch-match.

**How each entry is computed:** the entry at row $i$, column $j$ of the result is ⭐ **the dot product
(topic 01) of row $i$ of $A$ with column $j$ of $B$.** That's the connection — matrix multiplication is just
"dot products in bulk," exactly as topic 01 promised.

⚠️ **Order matters: $A \times B \neq B \times A$.** Unlike multiplying plain numbers, swapping matrices
usually changes the answer — or makes it illegal. This is why "left-multiply" vs "right-multiply" is a real
distinction in ML code.

⭐ **Why every neural net is this:** a layer computes `output = input · W`. Stack layers and you're chaining
matrix multiplications. When a GPU "does ML fast," this is the operation it's optimised for — matrix
multiply is ~all of the compute in training.

---

## 3. Shape debugging — the skill this note is really about

⚠️ **When (not if) you hit `shapes (a,b) and (c,d) not aligned`, the fix is mechanical:**

1. **Print the shapes.** `print(A.shape, B.shape)` — always your first move, before any thinking.
2. **Check the inner dimensions.** For `A @ B`, does `A.shape[1] == B.shape[0]`?
3. **If they're reversed, transpose one** (§4). `A @ B.T` often is the fix.

⭐ **This debugging loop — print shapes, line up the inner dimensions — is a genuine day-to-day ML skill,
not a beginner phase you grow out of.** People with years of experience still print shapes first. Make it a
reflex.

---

## 4. Transpose — flipping rows and columns

The **transpose** $A^\top$ swaps rows and columns: a $(2 \times 3)$ becomes $(3 \times 2)$. The top row
becomes the left column.

⭐ **It's the workhorse of shape-fixing.** When two matrices *almost* line up but their inner dimensions are
swapped, transposing one snaps them into place — `A @ B.T`. You'll write `.T` constantly. It's also how the
dot product of two vectors is written formally: $a^\top b$.

---

## 5. Special matrices and the inverse

- ⭐ **Identity matrix ($I$)** — 1s on the diagonal, 0s elsewhere. It's the "do nothing" transformation:
  $A \cdot I = A$. The matrix equivalent of multiplying by 1.
- ⭐ **Inverse ($A^{-1}$)** — the "undo" matrix: $A \cdot A^{-1} = I$. It reverses the transformation. It's
  how you'd *solve* a linear system directly — and ⚠️ **not every matrix has one** (a transformation that
  squishes space flat can't be undone; you can't un-flatten). The classic closed-form solution to linear
  regression is literally an inverse: $(X^\top X)^{-1} X^\top y$. You'll see that formula and now you know
  every piece of it.
- **Diagonal matrix** — nonzero only on the diagonal. Just scales each axis independently (topic 01's
  stretch example).

⭐ **You won't invert matrices by hand** — `numpy.linalg.inv` and `solve` do it. But recognising $I$ as
"identity/do-nothing" and $A^{-1}$ as "undo" lets you read the formulas.

---

## 6. Broadcasting — NumPy's shape magic (and its traps)

⭐ **Broadcasting is how NumPy lets you add/multiply arrays of *different* shapes** by automatically
stretching the smaller one. Add a single number to a whole matrix and it's added to every entry. Add a
$(1 \times 3)$ row to a $(1000 \times 3)$ matrix and the row is applied to all 1000 rows.

$$\begin{bmatrix} 1 & 2 & 3 \\ 4 & 5 & 6 \end{bmatrix} + \begin{bmatrix} 10 & 20 & 30 \end{bmatrix} = \begin{bmatrix} 11 & 22 & 33 \\ 14 & 25 & 36 \end{bmatrix}$$

⭐ **This is how you normalise data in one line:** `data - data.mean(axis=0)` subtracts each feature's mean
from every row (topic 03's normalisation, made concrete). Hugely convenient.

⚠️ **And a genuine trap.** Broadcasting is *so* permissive it will happily combine shapes you didn't mean to
combine and give you a silently wrong answer instead of an error. A $(1000,)$ and a $(1000, 1)$ can broadcast
into a $(1000, 1000)$ monster. ⭐ **When results look wrong but there's no exception, suspect an accidental
broadcast — and print the shapes.** Same reflex as §3.

---

## 7. Key Takeaways

- ⭐ **Shape (rows × columns) governs everything.** In ML data: rows are datapoints, columns are features.
- ⭐ **Multiplication's one rule: inner dimensions must match.** `(m×n)(n×p) = (m×p)` — the touching numbers
  cancel. Each entry is a dot product of a row and a column.
- ⚠️ **$A \times B \neq B \times A$.** Order matters, and can flip legal to illegal.
- ⭐ **Shape debugging — print shapes, match the inner dims, transpose if reversed — is a permanent ML
  skill.** `A @ B.T` is the everyday fix.
- ⭐ **Identity = do-nothing, inverse = undo** (and not every matrix has one). Linear regression's formula
  $(X^\top X)^{-1}X^\top y$ is now fully readable.
- ⭐ **Broadcasting applies smaller arrays across bigger ones** — it's how you normalise in one line — ⚠️
  **but it silently combines shapes you didn't intend. No error ≠ correct.**

---

## 8. Check Your Understanding

1. ⭐ **A dataset of 500 images with 784 pixels each is what shape?** Which axis is datapoints, which is
   features?
2. ⭐ **State the rule for whether $A \times B$ is legal.** For $(4 \times 6) \cdot (6 \times 2)$, is it
   legal, and what's the result shape?
3. Is $(4 \times 6) \cdot (2 \times 6)$ legal? What one operation might fix it?
4. Each entry of a matrix product is which operation from topic 01, applied to what?
5. ⭐ **Does $A \times B = B \times A$?** Why does this matter in code?
6. What's your literal first move when you hit a shape-mismatch error?
7. ⭐ **What does the identity matrix do? What does the inverse do?** Why might a matrix have no inverse?
8. ⭐ **What is broadcasting, and what's the dangerous part?** How do you catch an accidental one?

**Do this now:**
- ⭐ In a notebook: make `A = np.random.rand(1000, 5)` and `W = np.random.rand(5, 3)`. Compute `A @ W` and
  check `.shape` is `(1000, 3)`. Then **deliberately try `A @ np.random.rand(3, 5)` and read the error** —
  meet your future debugging companion on purpose.
- Normalise in one line: `A - A.mean(axis=0)`, then confirm `.mean(axis=0)` is now ≈ 0. **That's
  broadcasting, statistics, and matrices in a single expression.**

---

### What's next
→ **05 · Python** — the language all of this actually runs in, and the tools that make it fast.

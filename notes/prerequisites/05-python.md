# 05 · Python

> ⭐ **The language machine learning actually runs on.** Not because it's the fastest — it isn't — but
> because the entire ecosystem (NumPy, PyTorch, scikit-learn, pandas) lives here, and the community writes
> everything in it. **You will type Python every single day you do ML.** This is the one prerequisite you
> can't route around with intuition — you have to write it.
>
> **The one idea: learn enough Python to be dangerous, then learn NumPy — because NumPy is where the maths
> from topics 01–04 becomes code that runs fast.**

---

## 1. Why Python won, despite being slow

Python is genuinely slow compared to C. ⭐ **So why does all of ML use it?** Because the slow part doesn't
matter: the heavy maths runs in **NumPy/PyTorch**, which are C and CUDA under a Python skin. ⭐ **You write
readable Python; the number-crunching happens in compiled code you never see.** Best of both — a language
you can think in, wrapped around performance you couldn't hand-write.

The rest of the reason is the ecosystem: whatever you need, someone already wrote the library, and the
tutorial, and the Stack Overflow answer. ⭐ **In ML, Python isn't *a* choice — it's *the* choice**, and
fighting that costs you the whole community.

---

## 2. The core language — what you actually need

You don't need "all of Python." You need enough to manipulate data and call libraries:

- ⭐ **Variables and types** — `int`, `float`, `str`, `bool`. Python figures out the type; you don't
  declare it.
- ⭐ **Lists and dicts** — the two workhorses. A list `[1, 2, 3]` is an ordered sequence; a dict
  `{'age': 30}` is key→value lookup. (You saw both as the atoms of DSA topic 02, from the other side.)
- ⭐ **Loops and comprehensions** — `for x in items:`, and the Pythonic one-liner
  `[x**2 for x in items]`. Comprehensions are everywhere in real code; learn to read them.
- ⭐ **Functions** — `def f(x): return x + 1`. And `lambda x: x + 1` for throwaway one-liners you'll see
  passed to libraries.
- **Slicing** — `data[0]`, `data[-1]` (last), `data[1:5]` (a range), `data[::2]` (every other). ⭐ **This
  same syntax carries straight into NumPy and pandas**, so it pays off many times over.

⚠️ **Two Python gotchas that bite beginners:** indentation is *syntax*, not style — get it wrong and the
code won't run — and indexing starts at **0**, so the first element is `data[0]`.

---

## 3. NumPy — the actual foundation of ML in Python

⭐ **This is the most important library you'll learn, full stop.** NumPy gives you the `ndarray` — a fast,
n-dimensional array — and it's the concrete form of every vector and matrix from topics 01–04.

```python
import numpy as np
v = np.array([1, 2, 3])              # a vector (topic 01)
M = np.array([[1, 2], [3, 4]])       # a matrix (topic 04)
M.shape                              # (2, 2) — the shape that governs everything
M @ v[:2]                            # matrix-vector multiply, the @ operator
np.dot(v, v)                         # dot product (topic 01) → 14
```

⭐ **Vectorisation is the whole point, and the one habit that separates fast ML code from slow.** Instead of
a Python loop over a million numbers (slow), you operate on the whole array at once (fast, because it runs
in compiled C):

```python
# ❌ slow — a Python loop, seconds on big data
result = []
for x in data:
    result.append(x * 2 + 1)

# ✅ fast — vectorised, milliseconds, and shorter
result = data * 2 + 1
```

⭐ **"If you're writing a `for` loop over a NumPy array, there's almost always a vectorised one-liner that's
100× faster."** That instinct — reach for the array operation, not the loop — is a real marker of ML
fluency, and it's topic 04's broadcasting doing the work.

---

## 4. The rest of the scientific stack

You don't learn these up front — you meet them the moment a project needs them, and now you'll recognise
the names:

| Library | What it's for | You'll meet it in |
|---|---|---|
| ⭐ **NumPy** | arrays, the maths foundation | everything |
| ⭐ **pandas** | tables of data (`DataFrame`), loading CSVs, cleaning | ML topic 02 (data preprocessing) |
| **Matplotlib** | plotting — see your data and your loss curves | debugging, always |
| ⭐ **scikit-learn** | classical ML: fit/predict in 3 lines | the ML track |
| **PyTorch** | neural networks + autograd (topic 02's chain rule, automated) | the DL track |

⭐ **The scikit-learn pattern is worth seeing once, because it's the shape of nearly all classical ML:**
```python
from sklearn.linear_model import LogisticRegression
model = LogisticRegression()
model.fit(X_train, y_train)          # learn from data (gradient descent inside)
predictions = model.predict(X_test)  # use what it learned
```
⭐ **`fit` then `predict` — that two-step is most of practical ML**, and every model in the library wears
the same interface.

---

## 5. Notebooks — where you'll actually work

⭐ **Jupyter notebooks (and Google Colab) are the ML workflow.** You write code in cells and run them one at
a time, seeing output — numbers, tables, plots — immediately underneath. It's built for the way ML actually
goes: **experiment, inspect, adjust, repeat.**

⭐ **Colab is free and gives you a GPU**, which matters enormously for deep learning — training that takes
hours on a laptop CPU can take minutes on Colab's GPU, at no cost. For everything in ATLAS, Colab is the
zero-setup way to run the "do this now" exercises. **Open one and paste the code; that's the entire setup
step.**

⚠️ **The one notebook trap:** cells can run out of order, so a variable can exist because you ran a cell you
later deleted. When results stop making sense, **Restart & Run All** — it re-runs top to bottom from a clean
slate and exposes any hidden order-dependence. It's the notebook equivalent of "turn it off and on again,"
and it's usually right.

---

## 6. Key Takeaways

- ⭐ **Python is *the* language of ML** — not for speed, but because the entire ecosystem and community live
  here. The slow parts run in compiled NumPy/PyTorch underneath.
- ⭐ **Learn enough core Python to manipulate data** — lists, dicts, loops, comprehensions, functions,
  slicing. ⚠️ Indentation is syntax; indexing starts at 0.
- ⭐ **NumPy is the foundation** — its `ndarray` is every vector and matrix from topics 01–04, and `.shape`
  still governs everything.
- ⭐ **Vectorise: operate on whole arrays, not element-by-element loops.** It's ~100× faster and it's the
  clearest fluency signal there is.
- ⭐ **The scientific stack — pandas, Matplotlib, scikit-learn, PyTorch — you meet as needed.** The
  `fit`/`predict` pattern is most of classical ML.
- ⭐ **Work in Jupyter/Colab; Colab gives you a free GPU.** ⚠️ Restart & Run All when a notebook stops
  making sense.

---

## 7. Check Your Understanding

1. ⭐ **Python is slow — why does all of ML use it anyway?** Where does the fast maths actually run?
2. Name the two workhorse data structures and what each is for.
3. What does `data[1:5]` give you? `data[-1]`? Why does this syntax pay off beyond plain Python?
4. ⭐ **What is an `ndarray`, and how does it connect to topics 01 and 04?**
5. ⭐ **What is vectorisation, and why is `data * 2 + 1` better than a `for` loop over `data`?**
6. What does `.shape` tell you, and why do you keep printing it (topic 04)?
7. ⭐ **Describe the `fit`/`predict` pattern.** Why is it powerful that every scikit-learn model shares it?
8. Why work in a notebook? What does "Restart & Run All" fix, and why is it needed?

**Do this now:**
- ⭐ Open [Google Colab](https://colab.research.google.com), make a new notebook, and run:
  `import numpy as np; a = np.arange(1_000_000); print((a * 2 + 1).sum())`. **That vectorised line just
  processed a million numbers instantly** — the thing a Python loop would crawl through.
- Pick **one** resource and commit to it: the [Helsinki Python MOOC](https://programming-25.mooc.fi/) if you
  want structure, [CS50 Python](https://cs50.harvard.edu/python/) if you want a course. ⭐ **Reading about
  Python is not learning Python — type it.** This is the one track where that's non-negotiable.

---

### What's next
→ **You've got the foundations.** → **Machine Learning** — where the vectors, gradients, probabilities and
NumPy all finally do something. Everything from here builds on these five notes.

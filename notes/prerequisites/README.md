# Prerequisites — Detailed Notes

The maths and Python that **everything else in ATLAS quietly assumes**. Not maths for its own sake —
every idea here is chosen because you'll meet it again the moment you open the Machine Learning track.

> ⭐ **Read these for the *intuition*, then compute to make it stick.** You will not learn calculus by
> reading about calculus any more than you'd learn to swim from a book. These notes give you the mental
> model and the ML payoff; the [3Blue1Brown](https://www.3blue1brown.com/topics/linear-algebra) videos and
> a notebook give you the fluency. **The territory is a Jupyter cell.**

| # | Topic | Covers | The ML payoff |
|---|-------|--------|----------------|
| 01 | [Linear Algebra](01-linear-algebra.md) | ⭐ **Vectors as data**, span & basis, the dot product, ⭐ **matrices as transformations**, eigenvectors | Every datapoint is a vector; every layer is a matrix |
| 02 | [Calculus](02-calculus.md) | The derivative as **slope = sensitivity**, ⭐ **the gradient as "which way is uphill"**, the chain rule | ⭐ **Gradient descent and backprop are just this** |
| 03 | [Probability & Statistics](03-probability-and-statistics.md) | Distributions, ⭐ **expectation**, Bayes, variance & bias, ⭐ **why a model is a probability** | Loss functions, uncertainty, the whole framing of ML |
| 04 | [Matrices](04-matrices.md) | The mechanics: multiplication rules, ⭐ **shapes must line up**, transpose, inverse, broadcasting | ⭐ **Every shape error you'll ever debug** |
| 05 | [Python](05-python.md) | The language ML actually runs on, ⭐ **NumPy & vectorisation**, the scientific stack, notebooks | The tool you'll type into every single day |

**Recurring threads:** ⭐ **maths here is a *language*, not a hurdle** — you need enough to read the ML
notes, not a degree · ⭐ **vectors and matrices are how data and models are physically stored** · ⭐ **the
gradient is the single most important object in all of ML** · ⭐ **you can't learn this by reading — run
the code** · **the [MML book](https://mml-book.github.io/book/mml-book.pdf) is the free, complete reference
behind all five.**

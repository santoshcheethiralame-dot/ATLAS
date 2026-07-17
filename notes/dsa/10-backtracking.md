# 10 · Backtracking

> ⭐ **The pattern the constraints hand you for free.** `n ≤ 12`? `n ≤ 20`? **They're telling you.**
> Exponential is *expected* — the problem is unavoidably exponential, and everyone knows it.
>
> **The one idea: try a choice, recurse, then UNDO the choice.** That undo is the "back" in backtracking,
> and it's the only genuinely new thing in this note.

---

## 1. Recognise it

⭐ **The signal:**
- ⭐ **"all" / "every" / "generate" / "find all possible..."** — you're being asked to **enumerate**, not
  optimise
- **"combinations" / "permutations" / "subsets" / "partitions"**
- "**N-Queens**" / sudoku / "place things without conflict"
- "**word search**" / find a path in a grid
- ⭐ **`n ≤ 12` or `n ≤ 20` in the constraints — the loudest constraint signal in the whole track**

⭐ **The distinguishing question, and it's the one that matters:**
| The problem asks | Pattern |
|---|---|
| ⭐ **"find ALL the ways"** | ⭐ **Backtracking** — you must enumerate; no shortcut exists |
| ⭐ **"COUNT the ways" / "the BEST way"** | ⭐ **DP (topic 12)** — you can collapse without enumerating |

⭐ **This one line saves you from the classic disaster: writing exponential backtracking for a problem that
wanted a DP count, then wondering why it TLEs.** *Combination Sum* asks for all → backtrack. *Coin Change*
asks for the minimum → DP. **Same-looking problems, completely different answers.**

---

## 2. The templates

**⭐ The universal shape — memorise this, fill in three blanks:**
```python
def backtrack(path, choices):
    if is_solution(path):
        res.append(path[:])         # ⚠️ COPY! path is mutated. See §4 — this is THE bug.
        return
    for c in choices:
        if not valid(c, path): continue
        path.append(c)              # ⭐ 1. CHOOSE
        backtrack(path, next_choices(c))   # 2. EXPLORE
        path.pop()                  # ⭐ 3. UN-CHOOSE  ← this line IS backtracking
    return res
```
⭐ **Choose, explore, un-choose.** ⭐ **The `pop()` is the whole pattern.** It restores the state so the
*next* sibling branch starts from a clean slate. Delete it and every branch is polluted by the last one.

**Subsets — include or exclude:**
```python
def subsets(nums):
    res, path = [], []
    def bt(i):
        if i == len(nums):
            res.append(path[:]); return
        path.append(nums[i]); bt(i + 1); path.pop()   # ⭐ take nums[i]
        bt(i + 1)                                     # ⭐ skip nums[i]
    bt(0); return res
```
⭐ **A binary choice per element → 2ⁿ subsets.** The cleanest picture of the decision tree there is.

**Permutations — order matters, so track what's used:**
```python
def permute(nums):
    res, path, used = [], [], [False] * len(nums)
    def bt():
        if len(path) == len(nums):
            res.append(path[:]); return
        for i, n in enumerate(nums):
            if used[i]: continue                     # ⭐ can't reuse in ONE permutation
            used[i] = True;  path.append(n)
            bt()
            used[i] = False; path.pop()              # ⭐ undo BOTH
    bt(); return res
```
⚠️ **Undo everything you did.** Two mutations in, two out. Forgetting `used[i] = False` is silent and
brutal — you'll get too few results and no error.

**⭐ Combinations — the `start` index is the whole idea:**
```python
def combination_sum(candidates, target):
    res, path = [], []
    def bt(start, remain):
        if remain == 0: res.append(path[:]); return
        if remain < 0:  return                       # ⭐ prune — the branch is dead
        for i in range(start, len(candidates)):      # ⭐ start, NOT 0
            path.append(candidates[i])
            bt(i, remain - candidates[i])            # ⚠️ i = reuse allowed; i+1 = don't
            path.pop()
    bt(0, target); return res
```
⭐ **`start` is what makes combinations combinations.** It forbids going backwards, so `[2,3]` and `[3,2]`
can't both appear. ⭐ **Permutations use `used[]` (order matters). Combinations use `start` (order doesn't).
That one distinction covers this whole family.**

**⚠️ Dedup with duplicate inputs — the line everyone gets wrong:**
```python
    candidates.sort()                                # ⭐ sorting is what makes dups adjacent
    ...
        for i in range(start, len(candidates)):
            if i > start and candidates[i] == candidates[i-1]: continue   # ⚠️ i > START
```
⚠️ **`i > start`, not `i > 0`.** ⭐ **You're skipping duplicates at the *same tree level* (siblings), not
down a branch.** Two 2's may legitimately appear in one combination — they may not both be the *first*
choice at the same level. **Stare at this until it makes sense; it's the most-failed line in the topic.**

**⭐ Grid backtracking — Word Search:**
```python
def exist(board, word):
    R, C = len(board), len(board[0])
    def bt(r, c, i):
        if i == len(word): return True
        if not (0 <= r < R and 0 <= c < C) or board[r][c] != word[i]: return False
        board[r][c] = '#'                            # ⭐ mark visited IN PLACE
        found = any(bt(r+dr, c+dc, i+1) for dr, dc in ((0,1),(0,-1),(1,0),(-1,0)))
        board[r][c] = word[i]                        # ⭐ UNMARK — the backtrack
        return found
    return any(bt(r, c, 0) for r in range(R) for c in range(C))
```
⭐ **Mutating the board and restoring it is O(1) space instead of a visited set** — and it's the same
choose/un-choose rhythm.

---

## 3. Complexity

| | |
|---|---|
| Subsets | ⭐ **O(2ⁿ · n)** — 2ⁿ subsets, n to copy each |
| Permutations | **O(n! · n)** |
| Combination Sum | O(2^target) roughly — pruning-dependent |
| N-Queens | O(n!) with pruning |
| ⭐ **Space** | ⭐ **O(n)** — the recursion depth and the path. **Not** the output. |

⭐ **Say the space complexity carefully: "O(n) auxiliary, excluding the output — which is unavoidably
exponential because that's the answer."** It sounds like a technicality; it reads as precision.

⭐ **Sanity check: n=20 → 2²⁰ ≈ 10⁶. Fine. n=20 permutations → 20! ≈ 10¹⁸. Dead.** ⭐ **Subsets and
permutations have *wildly* different ceilings** — which is why the constraint for a permutation problem
is always ~10-12 and for subsets ~20. **Read the constraint, infer the pattern.**

---

## 4. Gotchas

- ⚠️ **`res.append(path[:])` — COPY IT.** ⭐ **`res.append(path)` appends a *reference*, and since you keep
  mutating `path`, every entry in your result ends up empty.** **This is the #1 backtracking bug and it's
  maddening to debug** because the code reads correctly.
- ⚠️ **Undo *everything*.** `path.pop()` **and** `used[i] = False` **and** the board unmark.
- ⭐ **`i > start`, not `i > 0`**, for dedup. And ⭐ **you must sort first** or duplicates aren't adjacent.
- ⭐ **`bt(i, ...)` vs `bt(i+1, ...)`** — reuse allowed vs not. One character, different problem.
- ⭐ **Prune early.** `if remain < 0: return` before recursing. Pruning is often the difference between
  passing and TLE — ⭐ **and the interviewer is watching for whether you prune at all.**
- ⚠️ **"Count the ways" is not backtracking.** It's DP. (§1 — the mistake that costs whole interviews.)

---

## 5. The problems

| Problem | Why |
|---|---|
| ⭐ **Subsets** | ⭐ **the template. Start here.** |
| **Subsets II** | ⭐ the `i > start` dedup |
| ⭐ **Combination Sum** | `start` + reuse (`bt(i)`) |
| **Combination Sum II** | no reuse (`bt(i+1)`) + dedup — ⭐ compare all three side by side |
| ⭐ **Permutations** | `used[]` |
| **Permutations II** | dedup on permutations |
| **Letter Combinations of a Phone Number** | the friendliest one |
| **Generate Parentheses** | ⭐ pruning *is* the problem (`open`/`close` counts) |
| ⭐ **Word Search** | grid + mark/unmark |
| **Palindrome Partitioning** | backtrack + a palindrome check |
| ⭐ **N-Queens** | ⭐ the classic. Diagonals as `r+c` and `r-c` — genuinely elegant. |
| **Sudoku Solver** | the big one. Pure constraint propagation. |
| ⭐ **Word Search II** | ⭐ **trie + backtracking.** Topic 08's finale. |

⭐ **If you do three: Subsets, Combination Sum, N-Queens.** But ⭐ **the single most valuable exercise here
is doing Combination Sum I, II, and Permutations back-to-back** and articulating exactly what changed.
`start` vs `used[]`. `i` vs `i+1`. `i > start` vs nothing. **Three lines separate four problems** — that
realisation is worth more than ten random submissions.

---

## 6. Key Takeaways

- ⭐ **`n ≤ 12` / `n ≤ 20` in the constraints = backtracking.** They're telling you.
- ⭐ **"Find ALL" → backtracking. "Count the ways" / "the best way" → DP.** ⭐ **The most valuable line in
  this note.**
- ⭐ **Choose, explore, un-choose.** The `pop()` *is* the pattern.
- ⚠️ **`res.append(path[:])`.** Copy or lose everything. The #1 bug.
- ⭐ **`start` = combinations (order doesn't matter). `used[]` = permutations (it does).** One distinction,
  a whole family.
- ⭐ **`i > start` for dedup, and sort first.** You're deduping siblings, not ancestors.
- ⭐ **Prune early** — often pass-vs-TLE, and always watched.
- **2²⁰ ≈ 10⁶ is fine; 20! ≈ 10¹⁸ is not.** That's why permutation constraints are ~10.

---

## 7. Check Your Understanding

1. ⭐ **What does `n ≤ 12` tell you before you've read the problem?**
2. ⭐ **"Find all combinations that sum to k" vs "count the combinations that sum to k" — which is which,
   and why does it matter so much?**
3. ⭐ **What does `path.pop()` actually do?** What happens without it?
4. ⭐ **Why `res.append(path[:])`?** Describe exactly what you'd see if you forgot.
5. Permutations use `used[]`; combinations use `start`. Why the difference?
6. `bt(i, ...)` vs `bt(i+1, ...)` — which problem is which?
7. ⭐ **Why `i > start` and not `i > 0`?** Why must you sort first?
8. Generate Parentheses: what are the two pruning conditions?
9. N-Queens: how do `r+c` and `r-c` identify the diagonals?
10. ⭐ **Why is subsets O(2ⁿ) but permutations O(n!)?** What does that do to the constraints?
11. Word Search: why mutate the board instead of a visited set?

**Do this now:**
- ⭐ **Subsets**, from memory, 15 minutes. ⭐ **Deliberately write `res.append(path)` without the copy and
  look at the output.** Seeing all those empty lists once means you'll never write it again.
- ⭐ Then **Combination Sum**, then **Combination Sum II**. Write one sentence on what changed. **That
  sentence is the rep.**

---

### What's next
→ **11 · Graphs** — where BFS and DFS come back, and where half of "hard" problems turn out to be a grid
with a coat on.

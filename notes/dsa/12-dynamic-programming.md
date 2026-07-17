# 12 · Dynamic Programming

> **The topic with the worst reputation and the most manageable reality.** People think DP requires
> genius insight. ⭐ **It doesn't. It's ~6 recurring shapes, and there's a mechanical route to every one
> of them.**
>
> ⭐ **The one idea, and it deflates the whole mystique: DP is backtracking that remembers.** Write the
> brute-force recursion. Notice it recomputes the same subproblem. Add a cache. **That's it. That's DP.**

---

## 1. Recognise it

⭐ **The signal:**
- ⭐ **"count the number of ways"** (vs "find all the ways" → backtracking, topic 10)
- ⭐ **"minimum / maximum cost, length, or profit"** — optimise, don't enumerate
- **"can you reach / is it possible"**
- **"longest ... subsequence"** ⭐ (**subsequence** — not sub*array*. That word again.)
- ⭐ **You wrote a recursion and it's exponential** — that's the real signal
- **⭐ The formal tell:** *optimal substructure* (the best answer is built from best answers to
  subproblems) **+** *overlapping subproblems* (you solve the same thing repeatedly). ⚠️ **Optimal
  substructure without overlap is divide-and-conquer, not DP** — merge sort has the first, not the second.

⭐ **The line from topic 10, restated because it's that important:**
| Asks for | Pattern |
|---|---|
| "find **ALL** the ways" | **Backtracking** — you must enumerate |
| ⭐ **"COUNT the ways" / "the BEST way"** | ⭐ **DP** — you can collapse without enumerating |

**Why?** ⭐ **Because a count doesn't care *which* path.** Two different paths reaching the same state are
interchangeable, so you can **merge them into one number and throw the paths away.** ⭐ **That collapse is
exactly what makes DP polynomial instead of exponential** — and it's why you can't do it when the question
demands the paths themselves.

---

## 2. The method (not a template — a procedure)

⭐ **Do not try to write the DP array first. That's why DP feels impossible.** Follow this every time:

**Step 1 — Write the brute-force recursion.** Don't optimise. Just answer: *what choices do I have here?*
```python
def rob(nums):
    def dfs(i):
        if i >= len(nums): return 0
        return max(nums[i] + dfs(i + 2),    # rob this house, skip the next
                   dfs(i + 1))              # skip this house
    return dfs(0)
```
**Step 2 — Add a cache.** ⭐ **One decorator. You are now doing DP.**
```python
from functools import cache
@cache
def dfs(i): ...          # ⭐ O(2ⁿ) → O(n). Genuinely that easy.
```
**Step 3 — (Optional) Convert to a bottom-up table.** Only if asked, or if recursion depth is a problem.
```python
def rob(nums):
    prev = curr = 0
    for n in nums:
        prev, curr = curr, max(curr, prev + n)     # ⭐ space optimised to O(1)
    return curr
```

⭐ **Steps 1→2 is 90% of interview DP, and it's mechanical.** ⭐ **Top-down memoisation is a perfectly
good answer** — say *"I'll write the recursion and memoise; I can convert to bottom-up if you'd like."*
That's a *strong* answer, not a lesser one, and it gets you to correct in a third of the time.

**⭐ The state question — the only real thinking:** *"What do I need to know to solve the rest?"*
That set of things **is** your state, and it's your function's parameters.
- Rob houses → `i` (which house). 1-D.
- Coin change → `amount`. 1-D.
- Edit distance → `(i, j)` (positions in both strings). 2-D.
- Buy/sell with cooldown → `(i, holding?)` — ⭐ **the state isn't always an index.**
- Knapsack → `(i, remaining_capacity)`. 2-D.

⭐ **Nearly every "I'm stuck on DP" is actually "I picked the wrong state."** When you're stuck, don't
stare at the recurrence — **ask the state question again.**

---

## 3. The six shapes

⭐ **This table is the topic.** Recognise the shape, and the recurrence writes itself:

| Shape | State | The move | Problems |
|---|---|---|---|
| ⭐ **1-D / linear** | `dp[i]` = best up to i | ⭐ **take it or skip it** | Climbing Stairs, House Robber, Max Subarray |
| ⭐ **Knapsack** | `dp[i][cap]` | take it (cap−w) or skip it | Coin Change, Partition Equal Subset, Target Sum |
| ⭐ **Two sequences** | `dp[i][j]` = i chars of A, j of B | ⭐ **match → diagonal; mismatch → best of neighbours** | LCS, Edit Distance, Distinct Subsequences |
| ⭐ **Grid** | `dp[r][c]` | come from above or from the left | Unique Paths, Min Path Sum |
| **Interval** | `dp[i][j]` = best on i..j | try every split point k | Burst Balloons, Matrix Chain |
| **State machine** | `dp[i][state]` | transitions between states | Stock problems with cooldown/fee |

⭐ **"Match → diagonal, mismatch → best of neighbours" is the entire two-sequence family** — LCS, edit
distance, and everything like them. Learn that one sentence and you've learned five problems.

**Coin Change (knapsack, the canonical):**
```python
def coin_change(coins, amount):
    dp = [float('inf')] * (amount + 1)
    dp[0] = 0                                   # ⭐ base case: 0 coins make 0
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a: dp[a] = min(dp[a], 1 + dp[a - c])
    return dp[amount] if dp[amount] != float('inf') else -1
```
⭐ **Read `dp[a] = min(dp[a], 1 + dp[a-c])` as a sentence:** *"the cheapest way to make `a` is one coin
plus the cheapest way to make what's left."* ⭐ **If you can say your recurrence as an English sentence,
it's right. If you can't, it isn't.** That's a genuinely reliable test.

**LIS — the O(n log n) one worth knowing:**
```python
import bisect
def lis(nums):
    tails = []                              # tails[k] = smallest tail of an increasing subseq of length k+1
    for n in nums:
        i = bisect.bisect_left(tails, n)    # ⭐ binary search (topic 06!) inside a DP
        if i == len(tails): tails.append(n)
        else:               tails[i] = n
    return len(tails)
```
⚠️ **`tails` is NOT the actual subsequence** — it's a bookkeeping trick. ⭐ **The O(n²) DP is the expected
answer; this is the follow-up.** Know both, and know which one they asked for.

---

## 4. Complexity

⭐ **The rule, and it's mechanical: `states × work per state`.**

| | |
|---|---|
| 1-D | O(n) states × O(1) = **O(n)** |
| 1-D with an inner loop | O(n) × O(n) = **O(n²)** |
| Two sequences | O(m·n) |
| Knapsack | ⚠️ **O(n · capacity)** — ⭐ **"pseudo-polynomial"**: it's polynomial in the *value* of the
capacity, not its bit-length. **Mention this; it's a real distinction and interviewers notice.** |
| Space | ⭐ **often reducible to O(1) or O(n)** — you usually only need the last row/two values |

⭐ **Space optimisation is the standard follow-up.** House Robber needs two variables, not an array.
Grid DP needs one row, not the whole grid. **Have it ready.**

---

## 5. Gotchas

- ⭐ **Don't start with the table. Start with the recursion.** ⭐ **This one habit is the difference
  between "DP is impossible" and "DP is mechanical."**
- ⚠️ **Base cases are where DP dies.** `dp[0] = 0` in Coin Change. Empty string in Edit Distance. ⭐ **Get
  them wrong and everything above is confidently wrong.**
- ⚠️ **`@cache` on a function taking a list → `TypeError: unhashable`.** Pass indices; use tuples.
- ⭐ **Wrong state → stuck.** Not "wrong recurrence". Ask the state question again.
- ⚠️ **Coin Change loop order:** coins outer / amount inner = **combinations**. Amount outer / coins inner
  = **permutations**. ⭐ **The same two loops in a different order solve two different problems.** This is
  the sneakiest bug in DP.
- ⚠️ **Recursion depth** — memoised recursion on n=10⁵ blows Python's stack. Go bottom-up.
- ⭐ **"Subsequence" (can skip) vs "subarray" (contiguous).** Subarray → often sliding window (topic 04) or
  Kadane. **That word again — read it.**

---

## 6. The problems

| Problem | Shape |
|---|---|
| ⭐ **Climbing Stairs** | ⭐ 1-D. **The "hello world" of DP — it's Fibonacci.** |
| **Min Cost Climbing Stairs** | 1-D |
| ⭐ **House Robber I & II** | ⭐ 1-D take/skip. II = circular → run I twice. |
| ⭐ **Coin Change** | ⭐ **knapsack. The canonical. Do it properly.** |
| **Coin Change II** | ⚠️ counting — **loop order matters** (§5) |
| **Partition Equal Subset Sum** | subset-sum knapsack |
| **Target Sum** | knapsack with signs |
| ⭐ **Longest Increasing Subsequence** | O(n²) DP, ⭐ **O(n log n) follow-up** |
| ⭐ **Longest Common Subsequence** | ⭐ **the two-sequence template** |
| ⭐ **Edit Distance** | ⭐ **the classic hard. Three choices per cell.** |
| **Unique Paths / Min Path Sum** | grid |
| ⭐ **Maximum Subarray (Kadane)** | 1-D — ⭐ *"extend or restart?"* |
| **Word Break** | 1-D + a set |
| **Decode Ways** | 1-D with fiddly base cases |
| **Best Time to Buy/Sell with Cooldown** | ⭐ state machine |
| **Longest Palindromic Substring** | expand-around-centre is simpler than the DP |
| **Burst Balloons** | ⚠️ interval DP. Genuinely hard. |

⭐ **If you do four: Climbing Stairs, House Robber, Coin Change, Longest Common Subsequence.** ⭐ **Those
four ARE the six shapes' core** — and 80% of interview DP is a costume over one of them.

---

## 7. Key Takeaways

- ⭐ **DP is backtracking that remembers.** Recursion → notice the recomputation → `@cache`. **Mechanical.**
- ⭐ **"Count the ways" or "the best way" → DP. "Find all the ways" → backtracking.** ⭐ **DP works because
  a count doesn't care which path** — you merge and discard.
- ⭐ **The only real thinking is the state: "what do I need to know to solve the rest?"** Stuck = wrong
  state, not wrong recurrence.
- ⭐ **Top-down memoisation is a strong interview answer.** Offer bottom-up as a conversion.
- ⭐ **Six shapes.** ⭐ **"Match → diagonal, mismatch → best of neighbours" is the whole two-sequence
  family.**
- ⭐ **Say your recurrence as an English sentence.** If you can't, it's wrong.
- ⭐ **Complexity = states × work per state.** ⭐ **Knapsack is pseudo-polynomial — say so.**
- ⚠️ **Base cases** · ⚠️ **loop order changes the problem** · ⚠️ **`@cache` needs hashable args** ·
  ⭐ **space optimisation is the standard follow-up.**

---

## 8. Check Your Understanding

1. ⭐ **"DP is backtracking that remembers" — what are the three steps?**
2. ⭐ **Why can DP count paths in polynomial time when backtracking can't enumerate them that fast?**
3. ⭐ **What's the state question?** Why is "stuck on DP" usually a state problem?
4. Optimal substructure + overlapping subproblems. What has the first but not the second?
5. ⭐ **Say Coin Change's recurrence as an English sentence.**
6. Coin Change II: what do the two loop orders each compute? Why?
7. ⭐ **What's the two-sequence rule in one sentence?** Name three problems it solves.
8. Why is knapsack "pseudo-polynomial"? Why does anyone care?
9. ⭐ **House Robber in O(1) space — what are the two variables?**
10. Kadane's in one sentence — what's the choice at each element?
11. Why does `@cache` throw on a list argument? Fix?
12. ⭐ **"Longest increasing subsequence" vs "longest increasing subarray" — different patterns. Why?**
13. LIS in O(n log n): what is `tails`, and why is it *not* the answer subsequence?

**Do this now:**
- ⭐ **Climbing Stairs.** Write the naive recursion. **Time it for n=40 and watch it hang.** Add `@cache`.
  **Watch it return instantly.** ⭐ **That ten-second experiment is the entire concept of DP, felt rather
  than read.** Do it. It's worth more than this whole note.
- Then **House Robber** the same way: recursion → cache → two variables. **Three versions, same problem.**
- ⭐ Then **Coin Change**, 25-minute timer. Log it. It'll come back in three days — and DP is *exactly*
  the topic that evaporates without spaced repetition.

---

### What's next
→ **13 · Greedy, Intervals & Bit Manipulation** — the last of the patterns, including the one you must
*prove* before you're allowed to use it.

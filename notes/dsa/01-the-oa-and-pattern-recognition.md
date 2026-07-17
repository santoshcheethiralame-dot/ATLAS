# 01 · The OA & Pattern Recognition

> ⭐ **Read this track differently from every other track in ATLAS.**
>
> The other tracks are for **understanding**. This one is for **recognition**. You are not trying to
> understand arrays. You are trying to look at a problem you have never seen, and **within 60 seconds**
> know which of ~17 shapes it is.
>
> ⭐ **Read a note once. Then close it and go drill.** Reading about DSA does not make you good at DSA any
> more than reading about swimming makes you float. **These notes are the map. `/dsa-drill` is the pool.**

---

## 1. What the OA is actually testing

An online assessment gives you 2–4 problems and 60–90 minutes. It looks like a test of intelligence.
**It isn't.** It's a test of **retrieval speed under time pressure**.

Here is what actually happens in the room:

| Time | The prepared candidate | The unprepared candidate |
|---|---|---|
| 0:00–0:02 | reads, spots the signal: *"distinct chars, contiguous → sliding window"* | reads, starts thinking about the problem |
| 0:02–0:05 | writes the window template **from memory** | tries a nested loop, reasons about it |
| 0:05–0:15 | fills in the specifics, handles edges | debugs the nested loop, realises it's O(n²) |
| 0:15–0:25 | done, tests, submits | starts over with 40 minutes left and rising panic |

⭐ **The gap between those two people is not IQ. It's that one of them had already seen 8 sliding-window
problems and the other had seen zero.** Everything in this track exists to move you into the left column.

**The corollary that people hate:** ⭐ **there is no clever shortcut.** No amount of reading substitutes for
having *personally struggled with* and *solved* the problems. What reading buys you is that your reps land
on the right thing instead of feeling random.

---

## 2. The core skill: recognition, not invention

Beginners think interview problems are creative puzzles requiring insight. **They are not.** They are
**~17 templates in costumes.**

⭐ **The single most valuable habit you can build: after solving any problem, ask "what was the SIGNAL?"**
Not "what was the answer" — the **signal**. What in the problem statement should have told me, before I
wrote a line, which pattern this was?

This is the whole game. Here is the table this track builds toward — **the thing you want in your head
by autumn**:

| The problem says... | The pattern is probably |
|---|---|
| "find a pair / count occurrences / seen before" | ⭐ **Hashing** |
| **"sorted array"** + find a pair/triplet | ⭐ **Two Pointers** |
| **"sorted"** + "find a value / boundary / minimum X that works" | ⭐ **Binary Search** |
| **"contiguous"** subarray/substring + longest/shortest/max | ⭐ **Sliding Window** |
| "next greater/smaller element", "valid parentheses" | ⭐ **Monotonic Stack** |
| "cycle in a list", "middle of a list", O(1) space | ⭐ **Fast & Slow Pointers** |
| "top K", "K largest/smallest", "median of a stream" | ⭐ **Heap** |
| "all combinations / permutations / subsets" | ⭐ **Backtracking** |
| "grid", "islands", "shortest path in unweighted", "connected" | ⭐ **BFS/DFS** |
| "prerequisites", "ordering", "dependencies" | ⭐ **Topological Sort** |
| "count the ways", "min/max cost to reach", overlapping subproblems | ⭐ **DP** |
| "merge/insert/overlap" + intervals | ⭐ **Sort by start, then sweep** |
| "prefix / word starts with" | ⭐ **Trie** |

⚠️ **Do not memorise this table now.** It'll be noise. It becomes *yours* only after the reps — at which
point you'll find you already knew it.

---

## 3. Complexity, said out loud

You will state complexity in every single interview. Know this cold — it's free marks:

| Structure | Access | Search | Insert | Delete |
|---|---|---|---|---|
| Array | O(1) | O(n) | O(n) | O(n) |
| Hash map | — | **O(1)** avg | **O(1)** avg | **O(1)** avg |
| Sorted array | O(1) | **O(log n)** | O(n) | O(n) |
| Linked list | O(n) | O(n) | **O(1)**\* | **O(1)**\* |
| Binary heap | — | O(n) | **O(log n)** | **O(log n)** (min) |
| Balanced BST | — | O(log n) | O(log n) | O(log n) |

\* *once you already hold the node — finding it is the O(n) part. This distinction trips people up.*

⭐ **The constraint tells you the answer.** This is a genuinely under-used trick:

| n ≤ | Expected complexity | Meaning |
|---|---|---|
| 10–12 | O(n!) / O(2ⁿ) | **backtracking is expected** — they're telling you |
| ~5,000 | O(n²) | nested loop is fine, **stop trying to be clever** |
| ~10⁵–10⁶ | ⭐ **O(n) or O(n log n)** | **the most common case** — hash map, sort, or sliding window |
| ~10⁹ | O(log n) or O(1) | binary search or maths |

⚠️ **Read the constraints before you think.** `n ≤ 10` and `n ≤ 10⁶` are *different problems* wearing the
same words, and the constraints are the only thing that tells you which you're in.

---

## 4. How to actually practise

⭐ **The rule that matters most: a problem you looked up the answer to is a problem you have not solved.**
It feels like progress. It is not. Your brain files "I understood that explanation" under *learning*, and
it is nothing of the sort — recognition of someone else's solution is not retrieval of your own.

**The loop:**

1. **Read the constraints first.** (§3 — they narrow the space before you've done any thinking.)
2. **Set a timer.** Easy 15 min · Medium 25 min · Hard 40 min.
3. **Brute force out loud first.** Always. It's your safety net, and in a real interview it's *marks*.
4. **Struggle to the timer.** ⭐ **The struggle IS the learning.** Skipping it to read the editorial is
   like watching someone else lift weights.
5. **Timer up → read the solution.** Not before. Then ⭐ **close it and re-implement from scratch.**
6. **Ask: what was the signal?** Write it down. This is the rep that compounds.
7. **Come back in 3 days.** If you can't re-solve it, you never learned it — you just recognised it.

**Step 7 is why the ledger exists.** ⭐ **Everything you "learn" and don't revisit decays within a week.**
Spaced repetition isn't a productivity aesthetic; it's the only known defence against that.

---

## 5. Your setup

**Pick one language and stop thinking about it.** ⭐ **Python** unless you have a reason. `dict`, `set`,
`heapq`, `collections.deque`, slicing — you're writing less code, so you have more minutes for thinking,
and fewer places to bleed bugs.

**Know these before the timer starts** — not during:
```python
from collections import defaultdict, Counter, deque
import heapq, bisect

counts  = Counter(nums)               # frequency map in one line
graph   = defaultdict(list)           # no KeyError, no setdefault
q       = deque([start]); q.popleft() # ⭐ O(1) — list.pop(0) is O(n) and will TLE you
heapq.heappush(h, x); heapq.heappop(h)  # ⚠️ MIN-heap only. Push -x for max.
bisect.bisect_left(arr, x)            # binary search, already written for you
```

⚠️ **`list.pop(0)` in a BFS is the single most common silent TLE in Python.** It looks correct, it *is*
correct, and it turns your O(V+E) into O(V²). Use `deque`.

---

## 6. Key Takeaways

- ⭐ **The OA tests retrieval speed, not intelligence.** The prepared candidate isn't smarter — they've
  already seen eight of these.
- ⭐ **Recognition, not invention.** ~17 patterns in costumes. **After every problem ask "what was the
  SIGNAL?"** — not "what was the answer."
- ⭐ **The constraints tell you the complexity, and the complexity tells you the pattern.** `n ≤ 12` means
  backtracking. `n ≤ 10⁶` means O(n) or O(n log n). **Read them first.**
- ⭐ **A problem you looked up is a problem you have not solved.** Struggle to the timer, *then* read, then
  **re-implement from scratch with the tab closed.**
- ⭐ **Reading this track is not practice.** The notes are a map so your reps land on the right thing. The
  reps are the thing.
- **Python. `deque` not `list.pop(0)`. `heapq` is a min-heap.** Know your tools cold before the clock runs.

---

## 7. Check Your Understanding

1. ⭐ **Why is a problem you read the editorial for not a problem you've solved?** What does it feel like?
2. The constraint says `n ≤ 10`. What does that tell you before you've read the problem body?
3. `n ≤ 10⁵`. What complexities are on the table? Which are ruled out?
4. What's the signal for sliding window? For two pointers? What word distinguishes them?
5. ⭐ **Why do you brute force out loud first, even when you already see the optimal solution?**
6. What's the difference between "insert into a linked list is O(1)" and the honest version?
7. Why does `list.pop(0)` in a BFS pass your local tests and fail the OA?
8. ⭐ **You solved a Medium on Tuesday. It's Friday. What can you actually still do?** Be honest.

**Do this now:**
- ⭐ Open `/dsa-drill`. **The ledger is empty.** Do one problem. Grade it honestly — "hint" is not "clean",
  and the whole system is worthless the moment you start rounding up.
- Take **any** problem you've already solved. Don't re-solve it. Just write one line: **what was the
  signal?** That's the rep that makes the next 100 problems cheaper.
- Bookmark the [Big-O cheat sheet](https://www.bigocheatsheet.com/). You'll want the table in §3 automatic.

---

### What's next
→ **02 · Arrays & Hashing** — the pattern under a third of all interview problems, and the one people
skip because it sounds too basic.

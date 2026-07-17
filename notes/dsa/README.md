# DSA Patterns — Detailed Notes

Seventeen patterns, grouped into thirteen topics. **Recognition, not tutorials.** Every note is built the
same way: *what's the signal · the template · the complexity · the gotchas · the problems.*

> ⭐ **Read this track differently from every other track in ATLAS.** The others are for **understanding**.
> This one is for **recognition** — looking at a problem you've never seen and knowing, within 60 seconds,
> which of ~17 shapes it is.
>
> ⭐ **These notes are the map. [`/dsa-drill`](../../../../.claude/skills/dsa-drill/SKILL.md) is the pool.**
> Reading about DSA no more makes you good at DSA than reading about swimming makes you float. **Read a
> note once, close it, go drill.** The ledger lives at `os\wiki\dsa-ledger.md` and the problem list at
> `os\references\dsa-curriculum.md`.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [The OA & Pattern Recognition](01-the-oa-and-pattern-recognition.md) | ⭐ **The OA tests retrieval speed, not intelligence** · **the recognition table** · ⭐ **the constraints tell you the complexity** · ⭐ **a problem you looked up is a problem you have not solved** |
| 02 | [Arrays & Hashing](02-arrays-and-hashing.md) | ⭐ **A hash map is O(1) memory of the past** · nested loop → hash map · ⚠️ **ask before you record** · ⭐ **inventing the key** · ⭐ **prefix sums** |
| 03 | [Two Pointers](03-two-pointers.md) | ⭐ **Exploiting order to discard half the space** · ⭐ **wants indices → hash; wants values → sort** · 3Sum's reduction · fast & slow · read/write |
| 04 | [Sliding Window](04-sliding-window.md) | ⭐ **"Contiguous" is the word** · the three blanks · ⚠️ **`while` not `if`** · ⚠️ **max/min polarity flip** · ⭐ **`exactly K = atMost(K) − atMost(K−1)`** |
| 05 | [Stack & Monotonic Stack](05-stack-and-monotonic-stack.md) | ⭐ **"Nearest bigger/smaller element" = monotonic stack** · elements waiting for an answer · two knobs, four variants · ⭐ **monotonic deque** |
| 06 | [Binary Search](06-binary-search.md) | ⭐ **The precondition is monotonicity, not sortedness** · ⭐ **learn ONE template** · ⭐ **binary search on the ANSWER** · the nine-year Java bug |
| 07 | [Linked Lists](07-linked-lists.md) | ⭐ **Save before you overwrite** · save/flip/advance/advance · ⭐ **the dummy head deletes your edge cases** · ⭐ **Floyd's phase 2 (with the proof)** |
| 08 | [Trees, BSTs & Tries](08-trees-bsts-and-tries.md) | ⭐ **Base case, recurse, combine — don't trace the stack** · ⭐ **"level" → BFS** · ⭐ **inorder on a BST is sorted** · ⚠️ **the Validate-BST trap** · ⭐ **return one, track another** |
| 09 | [Heaps & Priority Queues](09-heaps-and-priority-queues.md) | ⭐ **"Top K" = heap** · ⭐ **K largest uses a MIN-heap** · ⚠️ **negate both ways, tiebreak your tuples** · ⭐ **two heaps for the median** |
| 10 | [Backtracking](10-backtracking.md) | ⭐ **`n ≤ 12` is an invitation** · ⭐ **"find ALL" → backtrack; "count" → DP** · choose/explore/**un-choose** · ⚠️ **`path[:]`** · `start` vs `used[]` |
| 11 | [Graphs](11-graphs.md) | ⭐ **A grid is a graph — noticing is the skill** · ⭐ **unweighted shortest = BFS** · ⭐ **Dijkstra is BFS with a heap** · topo sort's free cycle check · Union-Find |
| 12 | [Dynamic Programming](12-dynamic-programming.md) | ⭐ **DP is backtracking that remembers** · recursion → `@cache` → done · ⭐ **the state question** · ⭐ **six shapes** · ⚠️ **loop order changes the problem** |
| 13 | [Greedy, Intervals & Bit Manipulation](13-greedy-intervals-and-bit-manipulation.md) | ⭐ **Prove your greedy or it's DP** · ⭐ **sort by start = merge, by end = schedule** · ⭐ **line sweep** · ⭐ **XOR** |

**Recurring threads:** ⭐ **recognition beats invention — ~17 templates in costumes** · ⭐ **read the
constraints first; they name the complexity, and the complexity names the pattern** · ⭐ **one word decides
the pattern** ("sorted", "contiguous", "subsequence", "level", "all" vs "count") · ⭐ **amortised O(n) —
each element enters once and leaves once** (windows, monotonic stacks, Union-Find) · ⭐ **after every
problem ask "what was the SIGNAL?", not "what was the answer"** · ⭐ **none of it survives without the reps.**

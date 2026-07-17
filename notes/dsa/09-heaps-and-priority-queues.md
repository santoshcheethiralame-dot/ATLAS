# 09 · Heaps & Priority Queues

> **A small topic with an outsized hit rate.** One signal — **"top K"** — and one library call.
>
> ⭐ **The one idea: a heap gives you the minimum in O(1) and maintains itself in O(log n) — without ever
> fully sorting.** Sorting answers *"what's the whole order?"* You only asked *"what's the smallest?"*
> **Sorting is doing far more work than you paid for.**

---

## 1. Recognise it

⭐ **The signal:**
- ⭐ **"top K" / "K largest" / "K smallest" / "K closest" / "K most frequent"** — ⭐ **the letter K next to
  a superlative is the loudest heap signal there is**
- "**median** of a stream" → two heaps (§2)
- "merge **k** sorted things"
- "**schedule** / process by priority / next task"
- "**stream**" — data arrives over time and you can't sort what you haven't seen yet
- ⭐ **Dijkstra's algorithm** (topic 11) — it's a heap with a graph attached

⚠️ **The counter-signal:** if K ≈ n, **just sort.** A heap is for **K ≪ n**. ⭐ **Say the trade out loud:**
*"Sorting is O(n log n); a size-K heap is O(n log K). With K=10 and n=10⁶ that's a real win."*

---

## 2. The templates

**⚠️ Python's `heapq` is a MIN-heap. There is no max-heap. Internalise this now, not at minute 20:**
```python
import heapq
h = []
heapq.heappush(h, 3); heapq.heappush(h, 1)
heapq.heappop(h)          # → 1  (smallest)
h[0]                      # ⭐ peek, O(1), without popping
heapq.heapify(arr)        # ⭐ O(n) — NOT O(n log n). Cheaper than pushing one by one.
```

**⭐ Max-heap: negate on the way in and on the way out.**
```python
heapq.heappush(h, -x)
biggest = -heapq.heappop(h)     # ⚠️ forgetting either negation is THE heap bug
```

**⭐ Top K — and the counter-intuitive bit:**
```python
def k_largest(nums, k):
    h = []
    for n in nums:
        heapq.heappush(h, n)              # ⭐ a MIN-heap...
        if len(h) > k: heapq.heappop(h)   # ⭐ ...and we evict the SMALLEST
    return h                              # the k largest survive
```
⭐ **"K largest uses a MIN-heap" feels backwards and is the crux of this topic.** The heap holds your
current best K. The thing you want to *throw away* is the weakest of them — and a min-heap hands you the
weakest in O(1). ⭐ **The heap's root is the bouncer: "are you better than my worst?"**

**K most frequent — two patterns stacked:**
```python
from collections import Counter
def top_k_frequent(nums, k):
    counts = Counter(nums)                          # topic 02
    return heapq.nlargest(k, counts, key=counts.get)   # ⭐ nlargest exists. Use it.
```
⚠️ **The follow-up is "can you do better than O(n log k)?"** → ⭐ **bucket sort: index buckets by
frequency (max n), walk down from the top. O(n).** Have that ready — they *will* ask.

**⭐ Two heaps — median of a stream:**
```python
class MedianFinder:
    def __init__(self):
        self.small = []   # ⭐ MAX-heap (negated) — the smaller half
        self.large = []   # ⭐ MIN-heap          — the larger half

    def addNum(self, n):
        heapq.heappush(self.small, -n)                          # always land in small
        heapq.heappush(self.large, -heapq.heappop(self.small))  # ⭐ pass its max to large
        if len(self.large) > len(self.small):                   # ⭐ rebalance
            heapq.heappush(self.small, -heapq.heappop(self.large))

    def findMedian(self):
        if len(self.small) > len(self.large): return -self.small[0]
        return (-self.small[0] + self.large[0]) / 2
```
⭐ **The idea is genuinely lovely: keep the data cut in half, with the two heaps facing each other at the
cut.** The max of the small half and the min of the large half are *right next to the median* — both O(1)
away. **The push-then-pass-then-rebalance dance keeps the invariant without any case analysis.**

**Merge k sorted lists (topic 07's loose end):**
```python
def merge_k(lists):
    h = [(l.val, i, l) for i, l in enumerate(lists) if l]   # ⚠️ i breaks ties — see §4
    heapq.heapify(h)
    dummy = tail = ListNode()
    while h:
        val, i, node = heapq.heappop(h)
        tail.next = node; tail = node
        if node.next: heapq.heappush(h, (node.next.val, i, node.next))
    return dummy.next
```
⭐ **O(N log k)** — the heap only ever holds k items, one per list.

---

## 3. Complexity

| | |
|---|---|
| Push / pop | **O(log n)** |
| ⭐ **Peek (`h[0]`)** | ⭐ **O(1)** — the whole point |
| ⭐ **`heapify(arr)`** | ⭐ **O(n)** — *not* O(n log n). Surprises people; know it. |
| Top K of n | ⭐ **O(n log K)** vs O(n log n) for a sort |
| Merge k lists | O(N log k) |
| ⚠️ Search for an arbitrary element | ⚠️ **O(n)** — a heap is **not** a search structure |

⚠️ **A heap is only partially ordered.** Parent ≤ children, and that's *all*. ⭐ **Siblings have no
relationship. `h[1]` is not the second smallest.** People assume a heap is a sorted array and it isn't —
it's a tree flattened into one.

---

## 4. Gotchas

- ⚠️ **`heapq` is min-only. Negate for max — on the way in AND out.** The single most common heap bug.
- ⚠️ **Ties on tuples explode.** `heappush(h, (priority, some_object))` → when priorities tie, Python
  compares the objects, and `ListNode < ListNode` is a `TypeError`. ⭐ **Insert a unique tiebreaker in the
  middle: `(priority, counter, obj)`.** You'll hit this in Merge k Lists and Task Scheduler.
- ⭐ **`heapify` is O(n).** Building by pushing n times is O(n log n). Free win.
- ⭐ **K largest → min-heap. K smallest → max-heap.** Backwards from instinct. Re-read §2 until it sticks.
- ⚠️ **Don't sort when you only need the top.** And ⚠️ **don't heap when K ≈ n** — then sorting wins.
- ⭐ **`heapq.nlargest` / `nsmallest` exist** and are optimised. Use them unless asked to implement.
- ⚠️ **`h[1]` is not the second smallest.** A heap is not a sorted array.

---

## 5. The problems

| Problem | Why |
|---|---|
| **Kth Largest Element in a Stream** | the size-K heap, plainest |
| **Last Stone Weight** | max-heap → the negation drill |
| ⭐ **K Closest Points to Origin** | ⭐ heap on a *computed* key (skip the `sqrt` — monotonic!) |
| ⭐ **Kth Largest Element in an Array** | heap, **or** quickselect (⭐ **the O(n) follow-up**) |
| ⭐ **Top K Frequent Elements** | Counter + heap → ⭐ **bucket sort follow-up** |
| **Task Scheduler** | greedy + heap; ⚠️ tiebreakers |
| **Design Twitter** | ⭐ heap-merge of feeds. Design + heap. |
| ⭐ **Find Median from Data Stream** | ⭐ **two heaps. The one worth real time.** |
| ⭐ **Merge k Sorted Lists** | O(N log k) |
| **Reorganize String** | max-heap greedy |
| **Sliding Window Median** | two heaps + lazy deletion — genuinely hard |
| ⭐ **Network Delay Time** | ⭐ Dijkstra — **the heap you'll actually reuse.** Sets up topic 11. |

⭐ **If you do three: Top K Frequent, Find Median from Data Stream, Merge k Sorted Lists.**

---

## 6. Key Takeaways

- ⭐ **"Top K" + a superlative = heap.** The loudest, cleanest signal in the track.
- ⭐ **A heap answers "what's the smallest?" without answering "what's the whole order?"** That's why
  O(n log K) beats O(n log n) — you're not paying for information you didn't ask for.
- ⭐ **K largest uses a MIN-heap.** The root is the bouncer: *"are you better than my worst?"*
- ⚠️ **`heapq` is min-only — negate both ways.** ⚠️ **Add a tiebreaker to tuples** or Python compares your
  objects and throws.
- ⭐ **`heapify` is O(n).** ⚠️ **Peek is O(1); arbitrary search is O(n)** — it's not a search structure, and
  `h[1]` is not the second smallest.
- ⭐ **Two heaps facing each other at the cut = O(1) median of a stream.**
- ⭐ **Know the follow-ups: bucket sort for Top-K-Frequent, quickselect for Kth-Largest.** Both are O(n),
  both get asked.
- ⚠️ **K ≈ n? Just sort.**

---

## 7. Check Your Understanding

1. ⭐ **Why is a heap better than sorting for "top 10 of a million"?** Give both complexities.
2. ⭐ **Why does "K largest" use a MIN-heap?** What is the root *for*?
3. What does `heapq` not have, and what's the workaround? Where do people forget it?
4. ⭐ **Why is `heapify` O(n) and not O(n log n)?**
5. ⭐ **You push `(count, node)` and get `TypeError: '<' not supported`. What happened? Fix?**
6. Is `h[1]` the second smallest? Why not?
7. ⭐ **Explain the two-heaps median.** Why does the median always sit at the boundary?
8. ⭐ **Top K Frequent in O(n) — what's the trick?**
9. Kth Largest in O(n) average — what's the algorithm?
10. K Closest Points — why can you skip the square root?
11. When is a heap the *wrong* choice?

**Do this now:**
- ⭐ **Top K Frequent Elements** in 25 minutes, heap version. Then ⭐ **do the bucket-sort O(n) version.**
  The follow-up is not optional; it's the actual question.
- ⭐ **Find Median from Data Stream.** Take 40 minutes. **Draw the two heaps facing each other.** When the
  invariant clicks, this becomes one of the prettiest things in the track.

---

### What's next
→ **10 · Backtracking** — where "try everything" becomes a disciplined template instead of a mess, and
where `n ≤ 12` in the constraints is an open invitation.

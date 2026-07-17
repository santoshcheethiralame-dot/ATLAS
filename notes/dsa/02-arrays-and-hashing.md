# 02 · Arrays & Hashing

> **The most skipped pattern, and the highest-yield one.** It sounds too basic to study, so people rush
> past it to DP — and then lose OA points on a problem that was a `Counter` and a loop.
>
> ⭐ **The one idea: a hash map buys you O(1) memory of the past.** Almost every "find the pair", "seen
> before", "count the thing" problem is *"what if I just remembered what I already saw?"*

---

## 1. Recognise it

⭐ **The signal — any of these, in 10 seconds:**
- "find **two** things that..." / "does a pair exist"
- "has this appeared **before**?" / "duplicate" / "unique"
- "**count** / frequency / most common"
- "**anagram**" (= same character counts)
- "**group** things that share a property"
- **⭐ The universal tell: your instinct is a nested loop.** A nested loop over the same array is *almost
  always* a hash map in disguise. **O(n²) → O(n).**

**The mental move:** you're at index `j`, and you want to know something about indices `0..j-1`.
⭐ **Don't loop back — you already walked past them. You should have written them down.**

---

## 2. The templates

**Seen-before (the whole pattern in five lines):**
```python
def two_sum(nums, target):
    seen = {}                        # value -> index
    for i, n in enumerate(nums):
        if target - n in seen:       # ⭐ ask about the past instead of looping back
            return [seen[target - n], i]
        seen[n] = i                  # ⭐ record AFTER asking — else n pairs with itself
    return []
```
⚠️ **The order of those two lines is the bug.** Ask first, then record. Swap them and `[3,4], target=6`
returns `[0,0]`.

**Counting:**
```python
from collections import Counter
def is_anagram(s, t):
    return Counter(s) == Counter(t)      # ⭐ "anagram" always means "compare frequency maps"
```

**Grouping — the key is the invariant:**
```python
from collections import defaultdict
def group_anagrams(strs):
    groups = defaultdict(list)
    for s in strs:
        key = tuple(sorted(s))           # ⭐ same letters → same key. THIS is the whole trick.
        groups[key].append(s)
    return list(groups.values())
```
⭐ **The skill in grouping problems is inventing the key** — the canonical form that's identical for
everything in a group. Sorted letters. A tuple of counts. `(row//3, col//3)`. Find the key, the problem
dissolves.

**⭐ Prefix sums — the one worth actually learning:**
```python
def subarray_sum_k(nums, k):
    count, total = 0, 0
    seen = {0: 1}                        # ⭐ {0:1} handles prefixes that ARE the answer
    for n in nums:
        total += n
        count += seen.get(total - k, 0)  # a past prefix that makes this window sum to k
        seen[total] = seen.get(total, 0) + 1
    return count
```
**The idea:** `sum(i..j) = prefix[j] - prefix[i-1]`. So "does a subarray sum to k?" becomes
**"have I seen the prefix `total - k` before?"** — which is just two-sum again.
⚠️ **Why not sliding window?** With negative numbers, growing the window can *shrink* the sum, so the
window has no valid shrink rule. **Prefix sums don't care.** *(Topic 04 revisits this from the other side.)*

---

## 3. Complexity

| | |
|---|---|
| Hash lookup / insert | **O(1)** average, O(n) worst (all collide — ignore for interviews) |
| Whole pattern | ⭐ **O(n) time, O(n) space** — you are explicitly buying speed with memory |
| Counter / grouping | O(n·k), k = element size |

⭐ **Say this out loud in the interview: "I'll trade O(n) space for O(n) time."** It shows you know it's a
trade, not a free lunch. That sentence is worth marks.

---

## 4. Gotchas

- ⚠️ **Ask before you record** (§2). The most common bug in the most common problem.
- ⚠️ **Keys must be hashable.** `list` isn't → use `tuple(...)`. This bites everyone once.
- ⚠️ **`set` vs `dict`:** need only membership → `set`. Need the *index* or a count → `dict`.
- ⚠️ **`dict` preserves insertion order** in modern Python. Convenient, but don't *rely* on it as a sort.
- ⭐ **Two-sum on a SORTED array is not this pattern** — it's two pointers (topic 03), O(1) space. **The
  word "sorted" changes the answer.** Interviewers add it deliberately to see if you notice.

---

## 5. The problems

| Problem | Why |
|---|---|
| **Contains Duplicate** | the `set` in one line |
| ⭐ **Two Sum** | *the* canonical seen-before |
| **Valid Anagram** | frequency map |
| ⭐ **Group Anagrams** | inventing the key |
| **Top K Frequent Elements** | Counter → then heap or bucket sort *(revisits in topic 09)* |
| **Product of Array Except Self** | prefix × suffix, no division — ⭐ genuinely teaches prefix thinking |
| ⭐ **Longest Consecutive Sequence** | the trick: **only start counting from a number with no left neighbour** |
| **Valid Sudoku** | three hash sets and a clever key: `(r//3, c//3)` |
| ⭐ **Subarray Sum Equals K** | prefix sums — the one that generalises furthest |
| **Encode and Decode Strings** | design, not tricks |

⭐ **If you do three: Two Sum, Group Anagrams, Subarray Sum Equals K.** They're the three mental moves —
remember the past, invent a key, prefix-sum.

---

## 6. Key Takeaways

- ⭐ **A hash map is O(1) memory of the past.** Nested loop over one array → hash map. **O(n²) → O(n).**
- ⭐ **Ask, then record.** Swapping those two lines is the classic Two Sum bug.
- ⭐ **Grouping = inventing the canonical key.** Sorted letters, a count tuple, `(r//3, c//3)`. Find the
  key and the problem is already solved.
- ⭐ **Prefix sums turn "subarray sums to k" into "have I seen this prefix?"** — i.e. into two-sum. It's the
  tool that survives negative numbers, which is exactly where sliding window dies.
- **You're trading O(n) space for O(n) time. Say so out loud.**
- ⭐ **"Sorted" is a signal, not decoration** — it means two pointers, not hashing.

---

## 7. Check Your Understanding

1. ⭐ **Why does a nested loop over one array almost always mean a hash map?**
2. In Two Sum, why must the lookup come before the insert? What breaks?
3. What's the key for grouping anagrams? What makes a good grouping key in general?
4. ⭐ **Explain prefix sums to someone in two sentences.** Why is `seen = {0: 1}` and not `{}`?
5. Why does Subarray Sum Equals K need prefix sums instead of sliding window?
6. Why can't a `list` be a dict key? What do you use instead?
7. ⭐ **Two Sum, but the array is sorted. What changes and why?**
8. Longest Consecutive Sequence: what's the trick that makes it O(n) instead of O(n log n)?

**Do this now:**
- ⭐ Solve **Two Sum** without looking. 25-minute timer. Then **close it and write Subarray Sum Equals K.**
  If you can't, you learned Two Sum's *answer*, not its *idea*.
- Log both in the ledger. `/dsa-drill` will bring them back in three days, which is precisely when you'd
  have forgotten them.

---

### What's next
→ **03 · Two Pointers** — what "sorted" is trying to tell you, and how to drop the O(n) space.

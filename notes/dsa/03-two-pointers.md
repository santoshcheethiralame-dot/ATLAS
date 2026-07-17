# 03 · Two Pointers

> ⭐ **The pattern that exploits order.** Topic 02's hash map remembers everything and pays O(n) space.
> Two pointers pays **O(1)** — but only works when the data is **sorted**, because sortedness lets you
> throw away half the possibilities without checking them.
>
> **The one idea: when you know which direction makes things bigger, you never have to search both ways.**

---

## 1. Recognise it

⭐ **The signal:**
- ⭐ **"sorted array"** + find a pair / triplet / closest — **the strongest signal in the whole track**
- "**palindrome**" (compare from both ends)
- "**reverse** / swap in place" / "**O(1) extra space**"
- "container / trapping / area between two lines" (converging)
- "**cycle** in a linked list" / "the **middle** node" → the *fast & slow* variant (§4)
- "remove duplicates **in place**" / "move zeroes" → the *read/write* variant (§4)

⚠️ **Sliding window is also two pointers** — but they move *the same direction* and maintain a *window*.
⭐ **The distinction that matters: converging (this topic) vs. same-direction window (topic 04).** If the
problem says **"contiguous"**, it's a window. If it says **"sorted"** and asks for a **pair**, it's this.

---

## 2. The templates

**Converging — the classic:**
```python
def two_sum_sorted(nums, target):
    l, r = 0, len(nums) - 1
    while l < r:
        s = nums[l] + nums[r]
        if s == target:  return [l, r]
        elif s < target: l += 1      # ⭐ need bigger; only moving l can help
        else:            r -= 1      # ⭐ need smaller; only moving r can help
    return []
```
⭐ **Why this is correct, and why you must be able to say it:** when `s < target`, `nums[l]` paired with
*anything* to the left of `r` is even smaller — so **`l` can never be part of the answer** and you discard
it forever. **Each step eliminates a whole row of the n² grid.** That's why O(n) beats O(n²) here, and
it only works *because it's sorted*. Interviewers ask "why is that correct?" precisely here.

**Palindrome:**
```python
def is_palindrome(s):
    l, r = 0, len(s) - 1
    while l < r:
        while l < r and not s[l].isalnum(): l += 1   # ⚠️ the inner l<r guards matter
        while l < r and not s[r].isalnum(): r -= 1
        if s[l].lower() != s[r].lower(): return False
        l, r = l + 1, r - 1
    return True
```

**⭐ Fast & slow (Floyd's) — a different animal, same family:**
```python
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:            # ⚠️ check BOTH — fast jumps two
        slow, fast = slow.next, fast.next.next
        if slow is fast: return True     # ⭐ in a cycle, fast gains 1/step → must collide
    return False
```
**Why it works:** inside a loop of length L, `fast` closes the gap by exactly 1 node per step. It can't
jump over `slow`. So collision is *guaranteed*, in O(n), with **O(1) space** — no hash set of visited nodes.

**Read/write (in-place filtering):**
```python
def remove_duplicates(nums):
    w = 1                                 # ⭐ write pointer: where the next keeper goes
    for r in range(1, len(nums)):         # read pointer: scans everything
        if nums[r] != nums[r-1]:
            nums[w] = nums[r]; w += 1
    return w
```
⭐ **Read/write is the in-place answer to every "remove/move/compact" problem.** Read runs ahead; write
lags behind at the frontier of what you're keeping. Once you see it, you see it everywhere.

**3Sum — sort, fix one, two-point the rest:**
```python
def three_sum(nums):
    nums.sort(); res = []                             # ⭐ sorting is what UNLOCKS the pattern
    for i in range(len(nums) - 2):
        if i > 0 and nums[i] == nums[i-1]: continue   # ⚠️ skip dup anchors
        l, r = i + 1, len(nums) - 1
        while l < r:
            s = nums[i] + nums[l] + nums[r]
            if s < 0:   l += 1
            elif s > 0: r -= 1
            else:
                res.append([nums[i], nums[l], nums[r]])
                l += 1
                while l < r and nums[l] == nums[l-1]: l += 1   # ⚠️ skip dup partners
    return res
```
⭐ **The move: reduce 3Sum to 2Sum by fixing one element.** That reduction is the actual insight, and it's
how kSum generalises. ⚠️ **The dedup lines are where everyone fails** — and note there are **two** of them.

---

## 3. Complexity

| | |
|---|---|
| Converging | **O(n)** time, ⭐ **O(1) space** — the whole selling point over hashing |
| With a sort first | **O(n log n)** — the sort dominates |
| 3Sum | **O(n²)** — outer loop × inner two-pointer |
| Fast & slow | O(n) time, ⭐ **O(1) space** (vs. O(n) for a visited set) |

⭐ **The trade vs. topic 02:** hashing = O(n) time, O(n) space, **works unsorted**. Two pointers = O(1)
space, **needs sorted**. If it's already sorted, two pointers wins. If sorting costs you O(n log n) and
hashing gets O(n), **hashing wins** — say that out loud.

---

## 4. Gotchas

- ⚠️ **`while l < r` not `l <= r`** for pair problems — `l == r` is one element paired with itself.
- ⚠️ **Fast & slow: check `fast and fast.next`**, in that order. Only checking `fast` → `None.next` crash.
- ⚠️ **3Sum dedup — both places.** Anchor dups *and* partner dups. Most-failed detail in the track.
- ⭐ **Sorting destroys original indices.** If the problem wants **indices**, you cannot sort → back to
  hashing. ⭐ **This is exactly why Two Sum (indices) is hashing and 3Sum (values) is two pointers** — a
  detail that looks arbitrary until you notice it, and then never does again.
- **Container With Most Water:** move the pointer at the **shorter** line. Why? The short line is the
  binding constraint — moving the tall one can never help, since width shrinks and height is still capped
  by the short one. ⭐ **Be ready to justify it; that's the entire question.**

---

## 5. The problems

| Problem | Why |
|---|---|
| **Valid Palindrome** | the simplest converge |
| ⭐ **Two Sum II (sorted)** | the canonical — and the contrast with Two Sum I |
| ⭐ **3Sum** | the reduction + the dedup pain. **Do this one properly.** |
| **3Sum Closest** | same shape, track a best |
| ⭐ **Container With Most Water** | greedy converge — *why* move the shorter one? |
| **Trapping Rain Water** | ⭐ the hard one. Converge with running max on both sides. |
| **Remove Duplicates from Sorted Array** | read/write |
| **Move Zeroes** | read/write again — notice it's the same code |
| ⭐ **Linked List Cycle / Cycle II** | fast & slow. **II** needs Floyd's second phase |
| **Find the Duplicate Number** | ⭐ **fast & slow on an ARRAY** — the sneakiest disguise here |

⭐ **If you do three: 3Sum, Container With Most Water, Linked List Cycle.** Reduction, greedy justification,
and the fast/slow trick.

---

## 6. Key Takeaways

- ⭐ **Two pointers exploits order to discard half the search space per step.** That's why it's O(n) — and
  why it needs sorted data.
- ⭐ **"Sorted" in the problem statement is the loudest signal in the track.**
- ⭐ **Wants indices → hashing (can't sort). Wants values → sort and two-point.** That one line explains
  the entire Two Sum / 3Sum split.
- ⭐ **3Sum = fix one element, two-point the rest.** ⚠️ Dedup in **two** places.
- ⭐ **Fast & slow gives you O(1)-space cycle and middle detection**, and it works on arrays too
  (Find the Duplicate Number).
- ⭐ **Read/write is the in-place answer to every remove/move/compact problem.**
- **Container With Most Water: move the shorter line — and be able to prove it.**

---

## 7. Check Your Understanding

1. ⭐ **Why is two-pointer two-sum correct?** When `sum < target`, why is discarding `l` forever safe?
2. ⭐ **Why is Two Sum I hashing but Two Sum II two pointers?** The real reason, not "because sorted."
3. When does hashing beat two pointers even on data you *could* sort?
4. Why `l < r` and not `l <= r`?
5. ⭐ **Why must fast & slow collide inside a cycle?** (Gap closes by how much per step?)
6. Why does fast & slow beat a visited-set — same time complexity?
7. ⭐ **In Container With Most Water, why move the shorter line?** Prove that moving the taller can't help.
8. 3Sum: where are the two dedup checks and what breaks without each?
9. Find the Duplicate Number is a *linked list* problem. How?

**Do this now:**
- ⭐ **3Sum.** 25-minute timer. Get the dedup right without looking. Almost nobody does it first try — that
  failure *is* the rep.
- Then **Move Zeroes** immediately after. Notice your hands write the same read/write shape as Remove
  Duplicates. ⭐ **That recognition — "oh, I've written this before" — is the entire point of the track.**

---

### What's next
→ **04 · Sliding Window** — the same two pointers, moving the same direction, and the word that gives it
away: **contiguous**.

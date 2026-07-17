# 06 · Binary Search

> **Everyone knows binary search. Almost nobody can write it correctly under a timer.** Jon Bentley found
> that ~90% of professional programmers couldn't get it right given hours — and the bug in Java's version
> survived **nine years** in production.
>
> ⭐ **The one idea that actually matters here: you are not searching an array. You are searching a
> boolean space.** Once you see that, "binary search on the answer" — the thing that unlocks every hard
> version — becomes obvious instead of magic.

---

## 1. Recognise it

**The obvious signal:**
- ⭐ **"sorted"** + find a value / an insertion point / a boundary
- **O(log n) is required** (n ≤ 10⁹ in the constraints — §3 of topic 01)
- "rotated sorted array", "find peak", "search a 2D matrix"

**⭐ The non-obvious signal — this is the money:**
- ⭐ **"minimum X such that..." / "maximum X such that..." / "the smallest capacity/speed/days that
  works"**
- **"Can we do it in `k`?" is easy to check, but finding the best `k` is hard**
- ⭐ **The universal tell: if you could *verify* an answer quickly, you can *binary search* for it** —
  even when nothing in the problem is sorted at all.

⭐ **The real precondition isn't "sorted". It's MONOTONICITY:** the predicate must be
`False False False True True True`. **One flip, never back.** *Sortedness is just the most common way that
happens — it is not the requirement.* This distinction is what separates people who can do the hard ones.

---

## 2. The templates

**⭐ Use ONE template. Not three. This one — the lower-bound / "find the boundary" shape:**
```python
def lower_bound(arr, target):
    lo, hi = 0, len(arr)                  # ⭐ hi = len, NOT len-1. Half-open [lo, hi).
    while lo < hi:                        # ⭐ strict <
        mid = (lo + hi) // 2
        if arr[mid] < target: lo = mid + 1
        else:                 hi = mid    # ⚠️ NOT mid-1 — mid might be the answer
    return lo                             # first index where arr[i] >= target
```
⭐ **Why this template and not the `lo <= hi` one you learned in school:** it **always terminates**, it
**never has an off-by-one**, and it returns something useful (the insertion point) even when the target
is absent. **The `lo <= hi` / `hi = mid - 1` version has four variants and you will pick the wrong one at
minute 22 of an OA.** Learn one shape, trust it, move on.

**Everything else is a wrapper:**
```python
def exists(arr, t):
    i = lower_bound(arr, t)
    return i < len(arr) and arr[i] == t
# first index >  t  → lower_bound(arr, t + 1)     (integers)
# count of t        → lower_bound(arr, t+1) - lower_bound(arr, t)
```
Or just use `bisect.bisect_left` / `bisect_right` and skip the whole thing. ⭐ **Know both** — write it by
hand when asked, use `bisect` when you're racing a clock.

**⭐ Binary search on the ANSWER — the template for every "hard" one:**
```python
def min_eating_speed(piles, h):
    def works(speed):                              # ⭐ 1. can we do it AT this value?
        return sum(math.ceil(p / speed) for p in piles) <= h

    lo, hi = 1, max(piles)                         # ⭐ 2. bound the ANSWER, not the array
    while lo < hi:                                 # ⭐ 3. same template. Always.
        mid = (lo + hi) // 2
        if works(mid): hi = mid                    # works → maybe smaller works too
        else:          lo = mid + 1                # fails → must go bigger
    return lo
```
⭐ **Three steps, every single time:**
1. **Write `works(x)` — the verifier.** *Usually a simple O(n) loop.* This is the actual thinking.
2. **Bound the answer space.** What's the smallest conceivable answer? The largest?
3. **Paste the template.**

⭐ **Nothing here is sorted.** `piles` is arbitrary. What's monotonic is **`works`**: if speed 7 is fast
enough, 8 certainly is. `F F F T T T`. **That's the only precondition, and it's why this works.**

**Rotated sorted array — one half is always sorted:**
```python
def search_rotated(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target: return mid
        if nums[lo] <= nums[mid]:                  # ⭐ left half is sorted
            if nums[lo] <= target < nums[mid]: hi = mid - 1
            else:                              lo = mid + 1
        else:                                      # ⭐ right half is sorted
            if nums[mid] < target <= nums[hi]: lo = mid + 1
            else:                              hi = mid - 1
    return -1
```
⭐ **The insight: after any rotation, at least one half is still properly sorted.** Find which one, check
if the target is inside it — if yes go there, if no go to the other half. **You still halve every step.**

---

## 3. Complexity

| | |
|---|---|
| Plain | **O(log n)** time, O(1) space |
| ⭐ **On the answer** | ⭐ **O(n · log(range))** — the verifier is the n |
| Sort then search | O(n log n) — ⚠️ **if searching once, the sort dominates; just scan** |

⭐ **`log₂(10⁹) ≈ 30`.** Thirty steps to search a billion. Say that out loud in an interview — it makes
"binary search on the answer over a range of 10⁹" sound obviously cheap, because it is.

---

## 4. Gotchas

- ⚠️ **`(lo + hi) // 2` overflows in C++/Java.** Use `lo + (hi - lo) // 2`. ⭐ **This is the Java bug that
  survived nine years.** Python is immune — but **mention it out loud** and watch the interviewer's face.
- ⚠️ **Infinite loops.** With `lo < hi` and `hi = mid` / `lo = mid + 1`, the space always shrinks.
  ⭐ **If you ever write `lo = mid` you have probably just written an infinite loop.**
- ⚠️ **`hi = len(arr)` for lower-bound**, not `len - 1`. The insertion point can legitimately be past the end.
- ⭐ **Duplicates break the rotated-array `<=` check.** `[1,1,1,2,1]` — you can't tell which half is
  sorted. The fix (shrink `lo` by 1 when `nums[lo] == nums[mid]`) makes it **O(n) worst case**, and *that
  is the correct answer to the follow-up.* Interviewers love this one.
- ⭐ **Find Minimum in Rotated Array: compare `nums[mid]` to `nums[hi]`, never to `nums[lo]`.** Comparing
  to `lo` is subtly wrong and passes most tests. Cost yourself an hour once, or read this line twice.

---

## 5. The problems

| Problem | Why |
|---|---|
| **Binary Search** | write the template. Get it perfect. |
| **Search Insert Position** | it's literally `lower_bound` |
| **First Bad Version** | ⭐ the purest `F F F T T T` — no array at all |
| **Search a 2D Matrix** | ⭐ treat it as one flat sorted array: `mid // cols, mid % cols` |
| ⭐ **Find Minimum in Rotated Sorted Array** | compare to `hi`. See §4. |
| ⭐ **Search in Rotated Sorted Array** | "one half is sorted" |
| **Find First and Last Position** | two lower-bounds. Nothing more. |
| ⭐ **Koko Eating Bananas** | ⭐ **the gateway to binary-search-on-the-answer. Do this one.** |
| **Capacity to Ship Packages in D Days** | Koko wearing a hat |
| **Split Array Largest Sum** | ⭐ looks like hard DP. Is Koko. |
| **Median of Two Sorted Arrays** | ⭐ the genuinely hard one. Binary search on the *partition*. |
| **Time Based Key-Value Store** | design + `bisect` |

⭐ **If you do three: Koko Eating Bananas, Search in Rotated Sorted Array, Find Minimum in Rotated.**

⭐ **Split Array Largest Sum is the one that converts people.** It reads like a hard DP problem, everyone
tries DP, and the answer is Koko. When you see that, you've *got* the pattern.

---

## 6. Key Takeaways

- ⭐ **The precondition is monotonicity, not sortedness.** `F F F T T T` — one flip, never back. Sorted
  arrays are just the most common source of that.
- ⭐ **Learn ONE template** — `lo < hi`, half-open, `hi = mid` / `lo = mid + 1`. It always terminates and
  has no off-by-one. Everything else is a wrapper around it.
- ⭐ **"Minimum X such that..." = binary search on the answer.** Write `works(x)`, bound the space, paste
  the template. **Nothing needs to be sorted.**
- ⭐ **If you can verify an answer cheaply, you can search for it.** That's the whole idea, and it's the
  most transferable thing in this note.
- **`log₂(10⁹) ≈ 30`.** Thirty steps for a billion.
- ⚠️ **`lo + (hi-lo)//2`** (the nine-year Java bug) · **`lo = mid` = infinite loop** · **duplicates make
  rotated search O(n)** · **compare to `hi`, not `lo`, when finding the minimum.**

---

## 7. Check Your Understanding

1. ⭐ **What's the actual precondition for binary search?** (Not "sorted.")
2. ⭐ **Why prefer `lo < hi` with `hi = mid` over `lo <= hi` with `hi = mid - 1`?**
3. Why is `hi = len(arr)` and not `len(arr) - 1` in lower-bound?
4. In lower-bound, why `hi = mid` and never `hi = mid - 1`?
5. ⭐ **Koko Eating Bananas: what exactly are you binary searching over? Is anything sorted?**
6. ⭐ **What are the three steps of binary-search-on-the-answer?**
7. What's the Java overflow bug and why doesn't Python have it?
8. Rotated array: how do you know which half is sorted? Why does that help?
9. ⭐ **Why do duplicates make rotated search O(n)?** What breaks?
10. ⭐ **Split Array Largest Sum looks like DP. Why is it Koko?**

**Do this now:**
- ⭐ Write `lower_bound` from memory. **Test it on `[]`, `[1]`, target smaller than everything, target
  larger than everything.** If all four pass, you own binary search — which puts you ahead of Bentley's
  90%.
- ⭐ **Koko Eating Bananas**, 25-minute timer. Then **Split Array Largest Sum** — and watch a "hard DP"
  problem fall over in ten lines. **That's the moment this note pays for itself.**

---

### What's next
→ **07 · Linked Lists** — low-difficulty, high-frequency, and one trick (the dummy head) that deletes
most of the pain.

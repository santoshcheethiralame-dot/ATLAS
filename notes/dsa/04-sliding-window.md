# 04 · Sliding Window

> ⭐ **The highest signal-to-noise pattern in the track.** One word gives it away — **"contiguous"** — and
> one template solves ~90% of them.
>
> **The one idea: when the window is invalid, you don't restart. You shrink from the left.** The naive
> solution recomputes every subarray from scratch, O(n²). The window *remembers* — each element enters
> once and leaves once, so it's O(n) even though it looks like a nested loop.

---

## 1. Recognise it

⭐ **The signal — you need BOTH:**
1. **"contiguous"** / "subarray" / "substring" / "consecutive" — ⭐ **the word that matters most**
2. **"longest" / "shortest" / "maximum" / "minimum" / "at most K" / "exactly K"**

**Examples that should fire instantly:**
- "longest substring **without repeating characters**" → variable window
- "maximum sum subarray **of size k**" → fixed window
- "**smallest** subarray with sum ≥ target" → variable, shrink to minimise
- "**at most** K distinct characters" → variable, the classic

⚠️ **The disqualifier: negative numbers + a sum condition.** If the array has negatives, growing the window
can *shrink* the sum — so "too big → shrink" is no longer a valid rule and the whole method collapses.
⭐ **Then it's prefix sums (topic 02), not a window.** *(This is why Subarray Sum Equals K is a hash-map
problem and Minimum Size Subarray Sum is a window: the second one promises positive numbers.)*

⚠️ **Not contiguous → not a window.** "Longest increasing **subsequence**" lets you skip elements. That's DP
(topic 12). ⭐ **"Subarray" = contiguous. "Subsequence" = can skip.** Interviewers choose that word
deliberately. Read it.

---

## 2. The templates

**⭐ The variable window — learn THIS one. It's the pattern.**
```python
def longest_no_repeat(s):
    seen = {}                                  # char -> last index
    left = best = 0
    for right, c in enumerate(s):              # ⭐ right ALWAYS advances, every iteration
        if c in seen and seen[c] >= left:      # ⚠️ >= left, or a stale index drags you back
            left = seen[c] + 1                 # jump past the old copy
        seen[c] = right
        best = max(best, right - left + 1)
    return best
```

**The general shape — memorise this skeleton, fill in three blanks:**
```python
def window(s):
    state = {}                                 # 1. what does "valid" depend on?
    left = best = 0
    for right in range(len(s)):
        add(s[right], state)                   # 2. grow: right element ENTERS

        while not valid(state):                # 3. shrink: WHILE invalid, not IF
            remove(s[left], state)
            left += 1

        best = max(best, right - left + 1)     # window is valid here
    return best
```
⭐ **Three questions and you've solved it:** *What's the state? When is it invalid? What happens when an
element leaves?* Every window problem is those three blanks.

⚠️ **`while`, not `if`.** One new element can force *several* removals. `if` silently works on the easy
test cases and fails the real ones — a genuinely nasty bug because it *almost* works.

**Fixed window (size k) — simpler, different:**
```python
def max_sum_k(nums, k):
    total = sum(nums[:k]); best = total
    for r in range(k, len(nums)):
        total += nums[r] - nums[r - k]         # ⭐ one in, one out — O(1) per step
        best = max(best, total)
    return best
```
⭐ **`+ new − old` is the whole idea of sliding.** No inner loop. Recomputing `sum()` each step is the
O(n·k) trap that makes it not a window at all.

**Shrink-to-minimise (the polarity flip):**
```python
def min_subarray_len(target, nums):
    left = total = 0; best = float('inf')
    for right, n in enumerate(nums):
        total += n
        while total >= target:                 # ⭐ VALID → shrink and record. Opposite of above.
            best = min(best, right - left + 1)
            total -= nums[left]; left += 1
    return best if best < float('inf') else 0
```
⚠️ **Note the flip:** maximise → shrink while **invalid**, record **after**. Minimise → shrink while
**valid**, record **inside**. ⭐ **Getting this backwards is the most common window bug there is.**

**⭐ "Exactly K" — the trick worth knowing:**
```python
def exactly_k(nums, k):
    return at_most(nums, k) - at_most(nums, k - 1)
```
**"Exactly K" has no clean window** (you can't decide when to shrink). **"At most K" does.** So compute
at-most twice and subtract. ⭐ **This trick converts a whole class of "hard" problems into an easy one you
already wrote.** It's the single best thing in this note.

---

## 3. Complexity

| | |
|---|---|
| Any window | ⭐ **O(n) time** — each element enters once, leaves once |
| Space | O(k) — the state (usually a map of the window's contents) |

⭐ **Say this out loud, because it looks wrong:** *"There's a nested loop, but it's still O(n) — `left`
only ever moves forward, at most n times total across the whole run. It's amortised O(n), not O(n²)."*
**Interviewers ask this to check you understand your own solution.** It's free marks if you're ready.

---

## 4. Gotchas

- ⚠️ **`while` not `if`** when shrinking (§2). The bug that passes your tests and fails theirs.
- ⚠️ **Maximise vs minimise flips the polarity.** Shrink-while-invalid vs shrink-while-valid.
- ⚠️ **`seen[c] >= left`** in the no-repeat template. Without it, a duplicate *outside* the window drags
  `left` backwards and your window grows in reverse.
- ⚠️ **Window length is `right - left + 1`.** Off-by-one heaven. Write it once, trust it forever.
- ⭐ **Negatives kill it** → prefix sums.
- ⭐ **"Subsequence" ≠ "subarray"** → DP.
- **Fixed window:** don't recompute the sum. `+ new − old`.

---

## 5. The problems

| Problem | Why |
|---|---|
| **Best Time to Buy and Sell Stock** | ⭐ a window in disguise — most people never notice |
| ⭐ **Longest Substring Without Repeating Characters** | *the* canonical. Do it until it's automatic. |
| **Longest Repeating Character Replacement** | ⭐ state = counts + max freq; the "k changes" twist |
| **Permutation in String** | fixed window + frequency match |
| ⭐ **Minimum Window Substring** | **the hard one.** A `need`/`have` counter. Worth the whole afternoon. |
| **Minimum Size Subarray Sum** | shrink-to-minimise — feel the polarity flip |
| **Maximum Average Subarray I** | pure fixed window |
| **Fruit Into Baskets** | "at most 2 distinct" wearing a costume |
| ⭐ **Subarrays with K Different Integers** | ⭐ **the `atMost(k) - atMost(k-1)` trick** |
| **Sliding Window Maximum** | ⭐ window + **monotonic deque** → sets up topic 05 |

⭐ **If you do three: Longest Substring Without Repeating, Minimum Window Substring, Subarrays with K
Different.** The template, the hard version, and the trick.

---

## 6. Key Takeaways

- ⭐ **"Contiguous" + "longest/shortest/at most K" = sliding window.** Reading one word saves you ten
  minutes.
- ⭐ **One template, three blanks: what's the state, when is it invalid, what happens when an element
  leaves?**
- ⚠️ **`while` not `if`** when shrinking. ⚠️ **Maximise and minimise have opposite polarity.**
- ⭐ **O(n) despite the nested loop** — `left` only moves forward, n times total. Be ready to justify it.
- ⭐ **Negatives → prefix sums. "Subsequence" → DP.** Knowing when the window *doesn't* apply is as
  valuable as knowing when it does.
- ⭐ **`exactly K = atMost(K) − atMost(K−1)`** turns hard problems into ones you've already solved.
- **Fixed window: `+ new − old`, never recompute.**

---

## 7. Check Your Understanding

1. ⭐ **What two words together mean "sliding window"?**
2. ⭐ **Why is it O(n) when there's a nested loop?** Say it in one sentence.
3. Why `while` and not `if` on the shrink? Give an input where `if` breaks.
4. ⭐ **Why does "maximise" shrink while invalid but "minimise" shrink while valid?**
5. ⭐ **Why can't you use a window on an array with negative numbers?** What do you use?
6. "Longest increasing subsequence" — why isn't this a window?
7. In the no-repeat template, why `seen[c] >= left` and not just `c in seen`?
8. ⭐ **Explain `exactly K = atMost(K) − atMost(K−1)`.** Why is "exactly" un-windowable directly?
9. Why is Best Time to Buy and Sell Stock a window problem?

**Do this now:**
- ⭐ Write **Longest Substring Without Repeating Characters** from memory. Then **Minimum Size Subarray
  Sum**. Notice your hands want to write the same loop — and notice the polarity flip fights you. **That
  fight is the lesson.**
- Then attempt **Minimum Window Substring** with a 40-minute timer. You will probably fail. ⭐ **Log it as
  a fail, honestly.** The ledger will bring it back tomorrow, and the second attempt is where it lands.

---

### What's next
→ **05 · Stack & Monotonic Stack** — including the deque that makes Sliding Window Maximum O(n).

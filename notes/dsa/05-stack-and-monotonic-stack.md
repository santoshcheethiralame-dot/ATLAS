# 05 · Stack & Monotonic Stack

> **Two topics that look like one.** Plain stacks are easy and you already know them. ⭐ **Monotonic
> stacks are the one genuinely non-obvious trick in the easy half of the track** — and once you have it,
> a whole family of "hard" problems becomes mechanical.
>
> **The one idea: a stack remembers things you haven't been able to resolve yet.** You push a question you
> can't answer, and pop it the moment the answer walks past.

---

## 1. Recognise it

**Plain stack:**
- "**valid parentheses**" / matching / nesting / balanced
- "**undo**" / backtrack to the previous state
- "evaluate an expression" / RPN
- "**most recent** unmatched thing"
- ⭐ **Anything nested.** Nesting *is* a stack. The two words are synonyms.

**⭐ Monotonic stack — the signal:**
- ⭐ **"next greater element" / "next smaller" / "previous greater"** — the giveaway phrase
- "how many **days until** a warmer temperature"
- "largest **rectangle** in a histogram"
- "trapping rain **water**"
- ⭐ **The universal tell: "for each element, find the nearest element to its left/right that is
  bigger/smaller."** That sentence *is* a monotonic stack, always.

---

## 2. The templates

**Plain stack — matching:**
```python
def is_valid(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for c in s:
        if c in pairs:
            if not stack or stack.pop() != pairs[c]:   # ⚠️ check empty FIRST
                return False
        else:
            stack.append(c)
    return not stack                                   # ⚠️ leftovers = unclosed = invalid
```

**⭐ The monotonic stack — this is the one:**
```python
def next_greater(nums):
    res = [-1] * len(nums)
    stack = []                                # holds INDICES of unresolved elements
    for i, n in enumerate(nums):
        while stack and nums[stack[-1]] < n:  # ⭐ n resolves everything smaller than it
            res[stack.pop()] = n              #    that element's answer is n. Done forever.
        stack.append(i)                       # i is now unresolved — wait for its answer
    return res
```

⭐ **Read that `while` loop out loud, because this is the whole pattern:** *"The stack holds elements
still waiting for an answer. They're waiting for something bigger. When something bigger finally shows up,
it answers **all** of them at once — so pop them all and move on."*

**Why it's O(n) and not O(n²):** ⭐ **each index is pushed exactly once and popped at most once.** The
inner `while` can run many times on one iteration, but across the *whole* run it does at most n pops
total. **Amortised O(n)** — same argument as the sliding window's `left` pointer. *(Notice it's the same
argument twice. That's not a coincidence; it's a way of thinking.)*

**The four variants — one knob:**
| Want | Direction | Comparison |
|---|---|---|
| Next greater | left → right | `while nums[stack[-1]] < n` |
| Next smaller | left → right | `while nums[stack[-1]] > n` |
| Previous greater | right → left | `while nums[stack[-1]] < n` |
| Previous smaller | right → left | `while nums[stack[-1]] > n` |

⭐ **"Next vs previous" flips the iteration direction. "Greater vs smaller" flips the comparison.** Two
knobs, four problems, one template. Don't memorise four things.

**⭐ Monotonic deque — Sliding Window Maximum (topic 04's loose end):**
```python
from collections import deque
def max_sliding_window(nums, k):
    dq = deque()                                # indices, values DECREASING
    res = []
    for i, n in enumerate(nums):
        while dq and nums[dq[-1]] < n:          # ⭐ anyone smaller can NEVER be the max again
            dq.pop()                            #    — n is bigger AND newer. Evict forever.
        dq.append(i)
        if dq[0] <= i - k: dq.popleft()         # front fell out of the window
        if i >= k - 1: res.append(nums[dq[0]])  # front is always the window max
    return res
```
⭐ **The insight is brutal and simple: if `nums[j] < nums[i]` and `j < i`, then `j` is dead.** It's smaller
*and* it expires sooner. It can never be the answer to any future window. Throw it away. **That single
observation turns O(n·k) into O(n).**

---

## 3. Complexity

| | |
|---|---|
| Plain stack | O(n) time, O(n) space |
| ⭐ **Monotonic stack** | ⭐ **O(n)** — each element pushed once, popped once |
| Monotonic deque | O(n), O(k) space |

---

## 4. Gotchas

- ⚠️ **Check `if not stack` before popping.** `stack.pop()` on empty throws. Every matching problem.
- ⭐ **Store indices, not values.** You almost always need the *distance* (`i - stack[-1]`), and you can
  always get the value back via `nums[idx]`. **Values-only is a corner you'll paint yourself into.**
- ⚠️ **Leftovers on the stack are meaningful.** Unmatched brackets → invalid. In next-greater → those
  elements have no answer (`-1`). ⭐ **Don't forget to handle what's still on the stack at the end.**
- ⚠️ **`<` vs `<=` decides duplicate handling.** Usually harmless; in Largest Rectangle it's the whole
  correctness argument. Think about it there.
- **Largest Rectangle:** ⭐ **append a sentinel `0` to the end.** It forces the stack to drain, so you don't
  need a separate cleanup loop. Cheap trick, big simplification.

---

## 5. The problems

| Problem | Why |
|---|---|
| ⭐ **Valid Parentheses** | the canonical plain stack |
| **Min Stack** | design — a second stack tracking the min |
| **Evaluate Reverse Polish Notation** | stack as a calculator |
| **Generate Parentheses** | ⭐ actually backtracking (topic 10) in a stack costume |
| ⭐ **Daily Temperatures** | *the* monotonic stack. **Start here.** |
| **Next Greater Element I & II** | the template; II adds circularity (loop `2n`, mod) |
| ⭐ **Largest Rectangle in Histogram** | **the hard one.** The sentinel trick. Worth real time. |
| **Maximal Rectangle** | Largest Rectangle, once per row. Beautiful reduction. |
| ⭐ **Trapping Rain Water** | ⭐ **solvable three ways** — stack, two pointers, or DP arrays |
| **Car Fleet** | sort, then stack — sneaky |
| ⭐ **Sliding Window Maximum** | the monotonic deque |
| **Asteroid Collision** | simulation; the stack *is* the problem statement |

⭐ **If you do three: Daily Temperatures, Largest Rectangle in Histogram, Sliding Window Maximum.**

⭐ **Trapping Rain Water is worth doing twice** — once with two pointers, once with a monotonic stack.
Seeing one problem yield to two patterns is genuinely the moment the whole track clicks.

---

## 6. Key Takeaways

- ⭐ **A stack holds things you can't resolve yet.** Nesting is a stack. The words are synonyms.
- ⭐ **"For each element, find the nearest bigger/smaller one to its left/right" = monotonic stack.**
  That sentence is the signal, and it's the only one you need.
- ⭐ **The mental model: elements wait on the stack for an answer. A big element arrives and answers all
  of them at once.**
- ⭐ **O(n) because each element is pushed once and popped once** — the same amortised argument as the
  sliding window. Notice you've now used it twice.
- ⭐ **Four variants, two knobs:** direction (next/previous), comparison (greater/smaller).
- ⭐ **Store indices, not values.** ⚠️ **Handle what's left on the stack.** **Sentinel `0` drains it for you.**
- ⭐ **Monotonic deque: smaller AND older = dead.** O(n·k) → O(n).

---

## 7. Check Your Understanding

1. ⭐ **What sentence in a problem statement means "monotonic stack"?**
2. ⭐ **Explain the monotonic stack in one sentence** — what's the stack *holding*, and what are they
   waiting for?
3. ⭐ **Why is it O(n) when there's a `while` inside a `for`?** (Where have you made this argument before?)
4. Why store indices instead of values?
5. Next greater vs previous smaller — what changes in the code? (Two knobs.)
6. In Valid Parentheses, why does a non-empty stack at the end mean invalid?
7. ⭐ **Sliding Window Maximum: why can you throw away a smaller, older element forever?**
8. Largest Rectangle: what does the sentinel `0` do and why does it simplify the code?
9. ⭐ **Trapping Rain Water is a two-pointer problem AND a stack problem. How can both be true?**

**Do this now:**
- ⭐ **Daily Temperatures.** 25-minute timer. Then immediately **Next Greater Element I** — and feel that
  it's the *same code*. That feeling is what you're farming.
- Then **Trapping Rain Water** twice: two pointers, then monotonic stack. ⭐ **This is the single most
  educational hour in the track.** Log both.

---

### What's next
→ **06 · Binary Search** — the other thing "sorted" might be telling you, and the idea that makes the
hard versions tractable: **searching the answer, not the array.**

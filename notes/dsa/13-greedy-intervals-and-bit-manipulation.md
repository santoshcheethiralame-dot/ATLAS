# 13 · Greedy, Intervals & Bit Manipulation

> **Three small patterns that finish the map.** Intervals are almost free (**sort, then sweep**). Bit
> manipulation is a small bag of tricks. ⭐ **Greedy is the dangerous one — the only pattern where being
> *right* isn't enough, because you have to prove you're right.**

---

## 1. Recognise them

**⭐ Greedy:**
- "**minimum number of** X to cover/do Y"
- "**maximum** number of non-overlapping..."
- "can you **reach** the end / **jump**"
- ⭐ **The tell: there's an obvious locally-best choice, and taking it never closes a door.**

⚠️ **The greedy trap, and it's a real one:** ⭐ **greedy *looks* right far more often than it *is* right.**
**Coin Change with coins `[1, 3, 4]`, amount `6`:** greedy takes 4, then 1, then 1 → **three coins.** The
right answer is `3 + 3` → **two.** ⭐ **Greedy failed, silently, on a problem that felt obviously greedy.**
**That's why Coin Change is DP.**

⭐ **The rule: if you can't say WHY greedy is safe in one sentence, it's DP.** *(That sentence is your
exchange argument — §2.)*

**⭐ Intervals:**
- ⭐ **The word "intervals" plus merge / insert / overlap / "minimum rooms" / "erase"**
- ⭐ **The answer always starts: `intervals.sort()`.** Almost always by **start**; sometimes by **end**
  (and *which* is the whole problem — §2).

**Bit manipulation:**
- "without using +/-", "single number", "count the 1 bits", "subsets via bitmask"
- ⚠️ **XOR is the one that actually shows up.** Learn XOR; skim the rest.

---

## 2. The templates

**⭐ Intervals — merge. This is the pattern:**
```python
def merge(intervals):
    intervals.sort(key=lambda x: x[0])                 # ⭐ sort by START
    out = [intervals[0]]
    for start, end in intervals[1:]:
        if start <= out[-1][1]:                        # overlaps the last one
            out[-1][1] = max(out[-1][1], end)          # ⚠️ max! the last may CONTAIN this one
        else:
            out.append([start, end])
    return out
```
⭐ **Sorting by start means you only ever compare against the previous interval** — you never need to look
further back. **That's why sorting reduces an O(n²) pairwise comparison to O(n log n).**
⚠️ **`max(out[-1][1], end)`** — `[1,10]` then `[2,3]` must stay `[1,10]`. Assigning `end` directly is the
classic bug.

**⭐ Intervals — the OTHER sort, and the distinction that matters:**
```python
def erase_overlap_intervals(intervals):
    intervals.sort(key=lambda x: x[1])                 # ⭐ sort by END
    count, prev_end = 0, float('-inf')
    for start, end in intervals:
        if start >= prev_end: prev_end = end           # keep it — no conflict
        else:                 count += 1               # overlap → drop this one
    return count
```
⭐ **The exchange argument — and this is exactly the sentence you must be able to produce:**
*"Among all intervals, the one that finishes earliest leaves the most room for everything after it. So
picking it is never worse than picking any other. Therefore greedy is safe."*
⭐ **THAT is what "prove your greedy" means.** It's one sentence, and it's the difference between a greedy
answer that earns marks and one that gets probed until it collapses.

⭐ **Sort by start = merging/combining. Sort by end = scheduling/maximising count.** ⭐ **Getting this
backwards is the single most common interval mistake.**

**Meeting Rooms II — three ways, all instructive:**
```python
# Heap (topic 09): the heap holds end times of rooms in use
def min_meeting_rooms(intervals):
    intervals.sort(key=lambda x: x[0])
    heap = []                                          # end times
    for start, end in intervals:
        if heap and heap[0] <= start: heapq.heappop(heap)   # ⭐ a room freed up
        heapq.heappush(heap, end)
    return len(heap)                                   # ⭐ peak concurrency = rooms needed

# ⭐ Line sweep — cleaner, and the idea generalises far beyond this problem
def min_meeting_rooms_sweep(intervals):
    events = []
    for s, e in intervals:
        events.append((s, 1)); events.append((e, -1))  # ⭐ +1 arrive, -1 leave
    events.sort()                                      # ⚠️ (t,-1) sorts before (t,1) — end
    rooms = best = 0                                   #    before start at the same time. Correct!
    for _, delta in events:
        rooms += delta; best = max(best, rooms)
    return best
```
⭐ **Line sweep: forget the intervals, keep only the events.** *"+1 when someone arrives, −1 when someone
leaves, track the peak."* ⭐ **It's simpler than the heap and it generalises to a whole family** — and the
tuple sort handling the touching-endpoints edge case for free is genuinely delightful.

**⭐ Greedy — Jump Game (the reachability shape):**
```python
def can_jump(nums):
    reach = 0
    for i, n in enumerate(nums):
        if i > reach: return False        # ⭐ can't even get here → dead
        reach = max(reach, i + n)         # ⭐ track the FURTHEST reachable
    return True
```
⭐ **The insight: you don't care *how* you got somewhere, only *how far you can get*.** One number, one
pass. Most people write DP for this first.

**Kadane's — greedy/DP hybrid:**
```python
def max_subarray(nums):
    best = curr = nums[0]
    for n in nums[1:]:
        curr = max(n, curr + n)           # ⭐ "restart here, or extend?" — the entire algorithm
        best = max(best, curr)
    return best
```
⭐ **`max(n, curr + n)` says: "if what I've built so far is dragging me down, abandon it."** That's the
whole thing.

**⭐ XOR — the only bit trick that earns its place:**
```python
a ^ a == 0        # ⭐ self-cancelling
a ^ 0 == a        # ⭐ identity
# → XOR everything; pairs cancel; the single number survives.
def single_number(nums):
    r = 0
    for n in nums: r ^= n
    return r                              # ⭐ O(n) time, O(1) space, three lines
```
**The rest of the bag:**
```python
n & (n - 1)          # ⭐ clears the lowest set bit → count bits by looping until 0
n & -n               # isolates the lowest set bit
n & 1                # odd?
n >> 1               # divide by 2
mask & (1 << i)      # is bit i set?
bin(n).count('1')    # ⭐ Python. Just use this. Don't be a hero on a clock.
```

---

## 3. Complexity

| | |
|---|---|
| Intervals | ⭐ **O(n log n)** — **the sort dominates**, the sweep is O(n) |
| Greedy | usually **O(n)** or O(n log n) with a sort |
| Line sweep | O(n log n) |
| Bit tricks | O(1) or O(bits) = O(32) = **O(1)** |
| Bitmask subsets | O(2ⁿ · n) |

⭐ **For intervals, always say "O(n log n), dominated by the sort."** It's true, it's the expected answer,
and it shows you know where the cost is.

---

## 4. Gotchas

- ⭐ **Prove your greedy or use DP.** ⚠️ **`[1,3,4]` making 6** — greedy gives 3 coins, optimal is 2. ⭐ **If
  you can't produce the one-sentence exchange argument, you don't have a greedy solution, you have a
  guess.**
- ⭐ **Sort by start (merge) vs sort by end (schedule).** ⚠️ The most common interval error.
- ⚠️ **`max(out[-1][1], end)`** on merge — containment.
- ⚠️ **Do `[1,2]` and `[2,3]` overlap?** ⭐ **The problem must tell you, and if it doesn't, ASK.** This is
  a legitimate clarifying question and interviewers like it.
- ⚠️ **Python's `-1 >> 1` is `-1`, forever** — arbitrary precision, no sign bit to run out of. ⭐ **Bit
  problems with negatives need `& 0xFFFFFFFF` masking.** Genuinely nasty; catches everyone once.
- ⭐ **`n & (n-1)` clears the lowest set bit** — the neat way to count bits. **But `bin(n).count('1')` is
  fine unless they ban it.**
- ⚠️ **Bit shifts have terrible precedence.** Parenthesise everything.

---

## 5. The problems

| Problem | Why |
|---|---|
| ⭐ **Merge Intervals** | ⭐ **the canonical. Sort by start.** |
| **Insert Interval** | before / overlapping / after — three phases |
| ⭐ **Non-overlapping Intervals** | ⭐ **sort by END. The exchange argument.** |
| **Meeting Rooms** | sort, check adjacent pairs |
| ⭐ **Meeting Rooms II** | ⭐ **heap or line sweep.** Do both. |
| **Minimum Interval to Include Each Query** | intervals + heap. Hard, satisfying. |
| ⭐ **Maximum Subarray (Kadane)** | ⭐ "extend or restart?" |
| ⭐ **Jump Game / Jump Game II** | ⭐ **greedy reachability.** Most people DP it first. |
| **Gas Station** | ⭐ the greedy insight is genuinely non-obvious. Worth it. |
| **Partition Labels** | intervals in disguise — last-occurrence map |
| **Hand of Straights** | greedy + counter |
| ⭐ **Single Number** | ⭐ **XOR. Three lines.** |
| **Single Number II / III** | XOR, harder. III uses `n & -n`. |
| **Number of 1 Bits / Counting Bits** | ⭐ Counting Bits is secretly DP: `dp[i] = dp[i>>1] + (i&1)` |
| **Reverse Bits** | mechanical |
| ⭐ **Sum of Two Integers** | ⚠️ XOR + carry. **Miserable in Python** (see §4 masking). |
| **Missing Number** | XOR or Gauss's sum |

⭐ **If you do three: Merge Intervals, Non-overlapping Intervals, Jump Game.** Sort-by-start,
sort-by-end-with-a-proof, and greedy reachability.

---

## 6. Key Takeaways

- ⭐ **Greedy needs a proof.** ⭐ **One sentence — the exchange argument — or it's DP.** `[1,3,4]` making 6
  is your permanent reminder that greedy *feels* right when it isn't.
- ⭐ **Intervals: sort first, always.** ⭐ **By start = merge. By end = schedule/maximise count.**
- ⭐ **"Finishing earliest leaves the most room"** — the exchange argument you'll actually use.
- ⭐ **Line sweep: +1 arrive, −1 leave, track the peak.** Simpler than the heap, generalises further.
- ⭐ **Jump Game: track the furthest reach.** You don't care how you got there.
- ⭐ **Kadane: "extend or restart?"**
- ⭐ **XOR: `a^a=0`, `a^0=a`.** Pairs cancel, the loner survives. **The one bit trick that earns its keep.**
- ⚠️ **Python has no sign bit** — mask with `0xFFFFFFFF` for negative bit problems.
- ⭐ **"Do touching intervals overlap?" is a good clarifying question.** Ask it.

---

## 7. Check Your Understanding

1. ⭐ **Why is Coin Change not greedy?** Give the counterexample and what it should teach you.
2. ⭐ **State the exchange argument for Non-overlapping Intervals in one sentence.**
3. ⭐ **When do you sort by start and when by end?** Why?
4. Merge Intervals: why `max(prev_end, end)` and not just `end`?
5. ⭐ **Explain line sweep.** Why does `(t,-1)` sorting before `(t,1)` handle touching meetings correctly?
6. Meeting Rooms II with a heap — what's in the heap, and what does its size mean?
7. ⭐ **Jump Game: why is tracking one number enough?** What are you deliberately not tracking?
8. Kadane's in one sentence?
9. ⭐ **Why does XOR-ing everything find the single number?** Two properties.
10. What does `n & (n-1)` do? What's it for?
11. ⭐ **Why do Python bit problems with negatives need masking?**
12. Counting Bits is DP. What's the recurrence and why does it work?

**Do this now:**
- ⭐ **Merge Intervals**, 25 minutes. Then **Non-overlapping Intervals** — ⭐ **and before you code it, say
  the exchange argument out loud.** If you can't, you're guessing, and that's exactly the habit this note
  exists to break.
- **Meeting Rooms II twice:** heap, then line sweep. ⭐ **Notice the sweep is shorter and clearer.**
- **Single Number.** Three lines. Enjoy it — you've earned an easy one.

---

## 8. You've finished the map

⭐ **That's all seventeen patterns.** You now have the recognition table from topic 01 — properly this
time, because you've seen what's behind each row.

⭐ **And now the honest part: none of this is the skill yet.**

You have a map. Maps are genuinely useful — they're why your reps will land on the right thing instead of
feeling like a random walk through LeetCode. But ⭐ **you cannot read your way to a passing OA, and
everything in these thirteen notes will be gone in a fortnight if you stop here.** That's not a motivational
line; it's just how memory works.

**So:**

1. ⭐ **Open `/dsa-drill`.** The ledger is empty. Do **one** problem today — Two Sum is fine, it's meant to
   be easy, the point is starting.
2. ⭐ **Grade honestly.** "Hint" is not "clean". ⭐ **The moment you start rounding up, the ledger becomes
   a comfortable lie and the whole system is worthless.** It only works because it's harder on you than
   you'd be on yourself.
3. ⭐ **Let it schedule you.** Reviews before new problems, every time. The reviews *are* the learning —
   the new problems just feel like it.
4. **Come back to a note only when the drill says you've lost a pattern.** ⭐ **That's what these are for:
   reference on demand, not a course to complete.**

⭐ **~100 problems, honestly drilled, is a passing OA and a comfortable interview.** That's the number.
It's very achievable by autumn, and it is *entirely* about whether you do the reps.

**Close this tab. Go do one problem.**

---

### What's next
→ **`/dsa-drill`.** Not another note.

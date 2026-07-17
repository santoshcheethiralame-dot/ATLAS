# 07 · Linked Lists

> **Low difficulty, high frequency, and almost pure muscle memory.** Nobody uses linked lists in real work
> — you use a `list`. They persist in interviews because they test one thing honestly: ⭐ **can you
> manipulate pointers without losing the thread?**
>
> **The one idea: you can only see one node at a time.** Every bug in this topic is you letting go of a
> pointer before you were done with it, or holding one you already broke.

---

## 1. Recognise it

It's not subtle — the input is a `ListNode`. **The sub-patterns are what you're recognising:**

| The problem says | Reach for |
|---|---|
| "reverse" | ⭐ **the three-pointer dance** (§2) |
| "**middle** node" / "**cycle**" / "**k-th from the end**" | ⭐ **fast & slow** (topic 03) |
| "remove / insert / merge" | ⭐ **dummy head** |
| "compare halves" / "palindrome" | ⭐ **fast&slow → reverse second half** |
| "merge **k** lists" | **heap** (topic 09) or divide & conquer |
| "reorder / group / partition" | **split, transform, rejoin** |
| "**O(1) space**" required | you're forbidden from copying to an array. That's the whole test. |

⚠️ **Yes, you could dump it into a Python list and win.** ⭐ **Say that out loud, then do it properly** —
"I could copy to an array for O(n) space, but I'll do it in O(1) with pointers." **That sentence earns
marks; silently doing the array version loses them.**

---

## 2. The templates

**⭐ Reverse — the one you must be able to write in your sleep:**
```python
def reverse(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next        # ⭐ 1. SAVE — or you lose the rest of the list forever
        curr.next = prev       #   2. FLIP
        prev = curr            #   3. ADVANCE prev
        curr = nxt             #   4. ADVANCE curr
    return prev                # ⚠️ prev, NOT curr — curr is None. Classic.
```
⭐ **Save, flip, advance, advance.** Four lines, fixed order. ⚠️ **Drop line 1 and you've deleted the tail
of the list** — there's no other reference to it. This appears inside half the other problems here, so
make it automatic and stop thinking about it.

**⭐ Dummy head — the trick that deletes your edge cases:**
```python
def remove_elements(head, val):
    dummy = ListNode(0, head)          # ⭐ a fake node before the real head
    prev = dummy
    while prev.next:
        if prev.next.val == val: prev.next = prev.next.next
        else:                    prev = prev.next
    return dummy.next                  # ⭐ works even if the original head was removed
```
⭐ **Why it matters: without a dummy, "remove the head" is a special case** — there's no `prev` to point
past it — so you write an `if head is None` branch, an `if head.val == val` branch, and then you bleed
bugs in them. **With a dummy, the head isn't special. It's just another node.** *Every* insert/delete/merge
problem gets easier. **Use it reflexively.**

**Merge two sorted lists:**
```python
def merge(a, b):
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val: tail.next, a = a, a.next
        else:              tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b            # ⭐ one is exhausted; attach the other wholesale
    return dummy.next
```
⭐ **`tail.next = a or b`** — no loop needed for the remainder. The rest is already a sorted list; just
point at it.

**Find the middle:**
```python
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow      # ⚠️ even length → the SECOND middle. Start fast at head.next for the first.
```

**⭐ Floyd's phase 2 — find where the cycle starts:**
```python
def cycle_start(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:                       # meeting point
            slow = head                        # ⭐ reset ONE pointer to the head
            while slow is not fast:            # ⭐ now both move at SPEED 1
                slow, fast = slow.next, fast.next
            return slow                        # they meet exactly at the cycle entrance
    return None
```
⭐ **This looks like magic and isn't.** Let the tail before the cycle be length `a`, the meeting point be
`b` into the cycle, cycle length `L`. Slow walked `a+b`; fast walked `2(a+b)` and also `a+b+kL`. So
`a+b = kL`, i.e. **`a = kL − b`** — the distance from head to the entrance equals the distance from the
meeting point *round to* the entrance. **Walk both at speed 1 and they arrive together.** ⭐ **Interviewers
ask you to prove this. It's four lines of algebra — learn them once.**

---

## 3. Complexity

| | |
|---|---|
| Traverse / reverse / merge two | O(n) time, ⭐ **O(1) space** |
| Fast & slow | O(n) time, O(1) space |
| Merge k lists (heap) | ⭐ **O(N log k)** — N total nodes, k lists |
| Merge k lists (naive, one by one) | ⚠️ **O(N·k)** — the answer they don't want |

---

## 4. Gotchas

- ⚠️ **`return prev`, not `curr`,** from reverse. Everyone does this once.
- ⚠️ **Save `next` before you overwrite it.** The list has no back-pointers. **Gone means gone.**
- ⚠️ **`while fast and fast.next`** — in that order. `fast` first, or you dereference `None`.
- ⭐ **No dummy head = a special case for the head = bugs.** Just always use it.
- ⚠️ **Even-length middle:** `slow` lands on the *second* middle. Reorder List and Palindrome care.
- ⭐ **Draw it.** ⭐ **Seriously — draw four boxes and arrows on paper.** This is the one topic where
  reasoning in your head is strictly worse than a five-second sketch, and where every strong candidate
  visibly draws.

---

## 5. The problems

| Problem | Why |
|---|---|
| ⭐ **Reverse Linked List** | the foundation. Automatic or nothing. |
| ⭐ **Merge Two Sorted Lists** | dummy head + `tail.next = a or b` |
| **Linked List Cycle** | fast & slow |
| ⭐ **Linked List Cycle II** | Floyd's phase 2 — **know the proof** |
| **Middle of the Linked List** | fast & slow, plainest form |
| **Remove Nth Node From End** | ⭐ **gap of n, then walk together.** Dummy head essential. |
| ⭐ **Reorder List** | ⭐ **three patterns in one: middle + reverse + merge.** The best exercise here. |
| **Palindrome Linked List** | middle + reverse + compare, O(1) space |
| ⭐ **Merge k Sorted Lists** | heap (topic 09) or divide & conquer |
| **Reverse Nodes in k-Group** | ⭐ the hard one. Reverse, but bookkeeping. |
| **Copy List with Random Pointer** | hash map old→new, or the O(1) interleave trick |
| **Add Two Numbers** | dummy head + carry |
| **LRU Cache** | ⭐ **hash map + doubly linked list.** Genuinely asked, genuinely useful. |

⭐ **If you do three: Reverse Linked List, Reorder List, LRU Cache.** Reorder is three patterns stacked;
LRU is the one that shows up in real system design (and in ATLAS's own System Design track — caching).

---

## 6. Key Takeaways

- ⭐ **You see one node at a time. Save before you overwrite.** Every bug here is a lost pointer.
- ⭐ **Reverse = save, flip, advance, advance. Return `prev`.** Make it automatic — it's a subroutine of
  half the other problems.
- ⭐ **Dummy head makes the head un-special.** Reach for it on every insert/delete/merge without thinking.
- ⭐ **Fast & slow gives you middle, cycle, and k-from-the-end in O(1) space.**
- ⭐ **Floyd's phase 2: reset one pointer to the head, walk both at speed 1.** `a = kL − b`. Know the proof.
- **Merge k lists: O(N log k) with a heap, not O(N·k) one at a time.**
- ⭐ **Draw the boxes.** This is the topic where paper beats cleverness.

---

## 7. Check Your Understanding

1. ⭐ **In reverse, why must you save `curr.next` first?** What exactly is lost if you don't?
2. Why does reverse return `prev` and not `curr`?
3. ⭐ **What does a dummy head buy you?** Give the specific case that gets ugly without one.
4. Why `while fast and fast.next` and not `while fast.next and fast`?
5. Even-length list — which middle does fast & slow land on? How do you get the other?
6. ⭐ **Prove Floyd's phase 2.** Why does resetting to the head and walking at speed 1 find the entrance?
7. Remove Nth From End in one pass — how? Why is the dummy essential here?
8. ⭐ **Reorder List decomposes into which three problems you've already solved?**
9. Merge k lists: why O(N log k) with a heap and O(N·k) naively?
10. LRU Cache: why a *doubly* linked list? What breaks with a singly linked one?

**Do this now:**
- ⭐ Write **Reverse Linked List** from memory. Then **Reorder List**, 25-minute timer. ⭐ **You will use
  reverse *inside* it** — that's the point, and it's exactly why the foundation has to be automatic.
- **Draw Reorder List on paper first.** Then code it. Notice how much faster that was.

---

### What's next
→ **08 · Trees, BSTs & Tries** — where recursion stops being scary and starts being the shortest code
you write all day.

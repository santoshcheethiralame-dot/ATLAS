# 08 · Trees, BSTs & Tries

> ⭐ **The highest-frequency topic in interviews, and the one where recursion finally clicks.** Most tree
> solutions are 5–10 lines. If yours is 30, you're fighting the structure.
>
> **The one idea: a tree is a self-similar structure, so the code is self-similar too.** Solve it for one
> node, assume the recursion handles the children, done. ⭐ **Stop trying to trace the whole call stack in
> your head — that's what makes recursion feel hard, and it's not how anyone actually writes this.**

---

## 1. Recognise it

**Trees:** the input is a `TreeNode`. **What you're really recognising is which traversal:**

| Need | Use |
|---|---|
| "depth / height / path / does a subtree..." | ⭐ **DFS** (recursion) |
| ⭐ **"level" / "level order" / "each row" / "shortest"** | ⭐ **BFS** — the word "level" is the signal |
| ⭐ **"the BST is..." / "sorted order" / "k-th smallest"** | ⭐ **inorder traversal** |
| "build / reconstruct from traversals" | preorder gives the root; inorder splits |
| "prefix" / "starts with" / autocomplete | ⭐ **Trie** |
| "serialize / deserialize" | preorder + null markers |

⭐ **The BST fact worth more than any other in this topic: an inorder traversal of a BST is sorted.**
Whenever a problem says "BST" **and** implies order — validate, k-th smallest, closest value, range sum —
**that's inorder.** Half of all BST problems collapse the second you remember this.

---

## 2. The templates

**⭐ DFS — the shape of almost everything:**
```python
def max_depth(root):
    if not root: return 0                          # ⭐ 1. base case FIRST, always
    l = max_depth(root.left)                       #   2. trust the recursion
    r = max_depth(root.right)
    return 1 + max(l, r)                           #   3. combine
```
⭐ **Base case, recurse, combine.** Three lines, and it is *most* of this topic.

⭐ **The mental discipline that makes recursion easy:** *"Assume `max_depth` already works for the
children. Given the two answers, what's mine?"* **Do not trace the stack.** Trust it. That single habit is
the difference between 5-line solutions and 30-line ones.

**The traversals — one shape, one moved line:**
```python
def inorder(root, out):
    if not root: return
    inorder(root.left, out)
    out.append(root.val)      # ⭐ MIDDLE → sorted, for a BST
    inorder(root.right, out)
# preorder:  visit BEFORE  → root first → good for COPYING / SERIALIZING
# postorder: visit AFTER   → children first → good for DELETING / bottom-up sizes
```
⭐ **Where you put the visit line is the entire difference.** Preorder = top-down (you have the answer
before descending). Postorder = bottom-up (you need the children's answers first). **When a problem needs
info from below, it's postorder — that recognition saves you a lot of flailing.**

**⭐ BFS — anything with "level":**
```python
from collections import deque
def level_order(root):
    if not root: return []
    q, res = deque([root]), []
    while q:
        level = []
        for _ in range(len(q)):        # ⭐ SNAPSHOT the size — this is the whole trick
            node = q.popleft()
            level.append(node.val)
            if node.left:  q.append(node.left)
            if node.right: q.append(node.right)
        res.append(level)
    return res
```
⭐ **`for _ in range(len(q))` is the entire pattern.** It freezes the count *before* you start adding
children, so the inner loop drains exactly one level. ⚠️ **Without that snapshot, levels bleed into each
other** — and it's a subtle bug because the output looks *almost* right.

**⭐ BST search — this is where the B in BST earns its keep:**
```python
def search_bst(root, val):
    while root:
        if   val < root.val: root = root.left     # ⭐ the ENTIRE left subtree is < root.
        elif val > root.val: root = root.right    #    Discarded. Instantly.
        else: return root
    return None
```
⭐ **That's binary search on a tree** — each comparison discards half. Same idea as topic 06.

**⚠️ Validate BST — the trap everybody falls into:**
```python
def is_valid_bst(root, lo=float('-inf'), hi=float('inf')):
    if not root: return True
    if not (lo < root.val < hi): return False
    return (is_valid_bst(root.left,  lo, root.val) and     # ⭐ bounds NARROW as you descend
            is_valid_bst(root.right, root.val, hi))
```
⚠️ **The trap: checking only `node.left.val < node.val < node.right.val` is WRONG.** Consider
`[5, 1, 6, null, null, 3, 7]` — every local check passes, but `3` sits in the right subtree of `5` and is
less than `5`. ⭐ **A BST is a global property, not a local one.** You must carry bounds down. *(The
inorder-must-be-sorted approach also works, and is arguably cleaner.)* **This is one of the most-asked
gotchas in the entire interview canon.**

**⭐ Lowest Common Ancestor — BST version is embarrassingly short:**
```python
def lca_bst(root, p, q):
    while root:
        if   p.val < root.val > q.val: root = root.left    # both smaller → go left
        elif p.val > root.val < q.val: root = root.right   # both bigger  → go right
        else: return root                                  # ⭐ they SPLIT here. That's the LCA.
    # General binary tree (no BST ordering) needs a different, also-short recursion.
```
⭐ **The insight: the LCA is exactly the node where p and q stop agreeing on direction.**

**Trie:**
```python
class Trie:
    def __init__(self):  self.root = {}
    def insert(self, w):
        node = self.root
        for c in w: node = node.setdefault(c, {})
        node['$'] = True                      # ⭐ end marker — "app" vs prefix of "apple"
    def _find(self, w):
        node = self.root
        for c in w:
            if c not in node: return None
            node = node[c]
        return node
    def search(self, w):     n = self._find(w); return n is not None and '$' in n
    def startsWith(self, p): return self._find(p) is not None
```
⭐ **A trie is just nested dicts.** Don't write a node class in an interview unless asked. ⚠️ **The `'$'`
marker is the whole reason `search` and `startsWith` differ** — without it you can't tell a complete word
from a prefix of one.

---

## 3. Complexity

| | |
|---|---|
| DFS / BFS | O(n) time, ⭐ **O(h) space for DFS** (call stack), **O(w) for BFS** (widest level) |
| Balanced tree | h = log n |
| ⚠️ **Degenerate tree** | ⚠️ **h = n** — a linked list. **Say this when asked about worst case.** |
| BST search / insert | O(h) → O(log n) balanced, ⚠️ **O(n) worst** |
| Trie insert / search | ⭐ **O(m)**, m = word length — **independent of how many words are stored** |

⭐ **The trie's selling point in one line: O(m) lookup no matter whether you've stored 10 words or 10
million.** That's why autocomplete is a trie and not a loop over a list.

---

## 4. Gotchas

- ⚠️ **Base case first.** `if not root: return ...`. Forget it → `AttributeError` on `None`.
- ⚠️ **Validate BST is a GLOBAL property.** Local checks pass on invalid trees. **The classic trap** (§2).
- ⚠️ **BFS: snapshot `len(q)`** before the inner loop.
- ⭐ **"Level" or "shortest" → BFS.** ⭐ **DFS finds *a* path; BFS finds the *shortest* one.** Getting this
  backwards costs you the problem.
- ⚠️ **Diameter isn't the return value.** The recursion returns *height*; the diameter is tracked in a
  **side variable** (`nonlocal best`). ⭐ **This "return one thing, track another" shape recurs constantly**
   — Max Path Sum, House Robber III, Balanced Tree. **Learn it as its own idea.**
- ⚠️ **Python recursion limit ≈ 1000.** A degenerate 10⁵-node tree → `RecursionError`. Mention it; iterate
  if pressed.
- ⭐ **Trie: don't build a Node class.** Nested dicts. You're on a clock.

---

## 5. The problems

| Problem | Why |
|---|---|
| **Invert Binary Tree** | ⭐ the famous one (the Homebrew tweet). Three lines. |
| ⭐ **Maximum Depth** | base/recurse/combine in its purest form |
| **Same Tree / Subtree of Another Tree** | recursion on two trees at once |
| ⭐ **Diameter of Binary Tree** | ⭐ **return height, track best in a side variable** |
| **Balanced Binary Tree** | same shape — return height, flag imbalance |
| ⭐ **Binary Tree Level Order Traversal** | *the* BFS. `len(q)` snapshot. |
| **Right Side View** | BFS, last of each level |
| **Count Good Nodes** | DFS carrying a max down — preorder thinking |
| ⭐ **Validate BST** | ⭐ **the bounds trap. Do not skip this one.** |
| **Kth Smallest in a BST** | ⭐ inorder + counter. Trivial *if* you remember inorder is sorted. |
| **LCA of a BST** | "where they split" |
| **Construct Tree from Preorder & Inorder** | preorder→root, inorder→split |
| ⭐ **Binary Tree Maximum Path Sum** | **hard.** Return-one/track-another again. ⚠️ Clamp negatives to 0. |
| ⭐ **Serialize and Deserialize** | preorder + null markers. Genuinely asked. |
| ⭐ **Implement Trie** | write it once |
| **Design Add and Search Words** | trie + DFS for `.` wildcards |
| ⭐ **Word Search II** | ⭐ **trie + backtracking on a grid.** The classic "two patterns" hard. |

⭐ **If you do four: Level Order, Validate BST, Diameter, Implement Trie.** BFS, the trap, the
return-one/track-another shape, and the trie.

---

## 6. Key Takeaways

- ⭐ **Base case, recurse, combine.** Trust the recursion — **do not trace the stack.** That habit *is* the
  skill.
- ⭐ **"Level" or "shortest" → BFS.** ⭐ **`for _ in range(len(q))` is the level-order trick.**
- ⭐ **Inorder on a BST is sorted.** Half of BST problems dissolve on that one fact.
- ⚠️ **A BST is a global property.** Carry bounds down. **Local checks are the classic wrong answer.**
- ⭐ **Where you put the visit line = preorder/inorder/postorder.** ⭐ **Need info from below → postorder.**
- ⭐ **"Return one thing, track another in a side variable"** — Diameter, Max Path Sum, Balanced. **This is
  a pattern, not a trick.** Learn it by name.
- ⭐ **Tries are nested dicts, O(m) regardless of corpus size**, with an end marker. That's why
  autocomplete is a trie.
- ⚠️ **Degenerate tree → h = n.** Python recursion limit ≈ 1000.

---

## 7. Check Your Understanding

1. ⭐ **What are the three lines of every DFS solution?**
2. ⭐ **Why is "don't trace the recursion in your head" good advice?** What do you do instead?
3. ⭐ **When BFS and when DFS?** What word in the problem decides it?
4. Why `for _ in range(len(q))`? What breaks without it, and why is the bug hard to spot?
5. ⭐ **Give a tree where local BST checks pass but the tree is invalid.** Why does the bounds version fix it?
6. ⭐ **What's special about inorder on a BST?** Name two problems that become trivial from it.
7. Preorder vs postorder — when do you need each?
8. ⭐ **Diameter: why can't you just return the diameter from the recursion?** What do you return instead?
9. Max Path Sum: why clamp negative child sums to 0?
10. Why does a trie need an end marker? What breaks without it?
11. ⭐ **Why is a trie O(m) and not O(number of words)?** Why does that matter for autocomplete?
12. Worst-case height of a BST? What does that do to your complexity claim?

**Do this now:**
- ⭐ **Validate BST**, 25 minutes. ⭐ **Try the naive local check first and construct the tree that breaks
  it.** Breaking your own wrong answer is worth ten correct submissions.
- Then **Diameter of Binary Tree.** Notice the return-one/track-another shape. Then look at **Max Path
  Sum** and realise it's the same shape. ⭐ **That's the recognition rep.**

---

### What's next
→ **09 · Heaps & Priority Queues** — the answer to every "top K" problem, and why you don't sort.

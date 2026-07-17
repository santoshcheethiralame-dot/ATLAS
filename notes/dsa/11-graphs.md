# 11 · Graphs

> **The biggest topic, and the one with the best payoff-per-hour** — because ⭐ **a huge fraction of
> "hard" problems are graphs in disguise**, and once you see the graph, the algorithm is one you already
> know.
>
> **The one idea: if things have relationships, it's a graph.** A grid is a graph. Course prerequisites
> are a graph. Word transformations are a graph. ⭐ **The hard part is never the algorithm — it's noticing.**

---

## 1. Recognise it

**Obvious:** the word "graph", "nodes", "edges", "network".

⭐ **Non-obvious — and this is where the marks are:**
- ⭐ **A grid IS a graph.** Each cell is a node; neighbours are edges. **"Islands", "rotting oranges",
  "flood fill", "maze" — all graphs.** ⭐ **Most people's first graph problem is a grid and they don't
  realise it.**
- ⭐ **"prerequisites" / "dependencies" / "ordering" → topological sort**
- "**connected** / groups / provinces / friend circles" → ⭐ **DFS or Union-Find**
- "transform word A into word B one letter at a time" → ⭐ **BFS on an implicit graph** *(the nodes are
  words; you never build the graph, you generate neighbours on the fly)*
- "cheapest / shortest path **with weights**" → ⭐ **Dijkstra**
- "shortest path, **unweighted**" → ⭐ **BFS. Never Dijkstra. Never DFS.**

⭐ **The decision table — internalise this:**
| Need | Use |
|---|---|
| ⭐ **Shortest path, unweighted** | ⭐ **BFS** — *first* time you reach a node is *always* optimal |
| Just reach / explore / count components | DFS (shorter code) |
| ⭐ **Shortest path, weighted, non-negative** | ⭐ **Dijkstra** (BFS + a heap) |
| Weighted with **negative** edges | Bellman-Ford |
| ⭐ **Ordering with dependencies** | ⭐ **Topological sort** (Kahn's) |
| ⭐ **"Are these connected?" / merging groups** | ⭐ **Union-Find** |
| Minimum cost to connect everything | MST (Prim = Dijkstra-ish, or Kruskal = sort + Union-Find) |

⭐ **"Shortest path in an unweighted graph = BFS" is the single highest-frequency graph fact.** ⚠️ **DFS
finds *a* path, not the shortest.** People reach for DFS because recursion is comfortable, and quietly get
it wrong.

---

## 2. The templates

**⭐ Grid DFS — Number of Islands, and a hundred relatives:**
```python
def num_islands(grid):
    R, C = len(grid), len(grid[0])
    def sink(r, c):
        if not (0 <= r < R and 0 <= c < C) or grid[r][c] != '1': return
        grid[r][c] = '0'                              # ⭐ mark visited = sink it
        for dr, dc in ((0,1),(0,-1),(1,0),(-1,0)): sink(r+dr, c+dc)
    count = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == '1':
                count += 1; sink(r, c)                # ⭐ one DFS = one whole island
    return count
```
⭐ **The pattern: loop every cell; each time you find an unvisited one, that's a new component — flood it
entirely.** ⚠️ **Mark visited on ENTRY, not exit,** or you'll revisit and infinite-loop.

**⭐ BFS — shortest path, and the `len(q)` snapshot returns:**
```python
from collections import deque
def orange_rot(grid):
    q = deque(all_rotten_cells)         # ⭐ MULTI-SOURCE: seed them ALL at once
    minutes = 0
    while q and fresh:
        for _ in range(len(q)):         # ⭐ same trick as topic 08 — one level = one minute
            r, c = q.popleft()
            for nr, nc in neighbours(r, c):
                if grid[nr][nc] == FRESH:
                    grid[nr][nc] = ROTTEN; fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return -1 if fresh else minutes
```
⭐ **Multi-source BFS is beautiful and underused: seed the queue with every source, and you get the
distance to the *nearest* source for free, in one pass.** No loop over sources. *(01 Matrix, Walls and
Gates, Rotting Oranges — all the same.)*

**⭐ Topological sort (Kahn's) — the "course schedule" pattern:**
```python
def can_finish(n, prereqs):
    graph, indeg = defaultdict(list), [0] * n
    for course, pre in prereqs:
        graph[pre].append(course); indeg[course] += 1

    q = deque([i for i in range(n) if indeg[i] == 0])   # ⭐ no prerequisites → start here
    seen = 0
    while q:
        node = q.popleft(); seen += 1
        for nxt in graph[node]:
            indeg[nxt] -= 1                            # ⭐ one prerequisite satisfied
            if indeg[nxt] == 0: q.append(nxt)          #    all satisfied → now available
    return seen == n                                   # ⭐ didn't see all → a CYCLE exists
```
⭐ **`seen == n` is the cycle check, and it's the elegant part.** If a cycle exists, everyone in it is
waiting on someone else in it, so their in-degree never hits zero, so they never enter the queue. **The
count catches it for free.** *(Note: this is topic 06 of System Design's dependency-graph idea, in
miniature — and it's how build tools and package managers actually work.)*

**⭐ Dijkstra — it is literally BFS with a heap:**
```python
import heapq
def dijkstra(graph, start, n):
    dist = {start: 0}
    pq = [(0, start)]                                  # ⭐ (cost, node) — cost FIRST for the heap
    while pq:
        d, node = heapq.heappop(pq)                    # ⭐ always expand the CHEAPEST frontier node
        if d > dist.get(node, float('inf')): continue  # ⚠️ stale entry — skip it
        for nxt, w in graph[node]:
            nd = d + w
            if nd < dist.get(nxt, float('inf')):
                dist[nxt] = nd; heapq.heappush(pq, (nd, nxt))
    return dist
```
⭐ **BFS uses a queue and finds fewest-edges. Dijkstra swaps the queue for a min-heap and finds
lowest-cost. That's the entire difference.** Say that sentence in an interview and you've demonstrated
you understand both.
⚠️ **Negative edges break it** — Dijkstra assumes that once you pop a node, you've found its best path.
A negative edge could improve it later. **That assumption is the algorithm.**

**⭐ Union-Find — small, weird, and everywhere:**
```python
class DSU:
    def __init__(self, n): self.p = list(range(n)); self.rank = [0]*n
    def find(self, x):
        while self.p[x] != x:
            self.p[x] = self.p[self.p[x]]        # ⭐ path compression — one line, huge win
            x = self.p[x]
        return x
    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb: return False                # ⭐ already connected → this edge makes a CYCLE
        if self.rank[ra] < self.rank[rb]: ra, rb = rb, ra
        self.p[rb] = ra
        if self.rank[ra] == self.rank[rb]: self.rank[ra] += 1
        return True
```
⭐ **`union` returning `False` means "already connected"** — which *is* cycle detection, *is* the
redundant-connection answer, and *is* Kruskal's filter. **One tiny structure, three problems.**

---

## 3. Complexity

| | |
|---|---|
| BFS / DFS | **O(V + E)** |
| Grid | **O(R·C)** — every cell once |
| Topological sort | O(V + E) |
| ⭐ **Dijkstra (heap)** | ⭐ **O(E log V)** |
| ⭐ **Union-Find** | ⭐ **~O(1) amortised** (α(n), the inverse Ackermann — **effectively constant**) |
| Bellman-Ford | O(V·E) |

⚠️ **DFS recursion depth = O(V).** A 10⁵-node graph → `RecursionError` in Python. **Use an explicit stack
or raise the limit — and mention it.**

---

## 4. Gotchas

- ⚠️ **Mark visited when you ENQUEUE, not when you dequeue.** ⭐ **Otherwise the same node gets queued
  many times before it's ever processed, and you blow up.** Subtle, and it *works* on small tests.
- ⚠️ **`list.pop(0)` instead of `deque.popleft()`** → O(n) per op → TLE. **The silent Python killer**
  (topic 01 §5).
- ⭐ **DFS ≠ shortest path.** Unweighted shortest → **BFS**, always.
- ⚠️ **Dijkstra with negative edges is wrong** — not slow, *wrong*.
- ⚠️ **Directed vs undirected.** Undirected → add **both** edges. Half of all "my graph code is broken" is
  this.
- ⚠️ **Disconnected graphs** — one BFS from one node doesn't reach everything. Loop over all nodes.
- ⭐ **Don't build the graph when you don't need to.** Word Ladder's neighbours are *generated*
  (`c*g`, `d*g`, ...). ⭐ **"Implicit graph" is a real and useful idea** — the graph exists conceptually
  without existing in memory.

---

## 5. The problems

| Problem | Why |
|---|---|
| ⭐ **Number of Islands** | ⭐ **the canonical grid DFS. Start here.** |
| **Max Area of Island** | same, return a size |
| **Clone Graph** | DFS + a hash map old→new |
| ⭐ **Rotting Oranges** | ⭐ **multi-source BFS** |
| **Pacific Atlantic Water Flow** | ⭐ reverse the thinking — DFS *inward from* the oceans |
| **Surrounded Regions** | mark from the border, then flip |
| ⭐ **01 Matrix / Walls and Gates** | multi-source BFS again — notice it's the same code |
| ⭐ **Course Schedule I & II** | ⭐ **topological sort + the `seen == n` cycle check** |
| **Alien Dictionary** | ⭐ topo sort, well disguised. Build the graph from ordering pairs. |
| ⭐ **Word Ladder** | ⭐ **BFS on an implicit graph.** The "aha" problem. |
| **Number of Connected Components** | Union-Find (or DFS) |
| ⭐ **Redundant Connection** | ⭐ **Union-Find in three lines** — `union` returns False → that's the edge |
| **Graph Valid Tree** | n-1 edges + fully connected + no cycle |
| ⭐ **Network Delay Time** | ⭐ **Dijkstra. Write it once, properly.** |
| **Cheapest Flights Within K Stops** | ⚠️ Dijkstra needs care — Bellman-Ford is cleaner |
| **Min Cost to Connect All Points** | MST — Prim's with a heap |
| **Reconstruct Itinerary** | Hierholzer's (Eulerian path) — niche but asked |

⭐ **If you do four: Number of Islands, Course Schedule, Word Ladder, Network Delay Time.** Grid DFS, topo
sort, implicit BFS, Dijkstra. **Those four cover most of what gets asked.**

---

## 6. Key Takeaways

- ⭐ **If things have relationships, it's a graph. A grid is a graph.** ⭐ **Noticing is the skill; the
  algorithm is the easy part.**
- ⭐ **Unweighted shortest path = BFS.** Always. ⚠️ **DFS finds *a* path, not the shortest** — the comfort
  of recursion leads people wrong here.
- ⭐ **Dijkstra is BFS with a heap.** Queue → fewest edges. Min-heap → lowest cost. ⚠️ **Negative edges
  break the core assumption.**
- ⭐ **"Prerequisites/ordering" = topological sort**, and ⭐ **`seen == n` catches cycles for free.**
- ⭐ **Union-Find is ~O(1) and answers "connected?", "cycle?", and Kruskal's** — all from `union`
  returning `False`.
- ⭐ **Multi-source BFS: seed every source, get nearest-source distance in one pass.**
- ⭐ **Implicit graphs — generate neighbours, don't build the thing.** (Word Ladder.)
- ⚠️ **Mark visited on enqueue** · **`deque`, not `list.pop(0)`** · **undirected = both directions** ·
  **loop all nodes for disconnected graphs** · **recursion depth is O(V).**

---

## 7. Check Your Understanding

1. ⭐ **Name three problems that are graphs but don't say "graph".**
2. ⭐ **Why BFS and not DFS for unweighted shortest path?** What's DFS's actual guarantee?
3. ⭐ **What's the one-sentence difference between BFS and Dijkstra?**
4. ⭐ **Why does Dijkstra break on negative edges?** Which assumption dies?
5. ⭐ **Why does `seen == n` detect a cycle in Kahn's?** Trace what happens to the cycle's nodes.
6. Why mark visited on enqueue rather than dequeue? What goes wrong?
7. ⭐ **Union-Find: what does `union` returning `False` mean, and which three problems does it solve?**
8. What is path compression and why is it one line?
9. ⭐ **Explain multi-source BFS.** Why does it give nearest-source distance in one pass?
10. ⭐ **Word Ladder — what are the nodes? The edges? Do you build the graph?**
11. Pacific Atlantic: why search *from* the oceans instead of from each cell?
12. Why is a 10⁵-node DFS dangerous in Python?

**Do this now:**
- ⭐ **Number of Islands**, 25 minutes, from memory. Then **Rotting Oranges** — notice it's the same grid
  walk with a queue and a level counter.
- ⭐ **Course Schedule.** Then look at **Alien Dictionary** and see topo sort wearing a costume. ⭐ **That
  recognition is worth more than either solution.**
- Write **Dijkstra** once, carefully. You'll reuse it, and it's the same heap from topic 09.

---

### What's next
→ **12 · Dynamic Programming** — the one everyone fears, which is really just ⭐ **backtracking that
remembers.**

const categorizedDSAContent = {
  "The OA & Pattern Recognition": [
    { title: "NeetCode — the practice roadmap", url: "https://neetcode.io/practice", notes: "NOTE: ⭐ The best free structured path. The roadmap view shows the dependency order." },
    { title: "Sean Prashad — LeetCode Patterns", url: "https://seanprashad.com/leetcode-patterns/", notes: "NOTE: Problems tagged BY PATTERN, with the recognition hints. Exactly the right framing." },
    { title: "Striver's A2Z DSA Sheet", url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/", notes: "NOTE: The most-used sheet in India. Very thorough, ordered, free." },
    { title: "Tech Interview Handbook", url: "https://www.techinterviewhandbook.org/", notes: "NOTE: The whole interview process, not just the algorithms." },
    { title: "Big-O Cheat Sheet", url: "https://www.bigocheatsheet.com/", notes: "NOTE: Pin this. Know the table cold — you'll state complexity out loud in every round." },
    { title: "Competitive Programmer's Handbook (FREE BOOK)", url: "https://cses.fi/book/book.pdf", notes: "NOTE: Free, dense, excellent. Beyond interview level, but the best reference here." },
  ],
  "Arrays & Hashing": [
    { title: "NeetCode — Arrays & Hashing", url: "https://neetcode.io/practice" },
    { title: "Python: dict, set, Counter, defaultdict", url: "https://docs.python.org/3/library/collections.html", notes: "NOTE: Counter and defaultdict remove most of the boilerplate in this pattern." },
    { title: "Prefix sums explained", url: "https://usaco.guide/silver/prefix-sums", notes: "NOTE: ⭐ The trick behind 'subarray sum equals K'. Learn it once, use it forever." },
    { title: "VisuAlgo — Hash Table", url: "https://visualgo.net/en/hashtable" },
  ],
  "Two Pointers": [
    { title: "NeetCode — Two Pointers", url: "https://neetcode.io/practice" },
    { title: "Two pointers technique explained", url: "https://www.geeksforgeeks.org/two-pointers-technique/" },
    { title: "Fast & slow pointers (Floyd's cycle detection)", url: "https://en.wikipedia.org/wiki/Cycle_detection", notes: "NOTE: The tortoise and hare. Shows up in linked lists AND array problems." },
  ],
  "Sliding Window": [
    { title: "NeetCode — Sliding Window", url: "https://neetcode.io/practice" },
    { title: "Sliding window patterns — fixed vs variable", url: "https://www.geeksforgeeks.org/window-sliding-technique/" },
    { title: "Grokking the Coding Interview — patterns", url: "https://www.educative.io/courses/grokking-coding-interview-patterns-python", notes: "NOTE: The course that popularised teaching by pattern rather than by problem." },
  ],
  "Stack & Monotonic Stack": [
    { title: "NeetCode — Stack", url: "https://neetcode.io/practice" },
    { title: "Monotonic stack explained", url: "https://leetcode.com/discuss/study-guide/2347639/A-comprehensive-guide-and-template-for-monotonic-stack-based-problems", notes: "NOTE: ⭐ 'Next greater element' and everything like it. One template, many problems." },
    { title: "VisuAlgo — Stack & Queue", url: "https://visualgo.net/en/list" },
  ],
  "Binary Search": [
    { title: "NeetCode — Binary Search", url: "https://neetcode.io/practice" },
    { title: "Binary search — the definitive template", url: "https://leetcode.com/discuss/study-guide/786126/Python-Powerful-Ultimate-Binary-Search-Template-Solved-many-problems", notes: "NOTE: ⭐ 'Binary search on the ANSWER' — the idea that unlocks the hard ones." },
    { title: "Python bisect module", url: "https://docs.python.org/3/library/bisect.html", notes: "NOTE: Don't hand-roll it when you don't have to." },
    { title: "Why binary search is hard to write correctly", url: "https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/", notes: "NOTE: Google's famous post — the overflow bug that lived in JDK for 9 years." },
  ],
  "Linked Lists": [
    { title: "NeetCode — Linked List", url: "https://neetcode.io/practice" },
    { title: "Reversing a linked list — visualised", url: "https://visualgo.net/en/list" },
    { title: "Dummy head node technique", url: "https://www.geeksforgeeks.org/dummy-node-in-linked-list/", notes: "NOTE: ⭐ Removes almost all edge-case handling. Use it every time." },
  ],
  "Trees, BSTs & Tries": [
    { title: "NeetCode — Trees & Tries", url: "https://neetcode.io/practice" },
    { title: "VisuAlgo — Binary Search Tree", url: "https://visualgo.net/en/bst", notes: "NOTE: Watch the traversals animate. It's worth ten minutes." },
    { title: "Tree traversals (inorder/preorder/postorder)", url: "https://www.geeksforgeeks.org/tree-traversals-inorder-preorder-and-postorder/" },
    { title: "Trie data structure explained", url: "https://www.geeksforgeeks.org/trie-insert-and-search/" },
  ],
  "Heaps & Priority Queues": [
    { title: "NeetCode — Heap / Priority Queue", url: "https://neetcode.io/practice" },
    { title: "Python heapq — the docs", url: "https://docs.python.org/3/library/heapq.html", notes: "NOTE: ⭐ Min-heap only. Negate values for a max-heap. Know this before the timer starts." },
    { title: "VisuAlgo — Binary Heap", url: "https://visualgo.net/en/heap" },
    { title: "Two-heaps pattern (median of a stream)", url: "https://www.educative.io/courses/grokking-coding-interview-patterns-python" },
  ],
  "Backtracking": [
    { title: "NeetCode — Backtracking", url: "https://neetcode.io/practice" },
    { title: "Backtracking template & explanation", url: "https://leetcode.com/problems/permutations/solutions/18239/a-general-approach-to-backtracking-questions-in-java-subsets-permutations-combination-sum-palindrome-partitioning/", notes: "NOTE: ⭐ One template covers subsets, permutations, combinations and partitioning." },
    { title: "Recursion visualised", url: "https://visualgo.net/en/recursion" },
  ],
  "Graphs": [
    { title: "NeetCode — Graphs & Advanced Graphs", url: "https://neetcode.io/practice" },
    { title: "VisuAlgo — Graph Traversal (BFS/DFS)", url: "https://visualgo.net/en/dfsbfs", notes: "NOTE: ⭐ Watch BFS and DFS run side by side. This is the fastest way to internalise them." },
    { title: "Topological sort explained", url: "https://www.geeksforgeeks.org/topological-sorting/", notes: "NOTE: The 'course schedule' pattern — cycle detection in a DAG." },
    { title: "Dijkstra's algorithm — visualised", url: "https://visualgo.net/en/sssp" },
    { title: "Union-Find (Disjoint Set Union)", url: "https://cp-algorithms.com/data_structures/disjoint_set_union.html", notes: "NOTE: ⭐ Deceptively simple, shows up constantly (connected components, MST, cycle detection)." },
  ],
  "Dynamic Programming": [
    { title: "NeetCode — 1-D and 2-D DP", url: "https://neetcode.io/practice" },
    { title: "DP for beginners — patterns list", url: "https://leetcode.com/discuss/study-guide/458695/Dynamic-Programming-Patterns", notes: "NOTE: ⭐ The classic post. DP is ~6 recurring shapes, not infinite creativity." },
    { title: "Competitive Programmer's Handbook — ch.7 DP", url: "https://cses.fi/book/book.pdf" },
    { title: "Memoization vs tabulation", url: "https://www.geeksforgeeks.org/tabulation-vs-memoization/" },
    { title: "Errichto — DP video series", url: "https://www.youtube.com/watch?v=YBSt1jYwVfU", notes: "NOTE: Genuinely excellent. Competitive-programming rigour, explained clearly." },
  ],
  "Greedy, Intervals & Bit Manipulation": [
    { title: "NeetCode — Greedy, Intervals, Bit Manipulation", url: "https://neetcode.io/practice" },
    { title: "Kadane's algorithm explained", url: "https://www.geeksforgeeks.org/largest-sum-contiguous-subarray/", notes: "NOTE: Maximum subarray. Also a 1-D DP in disguise — a nice thing to notice." },
    { title: "Interval problems — the sort-first pattern", url: "https://leetcode.com/discuss/study-guide/2166045/line-sweep-algorithms-question-bank", notes: "NOTE: ⭐ Almost every interval problem starts with 'sort by start (or end)'." },
    { title: "Bit manipulation tricks", url: "https://graphics.stanford.edu/~seander/bithacks.html", notes: "NOTE: The famous Stanford bit-twiddling page. Mostly for fun; XOR tricks do appear." },
    { title: "Why greedy works (exchange argument)", url: "https://cp-algorithms.com/", notes: "NOTE: Greedy is only correct if you can prove it. Know when it fails." },
  ],
};

export default categorizedDSAContent;

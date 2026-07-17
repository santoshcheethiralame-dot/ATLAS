# 05 · Vector Databases & Embeddings

> **Read top to bottom.** This is the **engine under RAG's hood** (topic 04). You met embeddings briefly
> in DL topic 08 (Word2Vec, king−man+woman≈queen); here we go deeper and practical: what modern
> embeddings are, how "similarity" is actually computed, and how a vector database finds the closest
> matches among millions of vectors in milliseconds. Explained plainly.

---

## 1. Embeddings — meaning as coordinates

### 1.1 The core idea (recap + upgrade)
An **embedding** turns a piece of text into a **list of numbers (a vector)** — say 768 or 1,536 of them —
positioned in a "meaning space" such that **things with similar meaning end up close together.**

Think of it as **GPS coordinates for meaning.** Just as latitude/longitude place a city on Earth so that
nearby numbers = nearby places, an embedding places text in a high-dimensional space so that nearby
vectors = similar meanings.

```
"How do I get a refund?"   →  [0.12, -0.44, 0.87, ... ]  ┐  these two land
"What's your return policy?" → [0.14, -0.41, 0.85, ... ] ┘  right next to each other

"How do I bake bread?"     →  [-0.71, 0.33, -0.02, ...]     ← far away
```

**Why this is magic for search:** the first two share almost **no words** ("refund" vs "return",
"get" vs "policy") — a keyword search would miss the connection entirely. But their *meanings* are nearly
identical, so their vectors are neighbours. **This is semantic search** — searching by meaning, not
spelling. It's what makes RAG work.

### 1.2 Word embeddings vs modern text embeddings
- **DL topic 08 (Word2Vec/GloVe)** gave each *word* one fixed vector. Great for demonstrating the idea,
  limited in practice ("bank" got one vector for both meanings).
- **Modern embedding models** are Transformers that embed **whole sentences, paragraphs, or documents**,
  and they're **contextual** — "bank" in "river bank" embeds differently than in "bank account". These
  are what you use in RAG.

**Popular options:** OpenAI's `text-embedding-3`, Cohere Embed, and open models from the
**sentence-transformers** family (e.g. `all-MiniLM-L6-v2` — small, fast, free, runs locally; great for
learning).

### 1.3 Rules you must follow
- **Use the SAME embedding model for indexing and querying.** Different models produce incompatible
  spaces — mixing them yields garbage results. (A classic beginner bug: switch models, forget to
  re-index, wonder why RAG broke.)
- **Changing your embedding model means re-embedding everything.** Plan for it.
- **Dimensions** (how many numbers per vector) trade quality vs cost/speed: bigger = richer but heavier.
  Some modern models let you truncate dimensions to trade quality for speed.
- **Watch the input limit** — embedding models have a max token length; text beyond it is silently
  truncated. (Another reason chunking matters — topic 04.)

---

## 2. How "similarity" is actually measured

Once text is vectors, "similar" becomes a math question: **how close are these two vectors?**

### 2.1 Cosine similarity (the standard)
The most common measure. It looks at the **angle** between two vectors, ignoring their length:
$$\text{cosine similarity} = \cos(\theta) = \frac{A \cdot B}{\lVert A \rVert \, \lVert B \rVert}$$
**In plain English:** are these two vectors *pointing in the same direction*? Scores run from:
- **1** = pointing the same way → same meaning,
- **0** = perpendicular → unrelated,
- **−1** = opposite directions.

**Why the *angle* and not the distance?** Because direction captures *what the text is about*, while
length tends to track things like text length or word frequency. A one-sentence and a one-paragraph
explanation of the same idea should count as similar — cosine says they are.

### 2.2 Others you'll see
- **Dot product** — like cosine but *not* normalized, so magnitude matters. (If vectors are normalized to
  length 1, dot product and cosine are identical — which is why many systems normalize and use dot
  product for speed.)
- **Euclidean (L2) distance** — plain straight-line distance. Works, but cosine is usually preferred for
  text.

**Default advice:** use **cosine** for text embeddings unless your model's docs say otherwise.

---

## 3. Vector Databases — finding neighbours, fast

### 3.1 The problem
You have 5 million chunk-vectors. A query arrives. Comparing it against all 5 million one by one
(**brute-force / exact k-NN**) is accurate but too slow for a live app. You need the nearest neighbours in
milliseconds.

### 3.2 The solution: ANN (Approximate Nearest Neighbour)
Vector databases use clever index structures to find the *almost*-certainly-nearest vectors without
checking them all. It's **approximate** — you trade a tiny bit of accuracy (you might miss a borderline
match) for enormous speed gains. Nearly always the right trade.

The dominant algorithm is **HNSW (Hierarchical Navigable Small World)**. The intuition: it builds a
**multi-layer graph of vectors, like a road network with highways and local streets.** Search starts on
the sparse "highway" layer to jump roughly into the right region of space, then drops to denser layers to
navigate to the precise neighbourhood. You skip the entire rest of the map. (Other approaches: IVF —
partition space into cells and search only the nearest cells; PQ — compress vectors to save memory.)

**The knobs** trade recall vs speed: search harder (explore more of the graph) → more accurate, slower.
Defaults are usually fine to start.

### 3.3 What a vector DB gives you beyond raw search
This is why you use a database instead of a NumPy array:
- **Metadata filtering** — "only chunks from 2026, from the engineering handbook, that this user may see."
  (Critical for permissions — topic 04.)
- **CRUD** — add/update/delete documents without rebuilding everything.
- **Persistence & scale** — survives restarts, handles millions of vectors, sharding, replication.
- **Hybrid search** — many now combine vector + keyword (BM25) search natively — the big RAG upgrade from
  topic 04.

### 3.4 The options (choosing one)
| Tool | What it is | Good for |
|---|---|---|
| **FAISS** (Meta) | a *library*, not a server; in-memory, very fast | learning, offline experiments, embedding in an app |
| **Chroma** | lightweight, open-source, runs locally in a few lines | **prototypes, learning, small apps** — start here |
| **Qdrant / Weaviate / Milvus** | full open-source vector DBs, self-hostable | production, scale, self-hosting |
| **Pinecone** | fully managed cloud service | production without ops work |
| **pgvector** | a Postgres extension | **you already use Postgres** — often the pragmatic real answer |

> **Honest advice:** start with **Chroma** (or FAISS) while learning. In production, **pgvector is
> underrated** — if your data's already in Postgres, adding a vector column beats running a whole extra
> database. Don't over-engineer this; the vector DB is rarely your bottleneck (chunking and retrieval
> strategy are).

---

## 4. Beyond RAG — other uses of embeddings

Embeddings aren't only for RAG:
- **Semantic search** — site/product search that understands meaning.
- **Recommendations** — "items similar to this one" = nearest neighbours in embedding space.
- **Clustering & topic discovery** — embed documents, then cluster (ML track topic 05) to find themes.
- **Deduplication** — near-identical items have near-identical vectors.
- **Classification** — embed text, then train a simple classifier on the vectors (often a strong, cheap
  baseline).
- **Anomaly detection** — points far from every cluster.

---

## 5. Code

```python
# --- Seeing embeddings & similarity directly (the intuition) ---
from sentence_transformers import SentenceTransformer
import numpy as np

model = SentenceTransformer('all-MiniLM-L6-v2')     # small, free, local
texts = ["How do I get a refund?", "What's your return policy?", "How do I bake bread?"]
vecs = model.encode(texts, normalize_embeddings=True)   # normalized → dot == cosine
print(vecs.shape)                                    # (3, 384) → 3 texts, 384 numbers each

def cos(a, b): return float(np.dot(a, b))            # cosine (since normalized)
print(cos(vecs[0], vecs[1]))   # ~0.7  → refund vs returns: SIMILAR (no shared words!)
print(cos(vecs[0], vecs[2]))   # ~0.05 → refund vs bread: UNRELATED

# --- Using a real vector DB (Chroma) ---
import chromadb
client = chromadb.Client()
col = client.create_collection("docs")
col.add(
    ids=["1", "2"],
    documents=["Refunds are issued within 30 days.", "Our bread recipe uses rye flour."],
    metadatas=[{"source": "policy.pdf", "year": 2026}, {"source": "recipes.md", "year": 2025}],
)
res = col.query(
    query_texts=["how do I get my money back?"],
    n_results=2,
    where={"year": 2026},           # metadata filtering — the DB's superpower
)
print(res["documents"])
```

---

## 6. Key Takeaways

- An **embedding** is text turned into a vector — **GPS coordinates for meaning** — where similar meanings
  sit close together. This enables **semantic search** (matching "refund" to "return policy" despite zero
  shared words), which is what makes RAG possible.
- Modern embeddings are **contextual** and cover whole sentences/documents (unlike Word2Vec's one-vector-
  per-word).
- **Use the same embedding model for indexing and querying**; changing models means re-embedding
  everything.
- **Cosine similarity** measures the **angle** between vectors (1 = same meaning, 0 = unrelated) — the
  standard for text, because direction captures topic while length doesn't.
- **Vector DBs use ANN search (usually HNSW — "highways then local streets")** to find neighbours among
  millions in milliseconds, trading a sliver of accuracy for huge speed.
- You use a vector DB (not an array) for **metadata filtering, updates, persistence, scale, and hybrid
  search.** Start with **Chroma/FAISS**; **pgvector** is the pragmatic production pick if you already have
  Postgres.
- Embeddings also power **recommendations, clustering, dedup, and classification** — not just RAG.

---

## 7. Check Your Understanding

1. Explain embeddings using the "GPS for meaning" analogy.
2. Why can semantic search match "How do I get my money back?" to a doc titled "Refund Policy" when
   keyword search can't?
3. What breaks if you index with one embedding model and query with a different one?
4. What does cosine similarity measure, and why the *angle* rather than the distance? What do 1, 0, and
   −1 mean?
5. Why don't vector DBs just compare the query against every vector? What's the trade-off they make
   instead?
6. Explain HNSW using the "highways and local streets" intuition.
7. Name three things a vector database gives you beyond raw similarity search.
8. You're prototyping a RAG app over 200 PDFs. Which vector DB, and why? What if your company already
   runs Postgres?
9. Name three uses of embeddings other than RAG.

**Try it hands-on:**
- Run the `sentence-transformers` snippet above on your own sentences. Find two sentences that mean the
  same thing but share no words, and confirm high cosine similarity. That's the "aha."
- Embed ~20 sentences across 3 topics, then cluster them with k-means (ML topic 05) and see if the
  clusters match your topics.
- Load the same data into Chroma and try a query **with** and **without** a metadata filter.

---

### What's next
→ **06 · Fine-tuning & PEFT** — when prompting and RAG aren't enough: actually changing the model's
weights, cheaply, with LoRA and QLoRA.

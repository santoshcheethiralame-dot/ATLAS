# 04 · RAG (Retrieval-Augmented Generation)

> **Read top to bottom.** This is the **most in-demand GenAI skill** — the technique behind "chat with
> your PDF," internal company assistants, and any AI that answers from *your* data. It directly attacks
> the hallucination problem from topic 02. Read **topic 05 (Embeddings & Vector DBs)** alongside this —
> they're two halves of one machine (this note explains the *why* and the *pipeline*; topic 05 explains
> the retrieval engine).

---

## 1. The problem RAG solves

An LLM has two hard limits you can't prompt your way out of:

1. **It doesn't know your private data.** It never saw your company's docs, your codebase, your PDFs.
   Ask about your internal HR policy and it will confidently invent one (topic 02: it can't *not* answer).
2. **Its knowledge is frozen and general.** It knows what was in its training data, up to some cutoff.
   It doesn't know last week's news or your product's latest specs.

**Naive fixes and why they fail:**
- *"Just fine-tune it on my docs!"* → expensive, slow, needs retraining every time a doc changes, and —
  crucially — **fine-tuning teaches *style/behaviour* far better than it teaches *facts***. It's the
  wrong tool for "know this document."
- *"Just paste everything into the prompt!"* → your data won't fit in the context window, costs a
  fortune per call, and buries the relevant bit ("lost in the middle," topic 02).

**RAG's insight:** don't teach the model your data, and don't dump it all in. **Look up only the relevant
bits at question-time and paste *those* into the prompt.**

**The analogy:** RAG turns a closed-book exam into an **open-book exam.** Instead of forcing the model to
recall (and hallucinate), you hand it the exact page it needs and say "answer from this."

---

## 2. The RAG pipeline (the whole thing)

RAG has two phases: **indexing** (done once, ahead of time) and **retrieval + generation** (per question).

```
PHASE 1 — INDEXING (offline, once)
  your documents
     → CHUNK   (split into small pieces)
     → EMBED   (turn each chunk into a vector — topic 05)
     → STORE   (put vectors in a vector database)

PHASE 2 — QUERY (every time a user asks something)
  user question
     → EMBED the question (same embedding model!)
     → SEARCH the vector DB for the most similar chunks   ← "retrieval"
     → STUFF those chunks into the prompt as context      ← "augmented"
     → LLM answers using that context                     ← "generation"
```

That's it — **R**etrieval **A**ugmented **G**eneration, literally named after its three steps. Everything
else is refinement.

### 2.1 The augmented prompt (what actually reaches the LLM)
The final prompt is just good prompt engineering (topic 03):
```
Answer the question using ONLY the context below.
If the context doesn't contain the answer, say "I don't know."
Cite which context chunk you used.

<context>
{{the top 4 retrieved chunks}}
</context>

Question: {{the user's question}}
```
Notice the **"say I don't know"** line — the "give it an out" rule from topic 03. In RAG it's essential:
without it, the model fills gaps with invention, defeating the whole point.

---

## 3. Chunking — the step that quietly decides everything

You can't embed a 300-page PDF as one vector (it would be a meaningless smear of every topic). So you
**split documents into chunks**. This unglamorous step drives RAG quality more than anything else.

**The tension:**
- **Chunks too small** → you lose context. A chunk saying "It costs ₹500" is useless — *what* costs ₹500?
- **Chunks too big** → the embedding becomes a vague average of many topics, retrieval gets imprecise,
  and you waste context window on irrelevant text.

**Strategies (roughly in order of sophistication):**
- **Fixed-size** — every N characters/tokens (e.g. 500 tokens). Simple, but blindly cuts sentences in half.
- **Fixed-size with overlap** — the standard default. Chunks share ~10–20% overlap so an idea split across
  a boundary still appears whole in one chunk.
- **Recursive character splitting** — split on paragraph breaks first, then sentences, then words —
  respecting natural structure. **The sensible default** (LangChain's `RecursiveCharacterTextSplitter`).
- **Document-structure-aware** — split on markdown headers, code functions, HTML sections. Best when your
  docs have real structure.
- **Semantic chunking** — split where the *meaning* shifts (detected via embeddings). Fancier, sometimes
  better.

**Practical starting point:** ~500–1,000 tokens per chunk with ~10–15% overlap, recursive splitting, and
**attach metadata** to every chunk (source file, page, section, date). Metadata lets you cite sources and
filter searches later — do it from day one.

---

## 4. Retrieval — getting the *right* chunks

### 4.1 The basic move: semantic (vector) search
Embed the question, find the chunks whose vectors are closest (topic 05). This finds chunks by
**meaning**, not keywords — a question about "how do I get my money back?" retrieves a chunk titled
"Refund Policy" even with no shared words. That's the superpower.

**`top_k`** = how many chunks to retrieve (typically 3–8). Too few → you miss the answer. Too many → noise
and cost.

### 4.2 Its blind spot: keywords
Pure vector search is surprisingly bad at exact terms — product codes, error numbers, rare names
("SKU-4471B", "ERR_1042"). Embeddings blur exact strings into fuzzy meaning.

### 4.3 The fix: Hybrid search (do this)
Combine **semantic search** (vectors, for meaning) with **keyword search** (BM25, for exact terms) and
merge the results. **Hybrid search is one of the highest-value upgrades in real RAG systems** — it catches
what each half misses.

### 4.4 Reranking (the second-biggest upgrade)
Fast vector search over millions of chunks is approximate — good, not precise. So:
1. **Retrieve** ~25 candidates quickly with vector/hybrid search (optimize for *recall* — don't miss it).
2. **Rerank** those 25 with a slower, smarter **cross-encoder** model that reads the question and each
   chunk *together* and scores true relevance.
3. Keep the **top 4** for the prompt.

This two-stage "cast a wide net, then judge carefully" pattern dramatically improves answer quality for
modest cost.

### 4.5 Metadata filtering
Because you stored metadata, you can constrain the search: "only 2026 docs," "only the engineering
handbook," "only this user's files." Often the difference between a toy and a real product — and
essential for permissions (never retrieve documents a user isn't allowed to see!).

---

## 5. Advanced RAG techniques (when the basics aren't enough)

- **Query rewriting** — users ask badly ("what about the second one?"). Have an LLM rewrite the question
  into a standalone, search-friendly query first. Essential for **multi-turn chat** (resolving "it"/"that
  one" against conversation history).
- **Multi-query / fan-out** — generate several paraphrases of the question, retrieve for each, and merge.
  Catches chunks a single phrasing would miss.
- **HyDE (Hypothetical Document Embeddings)** — have the LLM *imagine* an ideal answer, then search using
  *that* — because a hypothetical answer looks more like the target document than the question does.
- **Parent-document / small-to-big retrieval** — search over small precise chunks, but feed the LLM the
  *larger surrounding section*. Best of both: precise retrieval, rich context.
- **Contextual retrieval** — prepend a short LLM-generated summary of the document to each chunk before
  embedding, so isolated chunks carry their context ("It costs ₹500" → "In the Pro plan pricing section:
  It costs ₹500").
- **Agentic RAG** — let an agent (topic 07) *decide* whether to search, what to search, and whether to
  search again after seeing results. More capable, more complex, slower.

---

## 6. RAG vs Fine-tuning vs Long Context — choosing correctly

The question everyone asks. The clean rule of thumb:

| Use... | When you need... | Analogy |
|---|---|---|
| **Prompting** | to change behaviour with instructions | telling someone what to do |
| **RAG** | the model to **know facts** it wasn't trained on (your docs, fresh data) | **giving them a reference book** |
| **Fine-tuning** | to change **style, format, or behaviour** consistently | **sending them to training** |
| **Long context** | a *single* document that fits, used once | handing them one page |

- **RAG for knowledge, fine-tuning for behaviour.** Say it out loud. Most beginners get this backwards.
- **RAG's advantages:** update data instantly (just re-index — no retraining), cite sources, cheaper,
  enforce permissions, less hallucination.
- **They combine!** Fine-tune the *style*, RAG the *facts*. That's a common production setup.
- **"Won't giant context windows kill RAG?"** No — RAG is also about cost (don't pay for 500k tokens per
  question), precision ("lost in the middle"), permissions, and freshness. Even with a 1M-token window,
  you don't want your whole company in every prompt.

---

## 7. Evaluating RAG (don't skip — RAG fails silently)

RAG has **two** things that can break, and you must measure them separately:

1. **Retrieval quality** — did we fetch the right chunks? (If the answer isn't in the retrieved context,
   the LLM *cannot* answer correctly — no prompt fixes that.) Measure with **recall@k** / **hit rate**:
   how often is the correct chunk in the top-k?
2. **Generation quality** — given the right chunks, did the model answer well?
   - **Faithfulness / groundedness** — is the answer actually supported by the context, or did it drift
     into invention?
   - **Answer relevance** — did it address the question?

**Debugging rule:** when a RAG answer is wrong, **always check what was retrieved first.** ~80% of RAG
failures are retrieval failures wearing a generation costume. Tools: **RAGAs**, LangSmith. (More in topic
09.)

---

## 8. Code

```python
# Minimal but real RAG. (LangChain shown; LlamaIndex is similar.)
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings

# --- PHASE 1: INDEX (once) ---
splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=100)
chunks = splitter.split_documents(docs)          # docs carry metadata (source, page)
store = Chroma.from_documents(chunks, OpenAIEmbeddings())   # embed + store

# --- PHASE 2: QUERY (per question) ---
retriever = store.as_retriever(search_kwargs={"k": 4})
hits = retriever.invoke("What is the refund policy?")        # semantic search
context = "\n\n".join(f"[{h.metadata['source']}] {h.page_content}" for h in hits)

prompt = f"""Answer using ONLY the context. If it's not there, say "I don't know". Cite the source.

<context>
{context}
</context>

Question: What is the refund policy?"""
# → send `prompt` to your LLM (topic 02/03)

# ALWAYS inspect what was retrieved when debugging:
for h in hits:
    print(h.metadata, h.page_content[:120])
```

---

## 9. Key Takeaways

- **RAG turns a closed-book exam into an open-book exam**: retrieve the relevant chunks at question-time
  and put them in the prompt, instead of hoping the model memorized your data.
- The pipeline: **chunk → embed → store** (offline), then **embed query → search → stuff into prompt →
  generate** (per question).
- **Chunking quietly decides RAG quality.** Start with ~500–1,000 tokens, ~10–15% overlap, recursive
  splitting, and **always attach metadata** (source/page) for citations, filtering, and permissions.
- **Hybrid search** (vectors for meaning + keywords for exact terms) and **reranking** (retrieve ~25 →
  rerank → keep 4) are the two highest-value upgrades over naive RAG.
- **RAG for knowledge, fine-tuning for behaviour.** Long context doesn't kill RAG (cost, precision,
  permissions, freshness).
- **Evaluate retrieval and generation separately** — most RAG failures are retrieval failures. Always
  look at what was retrieved before blaming the prompt.
- Always include **"say 'I don't know' if the context lacks the answer."**

---

## 10. Check Your Understanding

1. Give two reasons an LLM can't answer questions about your company's internal docs.
2. Explain RAG with the open-book-exam analogy.
3. List the steps of the indexing phase and the query phase.
4. What goes wrong if chunks are too small? Too big? What's a reasonable default?
5. Why is pure vector search bad at finding "ERR_1042"? What fixes it?
6. Explain reranking — why retrieve 25 and keep 4 instead of just retrieving 4?
7. Why is metadata worth attaching to every chunk? Give three uses.
8. "I want my chatbot to know our 500 product manuals." RAG or fine-tuning? Why?
9. "I want my chatbot to always answer in our brand's cheeky tone." RAG or fine-tuning? Why?
10. A RAG answer is wrong. What's the *first* thing you check, and why?

**Try it hands-on:**
- Build the pipeline above over a few of your own PDFs and ask questions. Then **print the retrieved
  chunks** for each question — you'll immediately see that RAG lives or dies on retrieval.
- Break it on purpose: set `chunk_size=100` and watch answers get incoherent (lost context). Then set
  `chunk_size=5000` and watch retrieval get imprecise. Now you *feel* the chunking trade-off.
- Ask something your docs *don't* cover, with and without the "say I don't know" line. Watch it
  hallucinate without it.

---

### What's next
→ **05 · Vector Databases & Embeddings** — the retrieval engine under RAG's hood: what embeddings really
are, how similarity search works, and how vector DBs find neighbours among millions of vectors in
milliseconds.

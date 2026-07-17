# 08 · Natural Language Processing (NLP)

> **Read top to bottom.** NLP is how computers work with human **language** — the toolkit underneath
> chatbots, translation, search, and sentiment analysis. The central challenge: **computers only
> understand numbers, but language is words.** This note is all about bridging that gap — turning text
> into numbers a network can learn from — plus the classic text-processing pipeline. Explained plainly.
> (This underpins the RNN/Transformer topics; it's placed last, but you can read it anytime.)

---

## 1. What is NLP, and why is language hard?

**NLP (Natural Language Processing)** = getting computers to read, understand, and generate human
language. It powers spam filters, Google Translate, Siri/Alexa, autocomplete, ChatGPT, and search.

Language is genuinely hard for computers because it's full of:
- **Ambiguity** — "I saw her duck" (a bird? or ducking down?).
- **Context** — "it's cold" means different things in a fridge review vs a weather report.
- **Sarcasm, idioms, slang** — "break a leg," "that's sick!"
- **Endless variety** — infinitely many ways to say the same thing.

The very first hurdle, though, is simpler and unavoidable: **models need numbers, but text is words.**
Most of this note is about crossing that bridge.

---

## 2. Step 1 — Text Preprocessing (cleaning the text)

Before turning text into numbers, you clean and standardize it. The common steps:

- **Tokenization** — split text into pieces ("tokens"), usually words. `"I love NLP"` → `["I", "love",
  "NLP"]`. (Modern models often split into *subwords*, so "unhappiness" → "un", "happiness".)
- **Lowercasing** — "Apple" and "apple" usually should count as the same word.
- **Removing punctuation / special characters** — often stripped (though not always — emojis and "!"
  can carry sentiment).
- **Removing stopwords** — extremely common words like "the," "is," "a" that usually carry little
  meaning for tasks like topic classification. (But keep them for tasks where they matter, like
  translation.)
- **Stemming vs Lemmatization** — reducing words to a base form so "running," "runs," "ran" count
  together:
  - **Stemming** — crudely chops off endings ("running" → "run", but "studies" → "studi"). Fast, rough.
  - **Lemmatization** — uses a dictionary to find the real base word ("studies" → "study", "better" →
    "good"). Slower but correct.

The goal: reduce noise and variation so the real signal is easier to find.

---

## 3. Step 2 — Text Representation (turning words into numbers)

Now the core challenge. Here's the evolution of ideas, from crude to brilliant.

### 3.1 Bag of Words (BoW) — just count the words
The simplest approach: make a vocabulary of all words, then represent each document by **how many times
each word appears.** "The cat sat on the cat" → {the: 2, cat: 2, sat: 1, on: 1}.

- ✅ Simple, works okay for basic tasks (spam, topic classification).
- ❌ **Ignores word order** completely ("dog bites man" = "man bites dog"). ❌ Creates huge, mostly-zero
  vectors. ❌ No sense of *meaning* — "good" and "great" are treated as totally unrelated.

### 3.2 TF-IDF — count words, but weight by importance
Bag of Words treats "the" (super common) as important as "excellent" (rare and meaningful). **TF-IDF**
fixes this by weighting each word by two things:
- **Term Frequency (TF)** — how often the word appears in *this* document (common here = important here).
- **Inverse Document Frequency (IDF)** — how *rare* the word is across *all* documents (rare overall =
  more distinctive/informative).

Multiply them: a word scores high if it's frequent in this document **but** rare overall (like
"quantum" in a physics article). Common words like "the" (everywhere) get crushed to near-zero. **In
plain English: TF-IDF highlights the words that make a document distinctive.** Much better than raw
counts, still widely used.

- ❌ But it *still* ignores word order and *still* doesn't capture meaning ("good" ≠ "great" to it).

### 3.3 Word Embeddings — capturing *meaning* (the breakthrough)
Here's the beautiful idea. Instead of treating each word as an isolated symbol, represent each word as a
**dense vector** (a list of, say, 100 numbers) positioned in a "meaning space" — such that **words with
similar meanings sit close together.**

- "king" and "queen" end up near each other. "cat" and "dog" are neighbours. "cat" and "airplane" are
  far apart.
- The famous magic: the *directions* in this space are meaningful, so you can do **arithmetic with
  meaning:**
  $$\text{king} - \text{man} + \text{woman} \approx \text{queen}$$
  The model learned the concept of "royalty" and "gender" as directions in space! (Also: Paris − France
  + Italy ≈ Rome.) This blew people's minds — meaning became math.

**How are these vectors learned? Word2Vec.** The trick is a famous principle: *"a word is known by the
company it keeps"* — words appearing in similar contexts have similar meanings. Word2Vec trains a small
network on a simple prediction game over huge amounts of text, in one of two flavours:
- **CBOW (Continuous Bag of Words)** — predict a target word from its surrounding context words.
- **Skip-gram** — the reverse: predict the surrounding context words from a target word.

Either way, as a *side effect* of getting good at the prediction game, the network's internal vectors
organize themselves so that similar-meaning words cluster. Those vectors *are* the embeddings.
(**GloVe** is another popular method that achieves similar embeddings from global word co-occurrence
statistics.)

> **Why embeddings matter so much:** they give words *meaning* in a form a network can use. This is why
> the RNN/LSTM/Transformer models in this track all start with an **Embedding layer** — it converts word
> IDs into these meaningful vectors before the real work begins.

### 3.4 Contextual embeddings (the modern step)
Word2Vec gives each word *one fixed* vector — but "bank" means different things in "river bank" vs "bank
account," and one vector can't capture both. Modern Transformer models (BERT, GPT — topic 07) produce
**contextual embeddings**: the vector for "bank" *changes depending on the sentence around it.* This is
a big reason Transformers understand language so much better. (Full circle to topic 07's self-attention,
which is exactly what makes embeddings context-aware.)

---

## 4. The classic NLP pipeline (putting it together)

A traditional text-classification project flows like this:
```
raw text → preprocess (tokenize, lowercase, remove stopwords, lemmatize)
        → represent as numbers (TF-IDF, or embeddings)
        → feed to a model (classic ML like logistic regression / Naive Bayes, or a neural net)
        → prediction (spam? sentiment? topic?)
```

Other classic NLP tasks worth knowing:
- **POS tagging (Part-of-Speech)** — label each word as noun/verb/adjective/etc.
- **Named Entity Recognition (NER)** — find names of people, places, organizations, dates.
- **Sentiment analysis** — is this text positive or negative?
- **Machine translation, summarization, question answering** — the sequence-to-sequence tasks (topics
  06–07).

---

## 5. Code

```python
# Classic approach: TF-IDF + a simple classifier (great baseline, very fast)
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

clf = Pipeline([
    ('tfidf', TfidfVectorizer(stop_words='english', ngram_range=(1, 2))),  # words + word-pairs
    ('lr', LogisticRegression(max_iter=1000)),
])
clf.fit(train_texts, train_labels)
clf.predict(["this movie was absolutely wonderful"])

# Modern approach: a pretrained Transformer, a couple of lines (topic 07)
from transformers import pipeline
sentiment = pipeline('sentiment-analysis')
print(sentiment("this movie was absolutely wonderful"))
```

Rule of thumb: **TF-IDF + logistic regression is a strong, fast baseline** — always try it first.
Reach for Transformers when you need deeper language understanding.

---

## 6. Key Takeaways

- **NLP** gets computers to work with human language; the first hurdle is that **models need numbers but
  language is words.**
- **Preprocess** text first: **tokenize, lowercase, remove stopwords, stem/lemmatize** to reduce noise.
- **Turning text into numbers**, from crude to brilliant:
  - **Bag of Words** — just counts; ignores order and meaning.
  - **TF-IDF** — weights words by "frequent here but rare overall" → highlights distinctive words.
  - **Word Embeddings (Word2Vec, GloVe)** — dense vectors where **similar-meaning words are close**, and
    meaning becomes arithmetic (king − man + woman ≈ queen). This is why every sequence model starts with
    an embedding layer.
- **Contextual embeddings** (from Transformers) give a word *different* vectors in different contexts —
  a huge leap in understanding.
- A strong, fast baseline is **TF-IDF + logistic regression**; modern deep NLP uses **pretrained
  Transformers.**

---

## 7. Check Your Understanding

1. What's the fundamental problem NLP has to solve before any modeling can happen?
2. Name four text-preprocessing steps and what each does.
3. What's the difference between stemming and lemmatization?
4. How is TF-IDF better than plain Bag of Words? What does the IDF part reward?
5. What is a word embedding, and what's special about *where* words sit in the embedding space?
6. Explain the "king − man + woman ≈ queen" result — what does it show the model learned?
7. In one line, what's the core principle Word2Vec exploits to learn meaning?
8. What's the difference between a Word2Vec embedding and a contextual (BERT) embedding for the word
   "bank"?
9. Why does every RNN/Transformer model in this track begin with an embedding layer?

**Try it hands-on:**
- Build the TF-IDF + logistic regression pipeline above on a sentiment dataset (e.g. IMDB) — it's a
  strong baseline in seconds.
- Load pretrained Word2Vec or GloVe vectors and check the "king − man + woman" arithmetic yourself; find
  the nearest neighbours of a few words and see the meaning clusters.
- Compare your TF-IDF baseline against a pretrained Transformer sentiment model on the same data.

---

## 🎓 Deep Learning Track — Complete!

You've traced the full lineage of modern AI:

**what deep learning is → neural network fundamentals (ANNs) → vision (CNNs) → sequences (RNNs) →
better memory (LSTMs/GRUs) → sequence-to-sequence + attention (Encoder-Decoder) → Transformers → the
language toolkit (NLP).**

The threads that tie it all together:
1. **Automatic feature learning** — deep networks discover features themselves (edges→objects,
   characters→meaning), which is their core advantage over classical ML.
2. **The training loop is always the same** — forward pass → loss → **backpropagation** → gradient
   descent → repeat. Every architecture just changes the *shape* of the network, not how it learns.
3. **Attention was the turning point** — it fixed the memory bottleneck of RNNs and, taken to its
   extreme in Transformers, unlocked today's large language models.
4. **The modern workflow is transfer learning** — you rarely train from scratch; you fine-tune giant
   pretrained models (CNNs for vision, Transformers for language).

→ **Next track: Generative AI** — building on Transformers into LLMs, prompt engineering, RAG, fine-
tuning, and AI agents.

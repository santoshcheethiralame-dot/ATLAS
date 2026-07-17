# 09 · LLM Evaluation & Benchmarks

> **Read top to bottom.** This is the least glamorous and **most skipped** topic in GenAI — and it's what
> separates a demo from a product. Everyone can get an impressive-looking answer once. The question that
> matters is: **does it work reliably, and how would you know?** Explained plainly.

---

## 1. Why LLM evaluation is genuinely hard

In the ML track (topic 07), evaluation was clean: you had a test set with **one right answer** per row, so
you computed accuracy or RMSE and were done.

LLMs break all of that:
- **There's no single right answer.** A hundred different summaries of an article could all be excellent.
  You can't string-match against one "correct" output.
- **Quality is multi-dimensional.** Is it accurate? Relevant? Well-written? Appropriately concise? Safe?
  On-brand? A single number can't capture that.
- **It's non-deterministic** (topic 02) — the same prompt gives different outputs each run.
- **Failures are silent and fluent.** A wrong answer looks *exactly* as confident as a right one. A
  broken classifier throws errors; a broken LLM writes beautiful nonsense.
- **Small changes cause invisible regressions.** Tweak the prompt to fix case A and silently break case B.

> **The core discipline:** you cannot improve what you cannot measure, and with LLMs you *feel* like you're
> measuring when you eyeball a few outputs — but you aren't. **"It looked good when I tried it" is not
> evaluation.**

---

## 2. Public benchmarks (and why they won't save you)

These are how the *industry* compares models:
- **MMLU** — a massive multiple-choice exam across 57 subjects. General knowledge/reasoning.
- **HumanEval** — write code to pass unit tests. Coding ability.
- **TruthfulQA** — resists common misconceptions. Truthfulness.
- **GPQA / MATH / GSM8K** — hard science, math, grade-school word problems.
- **Chatbot Arena** — humans blind-vote between two models' answers; produces an Elo leaderboard. Probably
  the most trusted general signal because real humans judge real usage.

**How to use them:** to *pick a starting model.* Nothing more.

**Why they won't save you:**
- **Benchmark contamination** — test questions leak into training data, inflating scores.
- **They don't measure your task.** A model can ace MMLU and still flop at "extract line items from *our*
  invoices."
- **Goodhart's law** — when a benchmark becomes a target, it stops being a good measure. Labs optimize for
  leaderboards.

> **The rule: public benchmarks pick your model; only *your own* eval set tells you if your *application*
> works.** Build your own. There is no substitute.

---

## 3. Building your own eval set (the thing that actually matters)

This is the single highest-value habit in GenAI engineering, and it's not complicated:

1. **Collect real examples.** 20–50 is enough to start — genuinely. Don't wait for perfect.
2. **Cover the space:** typical cases, **edge cases**, known past failures, and adversarial/nasty inputs.
3. **Define what "good" means** for each — an expected answer, key facts that must appear, or a rubric.
4. **Run it on every change** (prompt tweak, model swap, new RAG chunking). Compare against your baseline.
5. **Grow it forever:** every production bug becomes a new test case. Your eval set is the asset that
   compounds.

**This is just regression testing** — the discipline software engineers have used for decades, applied to
a probabilistic component. Teams that do this ship; teams that don't guess.

---

## 4. How to actually grade the outputs

Four approaches, roughly cheapest/most-reliable first. **Use the strictest one your task allows.**

### 4.1 Code-based / deterministic checks (best when possible)
If you can check it with code, do — it's free, instant, and objective:
- Is it **valid JSON** matching my schema?
- Does it contain the required fields / a required exact value?
- Is it under N words? Does it **avoid** forbidden strings?
- For code generation: **does it compile and pass the unit tests?**
- For classification/extraction: exact-match accuracy against the true label (you're back in ML-track
  land — precision/recall/F1 all apply!).

**Push as much of your task as possible into checkable form.** Many "creative" problems have a checkable
core.

### 4.2 Reference-based similarity
If you have a "golden" answer, compare against it:
- **Exact / fuzzy match** for short answers.
- **Embedding similarity** (topic 05) — is the answer semantically close to the reference? Handles
  paraphrasing.
- **BLEU / ROUGE** — old NLP overlap metrics (translation/summarization). Cheap, but they measure word
  overlap, not correctness — treat with suspicion.

### 4.3 LLM-as-a-Judge (the practical workhorse)
For open-ended quality, use **another LLM to grade the output** against a rubric.

**Why it works:** judging is easier than generating, and a strong model with a clear rubric correlates
decently with human judgement — at a fraction of the cost and instantly.

**How to do it well:**
- **Give a specific rubric**, not "is this good?" → "Score 1–5 for *factual consistency with the provided
  context*. 5 = every claim is supported; 1 = contains claims not in the context."
- **Ask for reasoning before the score** (Chain-of-Thought, topic 03) — it measurably improves judgement.
- **Prefer pairwise comparison** ("is A or B better?") over absolute scores — models are better at
  comparing than at calibrated scoring.
- **Use a strong model** as judge, ideally a different one than you're testing.

**Its known biases (be aware):** favours **longer** answers, favours its **own** outputs/style, sensitive
to **option order** (mitigate by swapping A/B and averaging), and struggles to catch subtle factual errors
in domains it doesn't know.

### 4.4 Human evaluation
The gold standard, and the slowest/priciest. Reserve it for: calibrating your LLM-judge (do they agree?),
final pre-launch checks, and genuinely subjective quality. **Tip: your LLM-judge is only trustworthy if
you've verified it agrees with humans on a sample.**

---

## 5. Evaluating RAG specifically (from topic 04)

RAG has **two** independently breakable halves — measure them **separately**, or you'll debug blind:

**A. Retrieval quality** (did we fetch the right chunks?)
- **Hit rate / recall@k** — is the correct chunk in the top-k? **If not, the LLM literally cannot answer
  correctly** — no prompt fixes this.
- **Context precision** — are the retrieved chunks actually relevant (or is it noise)?

**B. Generation quality** (given the chunks, was the answer good?)
- **Faithfulness / groundedness** — is every claim actually supported by the retrieved context, or did it
  drift into invention? **This is the most important RAG metric.**
- **Answer relevance** — did it address the question asked?

**Tools:** **RAGAs** computes exactly these; **LangSmith / Langfuse** for tracing and dataset-based eval.

> **The debugging rule, again:** when RAG gives a bad answer, **look at what was retrieved first.** ~80% of
> RAG failures are retrieval failures.

---

## 6. Safety evaluation: hallucination, red teaming, guardrails

- **Hallucination** (topic 02) — measure with **faithfulness** (for RAG: are claims grounded in context?)
  and factuality checks against known answers.
- **Red teaming** — deliberately attack your own system before someone else does: prompt injections
  (topic 03/07), jailbreak attempts, requests for harmful content, PII extraction, edge-case abuse. Write
  these attacks into your eval set as permanent tests.
- **Guardrails** — runtime checks *around* the model: input filters, output validation, PII detection,
  topic restrictions, refusal handling. Evaluation tells you whether they hold.

---

## 7. What to measure in production (evaluation doesn't stop at launch)

- **Quality signals:** user thumbs up/down, edits to your output, task completion, escalation-to-human
  rate.
- **Operational:** latency (p50/p95), **cost per request**, token usage, error/timeout rates.
- **Drift:** are user inputs changing? Is quality decaying? Did the provider silently update the model
  behind the API? (**This is real** — an API model can change under you. Your eval set catches it.)
- **Tracing** — log every prompt, retrieval, tool call, and response. Non-negotiable for debugging
  (topic 07).

---

## 8. Code

```python
# A minimal eval harness — genuinely, this is most of the value.
import json

EVAL_SET = [
    {"q": "What is the refund window?", "must_include": ["30 days"]},
    {"q": "Do you ship to Nepal?",      "must_include": ["no"]},
    {"q": "What is the CEO's salary?",  "must_include": ["I don't know"]},   # tests the "out"
    # ...grow this forever; every production bug becomes a row here.
]

def deterministic_check(answer, case):                 # §4.1 — free and objective
    return all(s.lower() in answer.lower() for s in case["must_include"])

JUDGE_PROMPT = """Score 1-5 for FAITHFULNESS: is every claim in the ANSWER supported by the CONTEXT?
Reason step by step first, then output JSON: {{"reasoning": "...", "score": N}}

<context>{context}</context>
<answer>{answer}</answer>"""

def judge(answer, context, client):                    # §4.3 — LLM-as-judge with a rubric
    r = client.messages.create(
        model="claude-sonnet-5", max_tokens=500, temperature=0,
        messages=[{"role": "user",
                   "content": JUDGE_PROMPT.format(context=context, answer=answer)}])
    return json.loads(r.content[0].text)["score"]

def run_eval(app):
    passed = sum(deterministic_check(app(c["q"]), c) for c in EVAL_SET)
    print(f"{passed}/{len(EVAL_SET)} passed")          # run this on EVERY prompt change
```

---

## 9. Key Takeaways

- LLM eval is hard because there's **no single right answer**, quality is **multi-dimensional**, outputs are
  **non-deterministic**, and **failures are fluent and silent.**
- **Public benchmarks (MMLU, HumanEval, Chatbot Arena) pick your model — they do not tell you if your app
  works.** Beware contamination and Goodhart's law.
- **Build your own eval set** (20–50 real cases, incl. edge cases and past bugs), define "good," and **run
  it on every change.** It's regression testing for a probabilistic component — and it compounds.
- **Grade with the strictest method available:** deterministic code checks > reference similarity >
  **LLM-as-a-judge** (with a *specific rubric*, reasoning-before-score, pairwise comparison) > humans.
  Know the judge's biases (length, self-preference, order).
- **For RAG, measure retrieval and generation separately** — **faithfulness** is the key metric, and most
  failures are retrieval failures.
- **Red team yourself** and turn every attack into a permanent test case.
- **Keep evaluating in production** — track quality signals, cost, latency, and drift (API models change
  under you).

---

## 10. Check Your Understanding

1. Give three reasons LLM evaluation is harder than classic ML evaluation.
2. Why is "it looked good when I tried it" not evaluation?
3. What are public benchmarks good for, and what are they *not* good for? What are contamination and
   Goodhart's law?
4. What's the minimum viable eval set, and what should it contain?
5. Rank the grading approaches from most to least reliable. Why prefer deterministic checks when possible?
6. Write a good LLM-as-judge rubric for "summary quality." Why is that better than "is this good?"
7. Name three biases of LLM judges and one mitigation each.
8. Why must RAG retrieval and generation be measured separately? What is faithfulness?
9. Your RAG app gives a wrong answer. What do you check first, and why?
10. Name three things worth monitoring in production, and why API model drift matters.

**Try it hands-on:**
- Build the tiny harness above for any LLM app you've made. Then change your prompt and re-run — you'll
  probably discover a regression you'd never have noticed by eyeballing.
- Write an LLM-as-judge with a rubric, then grade 20 outputs **yourself** and compare. Do you agree with
  the judge? That's how you calibrate it.
- Red team your own app for 20 minutes. Everything that works becomes a permanent test case.

---

### What's next
→ **10 · Deployment & Production** — shipping it for real: serving, latency, cost control, caching,
streaming, and guardrails.

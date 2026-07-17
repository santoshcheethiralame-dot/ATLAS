# 10 · Deployment & Production

> **Read top to bottom.** A working notebook is not a product. This topic is about **shipping**: how to
> serve an LLM app reliably, keep latency tolerable, stop the bill from exploding, and not get burned.
> This is where GenAI meets real engineering (and it overlaps heavily with your **MLOps** track).

---

## 1. The first decision: API vs self-hosted

Nearly every project starts here. Be honest about the trade-off.

| | **Managed API** (OpenAI, Anthropic, Gemini) | **Self-hosted open model** (Llama, Mistral, Qwen) |
|---|---|---|
| Setup | one API call | GPUs, serving stack, ops |
| Quality | usually the frontier | very good, catching up |
| Cost | **pay per token** — scales with usage | **pay per GPU-hour** — fixed, regardless of traffic |
| Latency | network hop + their queue | you control it |
| Privacy | data leaves your infra | **data never leaves** |
| Control | model can change under you | **pinned; you decide** |
| Customization | limited fine-tuning | full fine-tuning / LoRA (topic 06) |

**Sensible default: start with an API.** Prove the product works before you buy GPUs. Most projects never
need to leave.

**Move to self-hosting when:** privacy/compliance demands it (healthcare, legal, on-prem), your volume is
high and steady enough that GPU-hours beat per-token pricing, you need a heavily fine-tuned model, or you
need guaranteed stability (no silent model updates).

> **The cost crossover is the real question.** APIs are cheap at low volume and brutal at massive scale;
> a rented GPU costs the same whether you send it 10 requests or 10 million. Do the arithmetic for *your*
> traffic before deciding — don't cargo-cult either direction.

---

## 2. Serving open models (if you self-host)

Naively looping `model.generate()` will waste most of your expensive GPU. Use a real inference server:

- **vLLM** — the standard. Its key trick is **PagedAttention**: it manages the KV cache in pages (like an
  OS manages memory), eliminating waste, plus **continuous batching** — new requests join the batch as
  soon as a slot frees, instead of waiting for the whole batch to finish. The result is *dramatically*
  higher throughput. **Start here.**
- **TGI** (Hugging Face) — similar niche, well-integrated with the HF ecosystem.
- **TensorRT-LLM** (NVIDIA) — maximum performance on NVIDIA hardware, more work to set up.
- **Ollama / LM Studio** — dead simple for **local/dev**, not for serving production traffic.
- **llama.cpp** — CPU/edge inference, quantized models on modest hardware.

**Concepts worth knowing:** the **KV cache** stores attention keys/values for tokens already generated so
you don't recompute them each step — it's what makes generation tractable, and it's the main consumer of
your GPU memory. **Batching** is how you get throughput. **Throughput vs latency** is the eternal
trade-off: bigger batches serve more users per second but make each individual user wait longer.

---

## 3. Quantization for inference (making models cheaper to run)

Same idea as in QLoRA (topic 06), used here purely to make serving cheap: **store weights with fewer
bits** (16-bit → 8-bit → 4-bit). Like re-saving a photo at lower quality — much smaller, surprisingly
close to the original.

- **Why:** a 4-bit model is ~4× smaller → fits on a cheaper GPU, loads faster, and generates faster
  (memory bandwidth is usually the bottleneck, not math).
- **Cost:** a small quality drop, usually modest down to 4-bit; below that it degrades fast.
- **Formats you'll meet:** GPTQ, AWQ, GGUF (llama.cpp), bitsandbytes.
- **Rule of thumb:** a **quantized bigger model usually beats a full-precision smaller one.** Prefer 4-bit
  13B over 16-bit 7B if they fit the same budget.

---

## 4. Latency — the UX problem

LLMs are slow by web standards. Three numbers matter:
- **TTFT (Time To First Token)** — how long until *something* appears. **This dominates perceived speed.**
- **TPOT / inter-token latency** — how fast tokens stream after that.
- **Total latency** ≈ TTFT + (tokens × per-token time). **Output length is the main driver** — generation
  is sequential (topic 02), so 500 tokens takes ~5× as long as 100.

**Techniques:**
- **Streaming** — send tokens as they're produced. It doesn't make anything faster, but it **transforms
  the perceived experience** (users see progress at ~200ms instead of staring at a spinner for 8s).
  **Do this by default in any user-facing app.**
- **Shorten outputs** — the cheapest, biggest win. "Answer in 2 sentences" cuts latency *and* cost.
- **Use a smaller/faster model** where quality allows (routing, below).
- **Parallelize** independent calls instead of chaining them.
- **Prefill vs decode** — processing your prompt (prefill) is parallel and fast; generating (decode) is
  sequential and slow. **Long prompts hurt much less than long outputs.**

---

## 5. Cost control (where projects quietly die)

You're billed per token, and **output tokens usually cost several times more than input tokens**. Levers,
roughly by impact:

1. **Prompt caching** — the biggest, easiest win for repeated context. Providers let you cache a static
   prefix (system prompt, few-shot examples, a long document) so it isn't reprocessed and re-billed each
   call. **Massive savings for RAG/chat/agents** where the same preamble repeats. Put static content
   *first* in your prompt so it's cacheable.
2. **Model routing** — don't send every request to the biggest model. Use a small/cheap model for easy
   tasks (classification, extraction, routing) and escalate only hard ones. Often cuts cost by an order of
   magnitude.
3. **Cap output length** (`max_tokens`) and ask for brevity.
4. **Semantic caching** — if a *similar* question was asked before (embedding match, topic 05), reuse the
   answer. Great for FAQ-style traffic; be careful about staleness and personalization.
5. **Trim your context** — better retrieval (top-4 not top-20, topic 04) beats stuffing.
6. **Batch** offline/async work.
7. **Set hard budgets and alerts.** An agent (topic 07) in a loop can burn shocking money overnight. Cap
   iterations, cap spend, alert on anomalies.

> **Track cost per request from day one**, not after the first scary invoice. It's a first-class metric
> alongside latency and quality.

---

## 6. Reliability engineering

LLM APIs are flaky, third-party dependencies. Treat them like it:
- **Retries with exponential backoff** — rate limits (429s) and 5xx are normal, not exceptional.
- **Timeouts** — never let a hung request hang your whole app.
- **Fallbacks** — a second provider/model when the primary fails. (Also protects against a provider
  outage taking your product down.)
- **Graceful degradation** — a cached/simpler answer beats an error page.
- **Idempotency** — especially for agents that take actions; don't double-send that email on a retry.
- **Validate outputs** — never trust the model's format blindly. Parse defensively; use structured-output
  modes; re-ask on failure.
- **Pin model versions** where possible — otherwise a silent provider update can change your app's
  behaviour overnight. (This is exactly what your eval set from topic 09 catches.)

---

## 7. Guardrails & safety in production

Your app is a public surface. Around the model, add:
- **Input guardrails** — filter prompt injections (topics 03/07), abuse, off-topic requests; strip/detect
  **PII** before it goes to a third-party API.
- **Output guardrails** — validate schema, block unsafe/leaked content, check groundedness (topic 09),
  refuse gracefully.
- **Rate limiting per user** — protects your budget and blocks abuse.
- **Least privilege for tools** (topic 07) — the lethal trifecta still applies in production, at scale.
- **Human-in-the-loop** for irreversible/high-stakes actions.
- **Log everything** for audit and incident response.

---

## 8. Observability (you cannot operate blind)

**Tracing** is mandatory for LLM apps — you need to see, for any request: the exact prompt, retrieved
chunks, tool calls, model response, tokens, cost, and latency. Without it, "the answer was bad" is
unfixable.

- **Tools:** LangSmith, Langfuse (open-source), Weights & Biases, Arize/Phoenix.
- **Track:** latency (p50/p95), cost/request, token usage, error rates, **quality signals** (thumbs
  up/down, edits, escalations), and drift (topic 09).
- **Close the loop:** production failures → new rows in your **eval set** → prevented forever. This is the
  flywheel that makes an LLM product actually improve.

---

## 9. Code

```python
# Production-shaped API call: streaming + caching + retries + budget awareness.
import anthropic
from tenacity import retry, wait_exponential, stop_after_attempt

client = anthropic.Anthropic(timeout=30.0, max_retries=0)   # we handle retries ourselves

@retry(wait=wait_exponential(min=1, max=30), stop=stop_after_attempt(4))
def ask(question: str, big_static_context: str):
    with client.messages.stream(                     # STREAM → good perceived latency
        model="claude-sonnet-5",
        max_tokens=400,                              # cap output → caps cost AND latency
        temperature=0,
        system=[{
            "type": "text",
            "text": big_static_context,
            "cache_control": {"type": "ephemeral"},  # CACHE the static prefix → big savings
        }],
        messages=[{"role": "user", "content": question}],
    ) as stream:
        for text in stream.text_stream:
            yield text                               # send tokens to the user as they arrive
        final = stream.get_final_message()
        log_metrics(final.usage)                     # tokens → cost per request. Track from day one.
```

---

## 10. Key Takeaways

- **Start with a managed API**; self-host when privacy, steady high volume, deep customization, or
  stability demands it. **Do the cost arithmetic** — per-token vs per-GPU-hour.
- If self-hosting, use a real server (**vLLM** — PagedAttention + continuous batching), and consider
  **quantization** (4-bit ≈ 4× smaller, small quality cost; a quantized bigger model usually beats a
  full-precision smaller one).
- **Latency:** **TTFT dominates perception** → **always stream**. Output length drives total time (long
  prompts hurt far less than long outputs).
- **Cost:** the big levers are **prompt caching** (static prefix first!), **model routing** (small model
  for easy tasks), capping output, semantic caching, and trimming context. **Cap agent loops and set
  budget alerts.** Track cost/request from day one.
- **Reliability:** retries with backoff, timeouts, fallbacks, idempotency, defensive output parsing, and
  **pin model versions** (they change under you).
- **Guardrails:** filter inputs (injection, PII), validate outputs, rate-limit, least-privilege tools,
  human approval for irreversible actions.
- **Observability is mandatory** — trace every prompt/retrieval/tool call, and feed production failures
  back into your eval set. That loop is the flywheel.

---

## 11. Check Your Understanding

1. Give three reasons to self-host instead of using an API — and three reasons not to.
2. Why does a rented GPU change the cost calculus versus per-token pricing?
3. What does vLLM's continuous batching do, and why does it matter?
4. What is quantization, what does it cost you, and what's the rule of thumb about model size vs
   precision?
5. What is TTFT and why does streaming improve UX without making anything faster?
6. Why does output length affect latency more than prompt length?
7. Name the two highest-impact cost levers and explain each.
8. Why should static content go at the *start* of your prompt?
9. Name four reliability practices for calling a flaky LLM API.
10. Why is tracing non-negotiable? Describe the loop between production and your eval set.

**Try it hands-on:**
- Take any LLM call you've written and add: streaming, `max_tokens`, retries with backoff, and token/cost
  logging. That's the minimum production shape.
- Measure the cost of the same task with a large vs a small model on 20 real inputs, and check whether
  quality actually differs. This is model routing, empirically.
- Add prompt caching to a RAG or chat app with a large static system prompt and compare the billed input
  tokens before/after.

---

### What's next
→ **11 · Implementation Guides** — the projects ladder: what to actually *build*, in what order, to turn
all this knowledge into skill.

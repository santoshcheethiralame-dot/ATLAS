# 06 · Fine-tuning & PEFT

> **Read top to bottom.** This is where you actually **change the model's weights** instead of just
> talking to it. It's the most technically involved topic in the track — and the one people reach for
> too early. We'll cover *when* it's the right tool, how **LoRA/QLoRA** make it affordable on a single
> GPU, and how models get aligned (RLHF/DPO). Explained plainly.

---

## 1. First: do you actually need this? (read this before anything else)

You have four ways to make an LLM do what you want, in **increasing order of cost and effort**. **Always
try them in this order:**

1. **Better prompting** (topic 03) — free, instant. Solves more than you'd think.
2. **RAG** (topic 04) — cheap, updatable. Solves all "it doesn't know my data" problems.
3. **Fine-tuning** (this topic) — costs money, time, and data. Changes *behaviour*.
4. **Training from scratch** — millions of dollars. You will (almost certainly) never do this.

> **The rule from topic 04, repeated because it's the most-violated rule in GenAI:**
> **RAG for knowledge. Fine-tuning for behaviour.**
> Fine-tuning is a *bad* way to teach facts (they get blurred into the weights, can't be updated without
> retraining, and it still hallucinates). It's a *great* way to teach style, format, and tone.

**Fine-tune when:**
- You need a **consistent style/voice/format** that prompting can't reliably hold (e.g. always output
  your exact JSON schema, always write in your brand's voice).
- You need a **specialized skill or domain jargon** (medical/legal phrasing, a niche coding style).
- You want a **smaller/cheaper model to match a bigger one** on *your one narrow task* — a fine-tuned 7B
  can beat a giant general model at a specific job, at a fraction of the cost/latency. **This is often
  the strongest business case.**
- You have **latency/cost/privacy** constraints pushing you to a small self-hosted model.

**Don't fine-tune when:** you want it to know your documents (→ **RAG**), you have <100 good examples, or
you haven't seriously tried prompting yet.

---

## 2. What fine-tuning actually is

**Pretraining** (topic 02) made a general model by predicting next tokens on the internet.
**Fine-tuning** takes that pretrained model and **continues training it** on *your* smaller, specific
dataset — nudging its weights toward your task.

**Analogy:** hiring a brilliant, well-read graduate (the pretrained model) and giving them a **one-week
onboarding** at your company (fine-tuning). You're not re-teaching them English — you're teaching them
*how things are done here.* Far cheaper than raising a person from birth (training from scratch).

The most common flavour is **Supervised Fine-Tuning (SFT)**: you provide examples of
**input → ideal output**, and the model learns to imitate them.

```jsonl
{"messages": [{"role": "user", "content": "Summarize: <text>"}, {"role": "assistant", "content": "<the ideal summary, in exactly your house style>"}]}
{"messages": [{"role": "user", "content": "Summarize: <text2>"}, {"role": "assistant", "content": "<...>"}]}
```

**Data is everything here.** 100–1,000 *high-quality, consistent* examples beat 100,000 sloppy ones. The
model will faithfully imitate your data — **including its mistakes and inconsistencies.** Most fine-tuning
failures are data-quality failures, not technique failures.

---

## 3. The problem: full fine-tuning is brutally expensive

**Full fine-tuning** updates *every* weight. For a 7-billion-parameter model that means:
- Storing the model, its gradients, and the optimizer's state → roughly **12–16× the model size in GPU
  memory**. A 7B model needs ~80GB+ of VRAM — a data-center GPU, not your laptop.
- You get a **complete copy** of the model per task. Ten tasks = ten 14GB models. Ugly to store and serve.
- Risk of **catastrophic forgetting** — aggressively retraining everything can degrade the model's
  general abilities.

This is why **PEFT** exists.

---

## 4. PEFT — Parameter-Efficient Fine-Tuning

**PEFT** = a family of methods that **freeze the original model and train only a tiny number of new
parameters.** You get ~full-fine-tuning quality for a fraction of the memory and storage.

### 4.1 LoRA (Low-Rank Adaptation) — the one to know
**LoRA is the dominant PEFT method.** The idea, in plain English:

> Don't edit the model's giant weight matrices. **Freeze them.** Instead, next to each one, add a tiny
> pair of "adapter" matrices, and train *only those*. At inference, the adapter's output is added to the
> frozen layer's output.

**Why it works:** the *change* you need to make for a specific task turns out to be "low-rank" — meaning
it can be well-approximated by a much smaller, simpler structure. Instead of learning a full 4096×4096
update (16.7M numbers), you learn two skinny matrices, 4096×**8** and **8**×4096 (~65k numbers) whose
product approximates it. That `8` is the **rank `r`** — the key knob.

**The payoff is dramatic:**
- Train **~0.1–1% of the parameters** instead of 100%.
- Memory drops enough to fine-tune a 7B model on a **single consumer GPU / free Colab**.
- The saved adapter is **a few MB**, not 14GB.
- **Swappable adapters:** keep ONE base model in memory and hot-swap tiny adapters per task/customer.
  This is a huge deal in production.
- The frozen base can't be damaged → **much less catastrophic forgetting**.

**Key hyperparameters:**
- **`r` (rank)** — capacity of the adapter. 8–16 is a common starting point; higher = more capacity, more
  memory, more overfit risk.
- **`lora_alpha`** — a scaling factor for the adapter's influence (often set to `2×r` as a rule of thumb).
- **`target_modules`** — which layers get adapters (commonly the attention projections `q_proj`,
  `v_proj`; targeting more layers = more capacity).
- **`lora_dropout`** — regularization.

### 4.2 QLoRA — LoRA on a diet
**QLoRA = Quantization + LoRA.** It shrinks the frozen base model to **4-bit precision** (instead of
16-bit) before attaching LoRA adapters.

**Quantization** means storing weights with fewer bits — like saving a photo as a lower-quality JPEG. The
model gets ~4× smaller with surprisingly little quality loss. Since the base is frozen anyway, you can
afford to compress it hard; the small LoRA adapters stay at full precision so learning stays accurate.

**The result:** you can fine-tune models that previously needed a server **on one consumer GPU**. QLoRA is
what democratized fine-tuning — it's the default starting point for most people today.

*(Related: quantization is also used purely to make inference cheaper — see topic 10.)*

---

## 5. Alignment: RLHF and DPO (how chat models are made)

Recall topic 02: after pretraining, a raw base model just autocompletes. **Instruction tuning (SFT)**
teaches it to answer. But how do you make it *good* — helpful, harmless, matching human taste? SFT can
only imitate examples; it can't learn "answer A is *better* than answer B."

### 5.1 RLHF (Reinforcement Learning from Human Feedback)
The technique behind ChatGPT's original leap. Three steps:
1. **SFT** — fine-tune on good demonstration examples.
2. **Train a reward model** — show humans pairs of responses; they pick which is better. Train a separate
   model to *predict human preference* (to score any response).
3. **Reinforcement learning** — optimize the LLM to produce responses the reward model scores highly
   (using an algorithm like PPO), while not drifting too far from the original.

**Analogy:** SFT is showing someone example essays to imitate. RLHF is a **coach who grades every attempt
and says "this one's better than that one"** — so the model learns *preferences*, not just imitation.

RLHF works but is **complex and unstable** — three models, a fiddly RL loop.

### 5.2 DPO (Direct Preference Optimization) — the simpler successor
DPO gets the same outcome **without** training a separate reward model or doing RL. The insight: you can
mathematically rearrange the objective so that the LLM can learn **directly** from preference pairs
(prompt, preferred answer, rejected answer) with a simple classification-style loss.

**Same goal, way simpler, more stable, cheaper.** This is why **DPO (and its variants) has largely
displaced RLHF** for most teams. If you're doing preference tuning today, start with DPO.

*(Related idea: **Constitutional AI** — use a set of written principles + AI feedback to reduce the
reliance on massive human labelling.)*

---

## 6. The practical workflow

1. **Prove you need it.** Try prompting; try RAG. Establish a **baseline score** on a real eval set
   (topic 09). Without a baseline you cannot tell if fine-tuning helped.
2. **Build the dataset.** This is 90% of the work. 100–1,000+ high-quality, consistent examples. Clean
   them ruthlessly. Split off a validation and test set.
3. **Pick a base model.** Start small (a 7–8B open model). Bigger isn't automatically better for a narrow
   task.
4. **Fine-tune with QLoRA/LoRA.** Start with defaults (`r=16`, small learning rate ~1e-4 to 2e-4, 1–3
   epochs). **Watch for overfitting** — with small datasets, more epochs quickly memorize.
5. **Evaluate against the baseline** on your held-out test set. Did it *actually* beat prompting? Be
   honest.
6. **Deploy** (topic 10) — serve the base + adapter.

**Common pitfalls:** too little/inconsistent data · too many epochs (memorizing) · fine-tuning to teach
*facts* (use RAG!) · no eval baseline (you can't tell if it worked) · expecting it to fix hallucinations
(it won't — it may even increase confident wrongness).

---

## 7. Code

```python
# QLoRA fine-tuning sketch — Hugging Face PEFT + TRL. Runs on a single GPU.
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from peft import LoraConfig, get_peft_model
from trl import SFTTrainer
import torch

# 1. Load the base model in 4-bit (this is the "Q" in QLoRA — fits on one GPU)
bnb = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_compute_dtype=torch.bfloat16)
model = AutoModelForCausalLM.from_pretrained("meta-llama/Llama-3.1-8B", quantization_config=bnb)
tok = AutoTokenizer.from_pretrained("meta-llama/Llama-3.1-8B")

# 2. Attach tiny trainable LoRA adapters; the 8B base stays frozen
lora = LoraConfig(
    r=16,                                  # rank: adapter capacity
    lora_alpha=32,                         # scaling (~2×r)
    target_modules=["q_proj", "v_proj"],   # which layers get adapters
    lora_dropout=0.05,
    task_type="CAUSAL_LM",
)
model = get_peft_model(model, lora)
model.print_trainable_parameters()   # → "trainable: ~0.2% of all params" — that's the magic

# 3. Train on your instruction dataset (input → ideal output pairs)
trainer = SFTTrainer(model=model, train_dataset=train_ds, tokenizer=tok)
trainer.train()
model.save_pretrained("./my-adapter")   # a few MB, not 16GB

# At inference: load the base once, then attach any adapter you like.
```

---

## 8. Key Takeaways

- **Try prompting → RAG → fine-tuning, in that order.** Fine-tuning is the expensive option people reach
  for too early.
- **RAG for knowledge, fine-tuning for behaviour** (style, format, tone, a narrow skill). Fine-tuning is a
  bad way to teach facts.
- The best business case: **a fine-tuned small model beating a huge general model on your one narrow
  task**, cheaper and faster.
- **Full fine-tuning is memory-brutal** (~12–16× model size) and produces a full model copy per task.
- **LoRA** freezes the base and trains tiny **low-rank adapters** — ~0.1–1% of parameters, a few MB per
  task, **swappable**, less catastrophic forgetting. Key knob: **rank `r`**.
- **QLoRA** = 4-bit quantized base + LoRA → fine-tune big models **on one consumer GPU**. Today's default.
- **Alignment:** **RLHF** (SFT → reward model → RL) taught models human preferences; **DPO** achieves the
  same by learning directly from preference pairs — simpler, stabler, and now the common choice.
- **Your dataset quality is the whole ballgame** (100–1,000 excellent, consistent examples), and you need
  an **eval baseline** or you can't tell if it worked.

---

## 9. Check Your Understanding

1. List the four ways to control an LLM in order of cost. Why try them in that order?
2. "I want the model to know our 1,000 internal docs." Fine-tune or RAG? Why?
3. "I want every response in our exact JSON schema and brand voice." Fine-tune or RAG? Why?
4. Explain fine-tuning with the "new graduate + onboarding" analogy.
5. Why is full fine-tuning so memory-hungry, and what practical problems does it create?
6. Explain LoRA in plain words. What does it freeze, what does it train, and why is that enough?
7. What does the rank `r` control? What's a sensible starting value?
8. What does the "Q" in QLoRA do, and why can you get away with it?
9. Why are swappable adapters a big deal in production?
10. Explain RLHF's three steps, and why DPO replaced it for most teams.
11. Name three common fine-tuning pitfalls.

**Try it hands-on:**
- QLoRA fine-tune a small open model (e.g. a 7–8B) on a tiny, consistent style dataset in Colab. Compare
  its output to the base model's — you should *see* the style shift.
- **Before** fine-tuning, spend 30 minutes trying to get the same result with a good few-shot prompt
  (topic 03). Often you'll succeed — and that's the most valuable lesson in this note.
- Fine-tune the same model with `r=4` vs `r=64` and compare quality, memory, and adapter size.

---

### What's next
→ **07 · AI Agents & Agentic Workflows** — letting the model *take actions*: use tools, call APIs, and
loop until a goal is done.

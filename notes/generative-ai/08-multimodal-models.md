# 08 · Multimodal Models

> **Read top to bottom.** Everything so far has been about **text**. This topic goes beyond it: models
> that **see** images, **hear** audio, and **generate** pictures and video. The big idea to take away is
> surprisingly elegant — *if you can turn anything into embeddings, you can connect it to a language
> model.* Explained plainly.

---

## 1. What "multimodal" means

A **modality** is a type of data: text, images, audio, video. **Multimodal models** work with **more than
one at a time.**

- **Text-only** (topics 01–07): text in → text out.
- **Multimodal**: e.g. *image + text in → text out* ("what's in this photo?"), or *text in → image out*
  ("draw a cat riding a bicycle"), or audio in → text out (transcription).

Why it matters: **the real world isn't text.** Humans see, hear, and read together. Multimodal models can
read a chart, debug a screenshot, describe a photo for a blind user, or watch a video — tasks a
text-only model simply cannot do.

---

## 2. The key insight: everything becomes vectors

Here's the elegant idea that makes all of this work. Remember **embeddings** (topic 05): text → a vector
in "meaning space."

**The trick: do the same thing for images, audio, and video — and map them into the *same* space.**

If a photo of a dog and the words "a dog" both become vectors that land **near each other**, then the
model can relate them. Text and images stop being different kinds of things and become **points in one
shared meaning space.** That's the whole foundation.

```
   "a photo of a dog"  ──embed──►  [0.2, -0.5, 0.9, ...]  ┐  close together
    🐕 (the image)     ──embed──►  [0.2, -0.4, 0.9, ...]  ┘  in the SAME space

    "a bicycle"        ──embed──►  [-0.8, 0.1, 0.3, ...]     far away
```

Once you can do that, everything else follows: search images with text, caption photos, generate images
from words, feed a picture into an LLM.

---

## 3. CLIP — the model that connected vision and language

**CLIP** (OpenAI) is the landmark that made the idea above real, and it's worth understanding because so
much builds on it.

**How it was trained (beautifully simple):** take ~400 million (image, caption) pairs scraped from the
internet. Train two encoders — one for images, one for text — with one objective:

> **Pull matching image–caption pairs together in the embedding space, and push non-matching pairs
> apart.**

This is **contrastive learning** ("contrast the right pair against the wrong ones"). No hand-labelled
categories needed — the internet's alt-text *is* the supervision. Do this at scale and you get a shared
space where images and their descriptions coincide.

**What that unlocks:**
- **Zero-shot classification** — classify an image into *any* categories you invent at runtime, with no
  training. Just embed the candidate labels as text ("a photo of a dog", "a photo of a cat") and pick
  whichever is closest to the image's embedding. This was a genuine shock: a model that classifies things
  it was never explicitly trained to classify.
- **Text→image search** — search a photo library with "sunset over mountains" and find it, with no tags.
- **The foundation for image generation** (§5) — it gives a way to score "does this image match this
  text?"

---

## 4. Vision-Language Models (giving an LLM eyes)

Modern models like GPT-4V, Claude, and Gemini accept images *and* text and reason about both. The common
recipe is refreshingly understandable:

1. **A vision encoder** (often CLIP-like) turns the image into a set of embeddings ("visual tokens").
2. **A projection layer** maps those into the same space the LLM's text tokens live in.
3. **The LLM** then just... reads them **as if they were tokens.** From its perspective, the image is
   simply part of the prompt.

**In other words: you translate pixels into the LLM's native language (tokens), and it does the rest.**
(LLaVA is a well-known open example; the "connect a vision encoder to an LLM with a small projector" idea
is the standard pattern.)

**What they're good at:** describing images, reading text in images (OCR-ish), understanding charts and
diagrams, debugging screenshots, visual Q&A, accessibility.
**What to watch out for:** they still **hallucinate** (confidently describing objects that aren't there),
struggle with precise spatial reasoning ("how many? which is left of what?"), small text, and exact
counting. Images also **cost tokens** — a high-res image can consume a lot of your context window.

---

## 5. Image Generation: Diffusion Models

Text→image (DALL·E, Stable Diffusion, Midjourney) works on a completely different principle from LLMs —
and it's genuinely clever.

### 5.1 The idea: learn to un-blur, then start from pure noise
Training has two directions:
- **Forward (the easy part):** take a real image and add a little random noise, repeatedly, until it's
  pure static. You now have millions of examples of "slightly noisier version of X."
- **Reverse (what the model learns):** given a noisy image, **predict the noise** so you can subtract it
  and get a slightly cleaner image. Repeat that many times.

**Generation:** start with **pure random noise** and run the "clean it up a bit" step 20–50 times,
**guided by your text prompt** — and an image gradually emerges from the static.

**The analogy:** a sculptor staring at a rough block of marble and repeatedly chipping away what "isn't
the statue," except the model is told *what statue to look for* by your prompt. Or: it's like the model
has learned to see shapes in TV static, and you tell it what shapes to see.

### 5.2 Details worth knowing
- **Text conditioning** — your prompt (encoded by a text encoder, CLIP-style) guides every denoising
  step, so the result matches the words.
- **Latent diffusion** — Stable Diffusion's efficiency trick: do the whole noisy process in a compressed
  *latent* space rather than on full-size pixels, then decode once at the end. Vastly cheaper — it's why
  this can run on a consumer GPU.
- **Steps** — more denoising steps = usually better quality, slower.
- **Guidance scale (CFG)** — how strictly to follow the prompt. Too low = ignores your prompt; too high =
  over-saturated, weird artifacts.
- **Negative prompts** — say what you *don't* want.
- **ControlNet / img2img / inpainting** — steer generation with a reference image, pose, or edit only part
  of an image.
- **LoRA appears here too!** (topic 06) — people fine-tune small LoRA adapters to teach a diffusion model
  a specific style or character.

---

## 6. Audio, Video, and the rest

- **Speech → text: Whisper** (OpenAI) — robust multilingual transcription. Interestingly, it's a
  **Transformer** (encoder-decoder, topic 07 of the DL track): audio in, text tokens out. Same
  architecture family, different modality — that's the pattern.
- **Text → speech (TTS)** — increasingly natural voice synthesis, including voice cloning (with obvious
  ethical concerns).
- **Text → video** (e.g. Sora) — diffusion-style ideas extended over time; the hard part is **temporal
  consistency** (the dog must stay the same dog frame to frame).
- **Text → 3D / music** — same playbook applied to other modalities.

> **The pattern to notice across all of these:** tokenize/embed the modality → use a Transformer or
> diffusion process → decode back out. The *recipe* generalizes; only the encoder/decoder changes.

---

## 7. Code

```python
# 1) Vision-language: just put an image in the prompt.
import anthropic, base64
client = anthropic.Anthropic()
img_b64 = base64.b64encode(open("chart.png", "rb").read()).decode()

resp = client.messages.create(
    model="claude-sonnet-5", max_tokens=500,
    messages=[{"role": "user", "content": [
        {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": img_b64}},
        {"type": "text", "text": "What trend does this chart show? Give me the key numbers."},
    ]}],
)
print(resp.content[0].text)

# 2) CLIP zero-shot classification — classify into labels you invent at runtime
from sentence_transformers import SentenceTransformer, util
from PIL import Image
clip = SentenceTransformer('clip-ViT-B-32')
img_vec = clip.encode(Image.open("photo.jpg"))
labels = ["a photo of a dog", "a photo of a cat", "a photo of a car"]
label_vecs = clip.encode(labels)
print(labels[int(util.cos_sim(img_vec, label_vecs).argmax())])   # nearest label wins

# 3) Speech → text with Whisper
# import whisper; print(whisper.load_model("base").transcribe("audio.mp3")["text"])
```

---

## 8. Key Takeaways

- **Multimodal = more than one data type** (text + images + audio + video). The world isn't text, so this
  unlocks reading charts, describing photos, debugging screenshots, transcribing speech.
- **The core insight: map every modality into a *shared embedding space*.** If "a dog" and 🐕 land near
  each other, text and images become comparable — everything else follows.
- **CLIP** achieved this with **contrastive learning** on 400M internet image–caption pairs (pull matching
  pairs together, push others apart), unlocking **zero-shot classification** and **text→image search**.
- **Vision-language models** work by encoding the image into "visual tokens," projecting them into the
  LLM's token space, and letting the LLM read them **as if they were text.** They still hallucinate and
  are weak at counting/spatial precision — and images cost tokens.
- **Diffusion models** generate images by **learning to remove noise**, then starting from pure static and
  denoising ~20–50 steps **guided by your prompt** (the "sculptor chipping away at marble" analogy).
  **Latent diffusion** makes it cheap enough to run locally.
- **Whisper** (speech→text) is a Transformer too — the same recipe (encode the modality → Transformer →
  decode) generalizes across audio, video, 3D, and music.

---

## 9. Check Your Understanding

1. What does "multimodal" mean, and why does it matter for real-world tasks?
2. Explain the shared-embedding-space insight. Why is it the foundation of everything here?
3. How was CLIP trained? What is contrastive learning, and where did the labels come from?
4. What is zero-shot image classification, and why was it surprising?
5. How does a vision-language model let an LLM "see"? What are the three steps?
6. Name three weaknesses of vision-language models.
7. Explain how diffusion models generate an image, using the "sculptor" or "shapes in static" analogy.
8. What does the guidance scale control? What happens if it's too high?
9. What does latent diffusion do differently, and why does that matter practically?
10. What common pattern connects Whisper, GPT-4V, and Sora?

**Try it hands-on:**
- Send a screenshot of a chart (or a handwritten note) to a vision-capable LLM and ask it to extract the
  data. Then send something ambiguous and watch it hallucinate — both lessons matter.
- Run the CLIP zero-shot snippet with your own photos and invented labels. Try labels that are close
  together ("a husky" vs "a wolf") and see where it breaks.
- Generate images with Stable Diffusion at guidance scale 1 vs 7 vs 20, and at 5 vs 50 steps. You'll
  *feel* what each knob does.

---

### What's next
→ **09 · LLM Evaluation & Benchmarks** — the least glamorous and most important topic: how do you actually
know if any of this works?

# 03 · Convolutional Neural Networks (CNNs)

> **Read top to bottom.** CNNs are the deep learning architecture built for **images** — the tech
> behind face recognition, medical imaging, and self-driving car vision. You'll understand *why*
> regular networks fail on images, what a "convolution" actually does (with pictures), and how a full
> CNN is assembled. Explained plainly.

---

## 1. Why not just use a regular ANN on images?

Let's say you want to classify a small 200×200 color photo. Could you flatten it into a list of
numbers and feed it to the ANN from topic 02? Technically yes — but it's a disaster, for two reasons:

**Problem 1: Way too many connections.** A 200×200 color image has 200 × 200 × 3 = **120,000 numbers**
(pixels × 3 color channels). If your first hidden layer has just 1,000 neurons, that's 120 million
weights in the *first layer alone.* Impossible to train, and it'll overfit instantly.

**Problem 2: It ignores spatial structure.** Flattening throws away the fact that nearby pixels are
related. A cat's ear is a *local pattern* of neighbouring pixels. An ANN treats every pixel as
independent — it doesn't understand "nearby-ness" at all. Also, if the cat moves to a different corner
of the image, the ANN sees it as a completely new pattern.

CNNs solve both problems elegantly.

---

## 2. The Convolution Operation (the core idea)

This is the heart of a CNN. Take it slowly.

### 2.1 The intuition: a sliding pattern-detector
Instead of connecting to every pixel, a CNN uses small **filters** (also called **kernels**) — think
of a filter as a tiny **magnifying glass, e.g. 3×3 pixels, that slides across the image** looking for
one specific pattern (like a vertical edge, or a patch of a certain color).

As the filter slides over each little region of the image, it checks "how much does this region match
my pattern?" and writes down a score. Slide it across the whole image, and you get a grid of scores
called a **feature map** — a map of *where* that pattern appears in the image.

### 2.2 What's actually happening (the math, gently)
At each position, the filter does an **element-wise multiply-and-sum**: multiply each filter number by
the pixel underneath it, add them all up → one number (the "match score"). That's it — it's the same
weighted-sum idea from a neuron, just applied to a little patch and slid around.

```
   Image patch        Filter (detects        Result
   (3×3)              a vertical edge)
   [1 0 0]            [1 0 -1]              multiply matching
   [1 0 0]     ⊗      [1 0 -1]      =       cells, sum them up  →  a high score
   [1 0 0]            [1 0 -1]                                     (edge found here!)
```

### 2.3 The two magic properties this gives you
- **Parameter sharing** — the *same* small filter is reused across the whole image. So instead of
  millions of weights, a filter is just 3×3 = 9 numbers. This is a massive reduction in parameters.
- **Translation invariance** — because the filter slides everywhere, it detects its pattern *wherever*
  it appears. A cat in the top-left or bottom-right is detected the same way. (This is exactly what the
  ANN couldn't do.)

A CNN uses **many filters per layer** (e.g. 32 or 64), each learning to detect a different pattern —
and crucially, **the network learns the filters itself** during training (via backprop). You don't
design them; it discovers which patterns are useful.

### 2.4 The hierarchy (why depth matters — the face example again)
Just like topic 01's face example:
- **Early conv layers** learn simple patterns: edges, colors, textures.
- **Middle layers** combine those into shapes: corners, circles, eyes.
- **Deep layers** combine those into whole objects: faces, cars, cats.

Each layer builds richer features from the simpler ones below. That's the power of a *deep* CNN.

---

## 3. Padding and Strides (two settings for the sliding)

- **Stride** — how many pixels the filter jumps each step. Stride 1 = move one pixel at a time
  (detailed, bigger output). Stride 2 = skip every other pixel (faster, smaller output).
- **Padding** — a border of zeros added around the image edge. Why? Without it, the output shrinks
  every layer, and edge pixels get scanned less often. "**Same** padding" adds a border so the output
  stays the same size as the input; "**valid** padding" means no padding (output shrinks).

---

## 4. Pooling Layers (shrinking things down)

After a convolution, a **pooling layer** downsizes the feature map to make the network faster and more
robust. The most common is **Max Pooling**: slide a small window (e.g. 2×2) and keep only the **maximum
value** in each window, throwing away the rest.

```
   Feature map          Max Pool (2×2)      Result (halved)
   [1  3 | 2  4]                            [3  4]
   [5  6 | 1  0]         keep the max   →    [8  9]
   [8  2 | 9  1]         of each 2×2
   [4  7 | 3  5]         block            (each block → its biggest value)
```

**Why pool?**
- **Shrinks the data** → fewer computations, less overfitting.
- **Adds robustness** — keeping the *strongest* signal means small shifts/distortions in the image
  don't change the result much ("if the strongest 'eye' signal is roughly here, that's enough").

---

## 5. The Full CNN Architecture

A typical CNN stacks these pieces:

```
INPUT image
   → [Convolution → ReLU → Pooling]   ← repeat this block several times
   → [Convolution → ReLU → Pooling]     (features get richer, maps get smaller)
   → Flatten                            (unroll the final maps into a list)
   → Dense (fully-connected) layers     (a regular ANN for the final decision)
   → Output (softmax for classification)
```

**In plain English:** the convolution+pooling blocks act as an **automatic feature extractor** (finding
edges → shapes → objects), and the dense layers at the end act as the **classifier** that makes the
final decision from those features. The whole thing trains end-to-end with backpropagation (yes,
backprop works through convolutions and pooling too).

**Famous architectures** (milestones you'll hear about):
- **LeNet-5** (1998) — the pioneer, for handwritten digits.
- **AlexNet** (2012) — kicked off the deep learning revolution by crushing the ImageNet contest.
- **VGG** — deeper, using only small 3×3 filters.
- **ResNet** — introduced "skip connections" that let networks go *very* deep (100+ layers) by giving
  gradients a shortcut path (fighting the vanishing gradient problem).

---

## 6. Two Techniques That Make CNNs Practical

### 6.1 Data Augmentation
Images are expensive to collect, and CNNs need lots of them. **Data augmentation** creates "new"
training images by randomly altering existing ones: flipping, rotating, zooming, shifting, changing
brightness. A flipped cat is still a cat! This cheaply multiplies your dataset and makes the model more
robust to variations — a standard trick for any image task.

### 6.2 Transfer Learning (the beginner's superpower)
Training a big CNN from scratch needs millions of images and huge compute — usually impractical.
**Transfer learning** is the shortcut: take a CNN **already trained** on a massive dataset (like
ImageNet's 14 million images) — it has already learned great general features (edges, textures,
shapes) — and **reuse it** for your problem.

Two ways:
- **Feature extraction** — freeze the pretrained layers (keep their learned features) and just train a
  new classifier on top for your specific classes.
- **Fine-tuning** — also let some of the pretrained layers adjust slightly to your data.

**Why it's magic:** you can build an excellent image classifier with only a *few hundred* images and
minutes of training, by standing on the shoulders of a model that already learned to see. This is how
most real-world image projects are done — rarely from scratch.

---

## 7. Code (Keras)

```python
from tensorflow import keras
from tensorflow.keras import layers

model = keras.Sequential([
    layers.Conv2D(32, (3, 3), activation='relu', input_shape=(128, 128, 3)),  # 32 filters
    layers.MaxPooling2D((2, 2)),                                              # shrink by half
    layers.Conv2D(64, (3, 3), activation='relu'),
    layers.MaxPooling2D((2, 2)),
    layers.Flatten(),                        # unroll maps into a vector
    layers.Dense(128, activation='relu'),    # classifier head
    layers.Dropout(0.5),
    layers.Dense(10, activation='softmax'),  # 10 classes
])
model.compile(optimizer='adam', loss='sparse_categorical_crossentropy', metrics=['accuracy'])

# Transfer learning is often better — start from a pretrained base:
# base = keras.applications.MobileNetV2(include_top=False, weights='imagenet')
# base.trainable = False    # freeze the learned features, train only a new head
```

---

## 8. Key Takeaways

- Regular ANNs fail on images: **too many weights** and they **ignore spatial structure.** CNNs fix
  both.
- The **convolution** slides small learnable **filters** across the image to build **feature maps**
  (where each pattern appears). This gives **parameter sharing** (few weights) and **translation
  invariance** (detect a pattern anywhere).
- CNNs learn a **hierarchy**: edges → shapes → parts → objects, layer by layer.
- **Pooling** (usually max pooling) shrinks feature maps for speed and robustness. **Stride** and
  **padding** control the sliding.
- A full CNN = **[Conv → ReLU → Pool] blocks (feature extractor) → Flatten → Dense layers
  (classifier).**
- **Data augmentation** (flip/rotate/zoom) cheaply grows your dataset; **transfer learning** (reuse a
  pretrained network) lets you get great results with little data — the go-to approach in practice.

---

## 9. Check Your Understanding

1. Give the two reasons a regular ANN is a bad choice for images.
2. Explain what a convolution filter does, using the "sliding magnifying glass" analogy.
3. What are "parameter sharing" and "translation invariance," and why do they matter?
4. What does a max pooling layer do, and why is it useful?
5. Sketch the overall structure of a CNN from input image to output. Which part extracts features and
   which part classifies?
6. Why does a CNN learn a hierarchy of features? What might early vs deep layers detect?
7. What is data augmentation, and why does it help?
8. Explain transfer learning in your own words. Why is it so useful when you only have a few hundred
   images?

**Try it hands-on:**
- Train a small CNN on a standard image dataset (MNIST digits or CIFAR-10) from scratch and note the
  accuracy and training time.
- Then do the **same task with transfer learning** (a frozen pretrained MobileNet/ResNet base + a new
  head) and compare — usually higher accuracy in far less time.
- Add data augmentation (random flips/rotations) and see if validation accuracy improves.

---

### What's next
→ **04 · Recurrent Neural Networks (RNNs)** — networks with **memory**, built for **sequences** like
text and time series, where order matters and past context shapes the present.

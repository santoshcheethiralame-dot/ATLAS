# 01 · Introduction to Machine Learning

> **New to all this? Start here and read top to bottom.** No prior knowledge assumed. By the
> end you'll understand what machine learning actually *is*, the different kinds of it, how a
> real project flows, and the words everyone keeps throwing around.

---

## 1. What is Machine Learning? (the one idea everything rests on)

Let's start with how software *normally* works.

**Normal programming = you write the rules.**
Say you want a program to catch spam email. Normally, *you* sit down and write rules:

> "If the email contains the word 'lottery' → mark as spam."
> "If it has more than 5 links → mark as spam."
> "If the sender isn't in the contacts → maybe spam."

You (the human) figured out the rules, and the computer just follows them. This works great
for simple problems. But now try writing rules for **"is this photo a cat?"** Go ahead — write
down the exact rules. Pointy ears? Dogs have those too. Whiskers? Hard to detect. Fur color?
Cats are every color. You'll never finish. There are too many rules, and most of them are fuzzy.

**Machine learning = the computer figures out the rules itself.**
Instead of writing rules, you show the computer **thousands of examples** with the answers
already attached:

> Here are 10,000 photos. These 5,000 are labelled "cat", these 5,000 are labelled "not cat."

The computer studies the examples and **figures out the pattern on its own** — what makes a
cat a cat. Then, when you show it a brand-new photo it's never seen, it can say "cat" or "not
cat."

That's the whole trick. Here's the difference in one picture:

```
Normal programming:   Data  +  Rules (you write)   →   Answers
Machine learning:     Data  +  Answers (examples)   →   Rules (computer learns)
```

Machine learning **flips the arrows**. Instead of you giving rules to get answers, you give
answers (examples) and the machine gives you back the rules.

### A slightly more formal definition (don't be scared)
A famous definition (Tom Mitchell, 1997) says a program "learns" if it gets **better at a task
the more experience it gets.** Plainly:

- **Task** = what you want it to do (catch spam).
- **Experience** = the examples you show it (labelled emails).
- **Performance** = how you measure success (% of spam caught correctly).

If showing it *more labelled emails* makes it *catch more spam correctly*, then it's learning.
Simple as that.

### Why use ML at all?
Use machine learning when:
- **The rules are too hard or fuzzy to write** — recognizing faces, understanding speech.
- **The rules keep changing** — spammers change tactics constantly; instead of you rewriting
  rules forever, the model just re-learns from fresh examples.
- **You need it personalized for millions of people** — Netflix can't hand-write recommendations
  for every user, so it learns each person's taste from their behaviour.

### The one big catch
ML lives or dies by its **data**. If your examples are bad, wrong, or too few, the machine
learns the wrong pattern. There's a saying you'll hear a hundred times: **"garbage in, garbage
out."** It's not a joke — bad data is the number-one reason ML projects fail.

---

## 2. AI vs ML vs DL (three words people use interchangeably — but shouldn't)

These three get mixed up constantly. The key thing: **they fit inside each other like Russian
nesting dolls.**

- **Artificial Intelligence (AI)** — the *biggest* box. Any technique that makes a machine seem
  smart. This includes machine learning, but also older stuff like a chess program that follows
  hand-written strategy rules (no "learning" at all — just clever `if/else` logic).

- **Machine Learning (ML)** — a box *inside* AI. Specifically the techniques where the machine
  **learns from data** instead of being told the rules. (This whole track is about ML.)

- **Deep Learning (DL)** — a box *inside* ML. A specific, powerful family of ML that uses
  **neural networks** (loosely inspired by the brain) with many layers. It's the go-to for
  really hard stuff like images, audio, and language — but it needs *lots* of data and computing
  power.

```
┌──────────────────────── Artificial Intelligence ────────────────────────┐
│   (anything that seems smart — including hand-coded rule systems)        │
│                                                                          │
│     ┌──────────────── Machine Learning ────────────────┐                 │
│     │   (learns patterns from data)                     │                 │
│     │                                                   │                 │
│     │       ┌────────── Deep Learning ──────────┐       │                 │
│     │       │  (neural networks, many layers)   │       │                 │
│     │       └───────────────────────────────────┘       │                 │
│     └───────────────────────────────────────────────────┘                 │
└──────────────────────────────────────────────────────────────────────────┘
```

**Quick gut check:** All deep learning is machine learning. All machine learning is AI. But not
all AI is machine learning (a rule-based chess bot is AI, not ML).

> You'll also hear **"Data Science."** That's more of a *job/field* — using data to make
> decisions. It uses ML heavily but also statistics, charts, and business knowledge. Think of it
> as overlapping with ML, not the same thing.

---

## 3. The Types of Machine Learning

Not all ML is the same. The main way we split it up is by **what kind of examples you have** —
specifically, whether your examples come with the "right answers" attached.

### 3.1 Supervised Learning — "learning with an answer key"
Your data has **labels**: every example comes with the correct answer.

Think of it like studying with **flashcards that have the answer on the back.** You see the
front (the question), guess, then flip it over to check. Over many cards, you learn.

- The input (the front of the flashcard) is called the **features**, written **X**.
- The answer (the back) is called the **target** or **label**, written **y**.
- The machine learns to go from **X → y**.

Supervised learning comes in two types, depending on what kind of answer `y` is:

- **Regression** — the answer is a **number**. "How much will this house sell for?" → ₹87 lakh.
  The answer can be any value on a number line.
- **Classification** — the answer is a **category**. "Is this email spam or not?" → spam. The
  answer is one of a fixed set of labels.

> **Easy way to tell them apart:** Are you predicting *how much / how many* (a number →
> **regression**), or *which type* (a category → **classification**)?

### 3.2 Unsupervised Learning — "finding patterns with no answer key"
Your data has **no labels** — just the inputs `X`, no answers. The machine has to find structure
**on its own**.

Analogy: you're handed a big box of mixed LEGO with no instructions, and told "sort these into
groups that go together." You'd naturally group by color or size — even though nobody told you
the "right" groups. That's unsupervised learning.

Main jobs it does:
- **Clustering** — automatically group similar things together (e.g. group customers into
  "budget shoppers", "big spenders", "occasional buyers").
- **Dimensionality reduction** — squash a huge number of features down to a few important ones,
  without losing much (more on this in topic 06).

Because there's no answer key, you can't measure "accuracy" the normal way — evaluating
unsupervised models is trickier and often needs human judgement.

### 3.3 Semi-Supervised Learning — "a few answers, mostly blanks"
A mix: a **small amount of labelled data** and a **large amount of unlabelled data.** This
happens because labelling is often expensive (imagine paying a doctor to label 100,000 X-rays).

Real example: Google Photos. You tag a couple of photos of your friend "Alex", and it uses those
few labels — plus tons of unlabelled photos — to find *all* the photos of Alex.

### 3.4 Reinforcement Learning — "learning by trial and error with rewards"
No fixed dataset at all. Instead, an **agent** (like a game-playing bot) takes **actions** in
some **environment**, and gets **rewards** (points) or **penalties** for what it does. Over time
it learns which actions lead to the most reward.

Analogy: training a dog. Good behaviour → treat. Bad behaviour → no treat. The dog learns a
strategy that maximizes treats. That's reinforcement learning. Examples: AlphaGo (the Go-playing
AI), robots learning to walk, game bots.

> **Cheat-sheet table:**
>
> | Type            | What your data looks like        | What it learns        | Everyday example    |
> |-----------------|----------------------------------|-----------------------|---------------------|
> | Supervised      | Examples *with* answers (X, y)   | Question → answer     | Spam filter         |
> | Unsupervised    | Examples *without* answers (X)   | Hidden groupings      | Customer segments   |
> | Semi-supervised | A few answers + many without     | Same, using few labels| Photo face grouping |
> | Reinforcement   | No dataset — learns by acting    | Best strategy         | Game-playing bot    |

---

## 4. Batch vs Online Learning (does the model learn all at once, or bit by bit?)

This is just about **when** the model learns.

**Batch (a.k.a. offline) learning — "study everything once, then take the exam."**
You train the model on your **whole dataset in one go**, then freeze it and use it. If you get
new data later, you don't update the old model — you **retrain a fresh one** from scratch on all
the data (old + new). Simple, stable, and it's what most projects use.

**Online (a.k.a. incremental) learning — "learn a little bit continuously."**
The model learns from **one example (or a small handful) at a time**, updating itself
continuously as new data arrives. Good for:
- **Data that streams in constantly** (stock prices, live sensor readings).
- **Datasets too big to fit in your computer's memory** (you feed it in chunks).
- **Situations that must adapt fast** to changes.

There's a setting called the **learning rate** that controls how fast it adapts. Too fast and it
overreacts to every new blip (and forgets what it knew). Too slow and it barely changes.

> **Common confusion cleared up:** "online learning" is about *how the model trains* (bit by
> bit), NOT about the model running "online" on a website. A model trained all-at-once (batch)
> can still make live predictions on a website. These are two different things people mix up.

---

## 5. Instance-Based vs Model-Based Learning (how does it handle a new example?)

Two philosophies for making predictions.

**Instance-based — "memorize, then compare." (a.k.a. lazy learning)**
The model just **memorizes all the training examples.** When a new example comes in, it finds
the **most similar memorized examples** and copies their answer.

Analogy: identifying a plant by flipping through a photo album of plants you've seen and finding
the closest match. You didn't learn a general theory of plants — you just compare to what you
remember. The classic example is **k-Nearest Neighbours** (topic 05). It's called "lazy" because
it does no real work until you ask it a question.

**Model-based — "learn a general rule, then throw away the examples." (a.k.a. eager learning)**
The model studies the examples and **builds a general formula/rule** (a "model") that captures
the pattern. Once it has the rule, it doesn't need the original examples anymore.

Analogy: instead of memorizing every plant photo, you learn the *rule* "plants with heart-shaped
leaves and purple flowers are violets." Now you can identify a violet you've never seen, using
just the rule. The classic example is **linear regression** (topic 03).

---

## 6. Challenges in Machine Learning (what actually goes wrong)

These are the things that sink real projects. Know them early.

1. **Not enough data.** ML is hungry. Complex problems need *lots* of examples. Too few → the
   model can't find the real pattern.

2. **Data that doesn't represent reality (sampling bias).** If you train a model on data that
   doesn't match what it'll see in the real world, it'll be confidently wrong. (Classic blunder:
   a 1936 US election poll that only called people with telephones — back when only wealthier
   people had phones — and predicted the wrong winner.)

3. **Messy, low-quality data.** Missing values, typos, errors, duplicates. Cleaning this up is
   the biggest time-sink in any project (that's the entire next topic).

4. **Useless features.** If the information you feed the model is irrelevant, no algorithm can
   save you. (Again: garbage in, garbage out.)

5. **Overfitting — "memorizing instead of understanding."** This is the big one.
   Imagine a student who memorizes the exact answers to practice questions but doesn't understand
   the concepts. They ace the practice test and *fail* the real exam, because the real questions
   are slightly different. An overfit model does exactly this: it "memorizes" the training data
   (including its random noise) and then flops on new data. Sign: great on training data, bad on
   new data.

6. **Underfitting — "too simple to get it."** The opposite problem: the model is too simplistic
   to capture the pattern at all. Like trying to summarize a whole novel in one sentence. Sign:
   bad on *both* training and new data.

> **Overfitting vs underfitting is THE central tension of all machine learning.** Almost every
> technique you'll learn later is, in some way, about balancing these two. It has a fancy name —
> the **bias–variance trade-off** — which we'll unpack properly in the Regression topic. For now
> just hold the mental image: memorizing (overfit) vs oversimplifying (underfit), and you want
> the sweet spot in between.

---

## 7. Where ML is Actually Used (so it feels real)

- **Photos & video:** face unlock, medical scans, self-driving cars "seeing" the road.
- **Language:** Google Translate, spam filters, chatbots, autocomplete.
- **Recommendations:** Netflix ("because you watched..."), YouTube, Amazon, Spotify.
- **Money:** detecting fraudulent transactions, deciding loan approvals.
- **Health:** predicting disease risk, helping discover new drugs.

The common thread: problems that are **full of patterns but hard to write rules for.** When you
see a problem shaped like that, ML is the tool.

---

## 8. How a Real ML Project Flows (the Life Cycle)

People imagine ML is all about the fancy algorithm. It's mostly not. Here's the real process
(called the **ML Development Life Cycle**), start to finish. Note: it's a **loop** — you circle
back constantly, not a straight line.

1. **Frame the problem.** Figure out *exactly* what you're predicting, whether it's
   supervised/unsupervised, regression/classification, and what "success" means for the business
   (money? safety?). Get this wrong and everything after is wasted. (More in §10.)

2. **Gather the data.** Pull it from databases, files, websites, APIs, sensors. Assemble a
   dataset that actually reflects the real world.

3. **Clean the data (preprocessing).** Fix missing values, remove errors and duplicates, get
   everything into a usable form. (This is the whole next topic — and it's huge.)

4. **Explore the data (EDA).** Make charts, look at distributions, spot relationships and
   problems. This is where you *build intuition* about your data.

5. **Engineer features.** Create and pick the most useful input variables. Often the
   highest-impact step.

6. **Train and evaluate models.** Try different algorithms, tune their settings, and measure how
   well they do on data they *haven't* seen.

7. **Deploy the model.** Put it into a real app or system so it actually makes predictions for
   users. (This is your whole MLOps track in the ATLAS app.)

8. **Monitor and improve.** Watch it in the real world, catch it when it starts to slip (the
   world changes!), and retrain. The loop never really ends.

> **The reality check everyone learns the hard way:** roughly **70–80% of the work is steps 2–5**
> — getting, cleaning, exploring, and preparing the data. The glamorous "train a model" part is a
> small slice. If that surprises you, good — now you're prepared.

---

## 9. Who Does What (Data Job Roles)

You'll hear these titles a lot. Here's the plain-English version:

- **Data Analyst** — explains **what happened.** Makes reports and dashboards, answers questions
  like "how were sales last quarter?" Mostly spreadsheets, SQL, and charts.
- **Data Engineer** — builds the **plumbing.** Sets up the systems that collect, store, and move
  data around reliably so everyone else has clean data to work with. Heavy on software
  engineering.
- **Data Scientist** — figures out **why things happen and what will happen next.** Uses
  statistics and ML to find insights and make predictions, then explains them to the business.
- **ML Engineer** — takes models and makes them **run reliably in production** at scale (overlaps
  heavily with MLOps). The most software-engineering-heavy of the four.

> In a small startup, one person does all four. At a big company, they're separate teams. Titles
> also blur a lot between companies — don't overthink them.

---

## 10. Framing the Problem (the step beginners skip — don't)

Before touching any data or code, sit and answer these. It saves you from building the wrong
thing perfectly.

- **Do I even need ML?** If a few simple rules would work, just use rules. ML is for when rules
  fail.
- **Do I have answers (labels) or not?** → decides supervised vs unsupervised.
- **Am I predicting a number or a category?** → decides regression vs classification.
- **What does "success" really mean?** The business might care about "catching fraud", but you
  might accidentally optimize for "overall accuracy" — and those can be very different goals.
- **What's my dumb baseline?** Before any fancy model, ask: how well does a *stupid* guess do?
  (Always predict the average price. Always guess "not spam.") If your fancy model can't beat the
  dumb baseline, something's wrong — and now you know.
- **Which mistake is worse?** Missing a real cancer (bad!) vs a false alarm (annoying but okay)
  are very different. This shapes everything downstream.

> **A well-framed problem is half-solved. A badly-framed one gives you a technically-perfect model
> that's useless.**

---

## 11. The Vocabulary (learn these words — the rest of the track assumes them)

These come up constantly. Keep this list handy.

- **Feature (X):** an input — one column of your data. (Also called: predictor, input variable,
  attribute.) Example: a house's size, number of bedrooms.
- **Target / Label (y):** the thing you're trying to predict. (Also called: output, dependent
  variable.) Example: the house's price.
- **Instance / Sample / Row:** one single example (one house, with its features and its price).
- **Model:** the "brain" that's learned the pattern — it takes features in and predicts the target.
- **Training:** the process of the model learning from the examples.
- **Prediction / Inference:** using the trained model on a new example to get an answer.
- **Parameters:** the values the model **learns by itself** during training (like the exact
  numbers in its internal formula).
- **Hyperparameters:** the settings **you choose before training** (like knobs you turn). The
  model does *not* learn these — you tune them. Example: how many neighbours to check in k-NN.
- **Training / Validation / Test sets:** you split your data into three piles — one to *learn*
  from (training), one to *tune* your settings on (validation), and one *locked-away* pile you
  only check at the very end to see how well it really works (test).
- **Generalization:** how well the model does on **new, unseen data.** This is the *only* thing
  that actually matters. Doing well on data it already saw is easy and meaningless.
- **Cost / Loss function:** a number that measures how *wrong* the model is. Training is basically
  the process of making this number as small as possible.

### What's a "tensor"? (you'll hear this word endlessly in deep learning)
A **tensor** is just a fancy word for **an array of numbers** — a container. That's it. The name
only tells you how many dimensions the container has:

- A single number, like `5` → **0-D** (a "scalar").
- A list of numbers, like `[1, 2, 3]` → **1-D** (a "vector") — e.g. one house's features.
- A grid/table of numbers (rows and columns) → **2-D** (a "matrix") — e.g. your whole dataset.
- A stack of grids → **3-D** — e.g. a color image (height × width × 3 color channels).
- A stack of those → **4-D** — e.g. a batch of many images at once.

Don't let the word intimidate you. "Tensor" = "box of numbers, with some number of dimensions."

---

## 12. Your Tools (so you can actually run stuff)

- **Python** — the programming language nearly all ML uses. Beginner-friendly, huge community.
- **Anaconda** — a free bundle that installs Python plus all the common ML tools at once. Easiest
  way to set up on your own computer.
- **Jupyter Notebook** — a document where you write code in little chunks and see the results
  (numbers, charts) right below each chunk. Perfect for learning and experimenting because you
  run things piece by piece.
- **Google Colab** — Jupyter, but running **free in your web browser** on Google's computers —
  including **free GPUs** (powerful chips for deep learning). Nothing to install. Great if your
  laptop is weak. Just need a browser and a Google account.

The core toolbox (libraries) you'll use over and over:
- **NumPy** — fast math on arrays of numbers.
- **pandas** — working with tables of data (loading, cleaning, transforming).
- **Matplotlib / Seaborn** — making charts.
- **scikit-learn** — the main library for classic ML. Almost every model works the same simple
  way:

```python
# The pattern you'll repeat for the rest of your ML life:
from sklearn.linear_model import LinearRegression

model = LinearRegression()      # 1. pick a model
model.fit(X_train, y_train)     # 2. train it on your examples
predictions = model.predict(X_test)   # 3. use it to predict on new data
# 4. then measure how good the predictions are
```

Learn that four-step pattern — `pick → fit → predict → measure` — and you can run almost any
model in scikit-learn.

---

## 13. A Tiny End-to-End Example (seeing all the pieces connect)

Let's predict a house's price from its size — the simplest possible project.

1. **Frame it:** predict price (a number) from size → this is *regression* (supervised).
2. **Get data:** load a spreadsheet of houses (size + price) into pandas.
3. **Clean it:** fill in any missing sizes, remove obvious errors.
4. **Explore it:** plot size vs price on a scatter chart — do bigger houses cost more? (Probably.)
5. **Split it:** set aside some houses as a "test" pile the model won't see during training.
6. **Train it:** `LinearRegression().fit(size, price)` — it learns the best line through the dots.
7. **Check it:** predict prices for the test houses, compare to their real prices, and make sure
   you beat the dumb baseline (just guessing the average price).
8. **Improve it:** add more features (bedrooms, location), try a better model, repeat.

That skeleton — **frame → get data → clean → explore → split → train → check → improve** — is
basically *every* project in this track. Everything you learn from here is just **better tools for
each of those boxes.**

---

## 14. The Key Takeaways (if you remember only this)

- **Machine learning = the computer learns the rules from examples**, instead of you writing the
  rules. Use it for pattern-heavy problems that are too hard to write rules for.
- **AI contains ML contains Deep Learning** (nesting dolls). Know which one you're talking about.
- Any ML problem can be labelled: **supervised or unsupervised**, **regression or
  classification**, **batch or online**, **instance- or model-based.**
- The eternal enemy is **overfitting (memorizing) vs underfitting (oversimplifying)** — you want
  the balance in between. (You'll meet this again and again.)
- Real projects are **mostly data work**, and **framing the problem right** is the most important
  step of all.
- Get comfy with **Python + Colab/Jupyter + pandas + scikit-learn** — that's your workshop for the
  rest of this track.

---

## 15. Check Your Understanding (quiz yourself)

Try answering these in your own words — if you can, you've got it.

1. In one sentence, how is machine learning different from normal programming?
2. A friend says "deep learning and AI are the same thing." Gently correct them.
3. You want to group your Instagram followers into "types" but you have no labels for the groups.
   Supervised or unsupervised? What's this task called?
4. You're predicting tomorrow's temperature. Regression or classification? What about predicting
   whether it'll rain (yes/no)?
5. Explain overfitting to a friend using the "student who memorized" analogy.
6. What's the difference between a *parameter* and a *hyperparameter*? Give an everyday-style
   example of each.
7. Why do we lock away a "test set" and only look at it at the very end?
8. A model gets 99% accuracy at detecting a rare disease that only 1% of people have. Why might
   this "99%" be totally meaningless? (Hint: what happens if it just always guesses "healthy"?)

**Try it hands-on:**
- Open Google Colab, load any beginner dataset, and just run the `pick → fit → predict` pattern
  above once. Don't worry about the result — the goal is to feel the workflow.

---

### What's next
→ **02 · Data Preprocessing** — the unglamorous but absolutely critical work of turning messy,
real-world data into something a model can actually learn from. Remember: 70–80% of the job.

# 10 · Debugging & Observability

> **The finale — and the most transferable note in the track.** Every other topic taught you a tool. This
> one is about the **method**, which outlives every tool in this repo.
>
> ⭐ **The thesis: debugging is science, not guessing.** Hypothesis → experiment → narrow. Most people
> "debug" by changing things semi-randomly and hoping. That's not a technique — it's a coping strategy, and
> it fails exactly when the bug is hard.

---

## 1. The method

**The scientific method, applied:**
1. **Observe** — what *precisely* happens? Not "it's broken." *"POST /checkout returns 500 for users with
   >50 cart items, ~30% of the time, since Tuesday."*
2. **Hypothesise** — a **falsifiable** guess. *"The serialiser overflows a buffer past 50 items."*
3. **Predict** — *"if true, 51 items always fails and 49 never does."*
4. **Experiment** — the cheapest test that could **disprove** it.
5. **Narrow** — halve the search space and repeat.

⭐ **The discipline: try to disprove your hypothesis, not confirm it.** Confirmation bias is the reason
people stare at the wrong file for three hours. If you can't state what would prove you *wrong*, you don't
have a hypothesis — you have a hunch.

⭐ **And the meta-rule: change ONE thing at a time.** Change three and something works, you've learned
nothing — you now have a working system and no understanding, which is a bug that will return.

---

## 2. Bisection — the universal technique

⭐ **The single most valuable debugging idea, and it's everywhere:**

> **Find a point where it works and a point where it fails, then repeatedly halve the space between them.**

`log₂(n)` steps. A thousand candidates → ten tests.

**The same idea, five places you've now met it:**
- ⭐ **`git bisect`** (topic 05) — over *history*: which commit broke it?
- ⭐ **The network stack** (topic 06) — over *layers*: DNS? TCP? TLS? HTTP? (`curl -v` bisects for you.)
- **The input** — delete half the data. Still broken? The bug's in the other half.
- **The code** — comment out half. Binary search a 2,000-line function.
- **The stack** — is it your code, the library, the OS, or the network?

⭐ **When stuck, the question is always: "what's my known-good, what's my known-bad, and what's the midpoint?"**
If you can't answer that, get a reproduction first (§3) — because bisection needs a reliable test.

---

## 3. Get a reproduction

⭐ **A reliable reproduction is 80% of the fix.** Once you can trigger it on demand, it's mechanical. Until
then, you're guessing.

**Work toward: smaller, faster, deterministic.**
- **Minimise** — strip everything until removing one more thing makes it work. That thing is your bug. *(The
  act of minimising usually reveals the answer before you finish.)*
- **Make it fast** — a 5-second repro lets you test 100 hypotheses. A 20-minute one lets you test 3, badly.
- ⭐ **Make it deterministic** — this is the hard one, and it's the whole reason you built tessera's
  simulator. **Chaos engineering finds a bug you can't reproduce; deterministic simulation hands you the
  seed.** *(You already knew this note's most advanced lesson before reading it.)*

**When it won't reproduce:**
- **Heisenbugs** — timing/concurrency. Adding a log changes the timing and it vanishes. → stress it, add
  delays, use a race detector, or **make the scheduler deterministic** (your approach).
- **"Only in prod"** — the difference *is* the bug. Data volume? Real concurrency? Config? Different
  kernel? **Enumerate the differences; one of them is the answer.**
- **Rare** — improve observability and wait. Log enough that the *next* occurrence is diagnosable.

---

## 4. The toolkit

**Read the error.** ⭐ Genuinely: read it. All of it. The stack trace names the file and line. An enormous
share of "I'm stuck" is not having read the message properly, and it's the cheapest possible win.

**`print` debugging** — ⭐ **unfashionable and correct.** It's the fastest tool for most bugs. Nobody serious
is embarrassed by it. (Log *values and state*, not `"here1"`, `"here2"`.)

**A real debugger** (`pdb`, `gdb`, your IDE's) — earns its place for: inspecting deep state, conditional
breakpoints (`break if user_id == 42`), and **post-mortem** (`pdb.pm()` drops you into the frame where it
died, with everything still alive). ⭐ **Learn `breakpoint()` in Python — it's built in and most people don't
know it.**

**The Linux tools** (topic 03, applied):
```bash
strace -p 1234                 # ⭐ every syscall. "It's doing nothing" → strace says what it's WAITING on
strace -f -e trace=openat cmd  # which files does it try to open? (config not found, mystery solved)
lsof -p 1234                   # what's it got open?
tcpdump -i any port 5432 -nn   # ⭐ "it's a network problem" → look at the actual packets
dmesg | grep -i oom            # ⭐ did the kernel kill it? (topic 03)
```
⭐ **`strace` is the "what is this process actually doing?" tool** and it feels like a superpower the first
time a hung process turns out to be blocked on a socket read to a dead host.

**Profiling — measure, never guess:**
- ⚠️ ⭐ **Your intuition about where time goes is wrong.** Reliably, embarrassingly wrong. **Measure.**
- **`perf top`**, `py-spy` (⭐ profiles a *running* Python process without restarting it — brilliant for
  prod), flame graphs (Brendan Gregg's — the wide bars are your problem).
- **The USE method** for "the box is slow": **U**tilization, **S**aturation, **E**rrors — check each
  resource in turn. A checklist beats intuition.

---

## 5. The bug taxonomy

- **Off-by-one / boundary** — 0 items, 1 item, exactly-N items, empty string. ⭐ **Test the boundaries; the
  middle is rarely where bugs live.**
- **Null/undefined** — the billion-dollar mistake (and topic 08's SQL NULL is its own species).
- **Race conditions** — two things touching one thing. ⚠️ Non-deterministic, vanish under logging, and are
  the reason deterministic simulation exists.
- **Resource leaks** — fds (topic 03's `ulimit`), connections, memory. **Symptom: it works for an hour, then
  dies.** ⭐ **"Fine at first, degrades over time" ⇒ leak.** That inference alone saves hours.
- **Config/environment** — works locally, fails in prod. `$PATH` (topic 01), cron's environment (topic 03),
  a missing env var.
- **Cache staleness** — ⭐ "I fixed it but nothing changed" ⇒ **something is cached** (browser, CDN, Redis,
  build artefact, `__pycache__`). **Check this before you go mad.**
- **The bug isn't where you're looking** — ⭐ if 30 minutes of staring hasn't moved it, **question an
  assumption you haven't tested.** *"Am I even running the code I think I'm running?"* has rescued more
  engineers than any tool. **Add a print at the top of the function. Confirm it fires.** Sometimes it
  doesn't, and that's the bug.

---

## 6. Habits

- ⭐ **Rubber ducking works** — explaining it out loud forces you to make your assumptions explicit, and you
  find the flaw mid-sentence. It's not a joke; it's assumption-auditing.
- ⭐ **Take a break.** The bug you can't find at 11pm takes six minutes at 9am. This is real, it's
  well-documented, and grinding is worse than useless.
- ⭐ **Write down what you've ruled out.** Hard bugs outlast your working memory; without notes you'll re-test
  the same hypothesis three times. A scratch file is enough.
- **Timebox** — after N minutes, escalate or change approach. Ego is not a debugging strategy.
- ⭐ **Once fixed: write the regression test.** A bug that can recur silently *will*. The test is the fix; the
  code change is just how you pass it.
- **Then ask *why* it happened** — the blameless postmortem question (System Design topic 09): *what about
  the system let a competent person make this mistake?* Fix that, and you fix a class of bugs, not one.

---

## 7. Code

```python
# The tools most people don't use and should.

breakpoint()                    # ⭐ built in since 3.7. Drops you into pdb. That's it.

import pdb
try:
    risky()
except Exception:
    pdb.post_mortem()           # ⭐ inspect the frame where it ACTUALLY died, state intact

# Log values and state, not "here1"
log.info("checkout", user_id=uid, items=len(cart), total=total)   # queryable (topic 09 of sysdesign)

# ⭐ Am I even running the code I think I am? Confirm before theorising.
print(f"RUNNING {__file__} @ {os.path.getmtime(__file__)}")
```

```bash
# ⭐ "The process is hung and doing nothing"
strace -p $(pgrep -f myapp)     # → "recvfrom(7, ..." = blocked on a socket. Now you know.

# ⭐ "It's slow" — profile a LIVE python process, no restart
py-spy top --pid 1234
py-spy dump --pid 1234          # what's every thread doing right now?

# ⭐ "It vanished with no logs"
dmesg | grep -i -E "oom|killed process"

# Bisect history (topic 05) — the automated version
git bisect start HEAD v1.2.0
git bisect run ./test.sh        # finds the exact commit on its own
```

---

## 8. Key Takeaways

- ⭐ **Debugging is science: hypothesise → predict → experiment → narrow.** Try to **disprove**, not confirm —
  and if you can't say what would prove you wrong, it's a hunch, not a hypothesis. ⭐ **Change one thing at a
  time**, or you'll fix it and learn nothing.
- ⭐ **Bisection is the universal technique** — over history (`git bisect`), layers (`curl -v`), input, code,
  and the stack. Always ask: **known-good, known-bad, midpoint?**
- ⭐ **A reliable reproduction is 80% of the fix.** Make it **smaller, faster, deterministic** — and note that
  **deterministic simulation** (tessera) is the industrial-strength version of this note's hardest lesson.
- **Toolkit:** ⭐ **read the actual error** (the cheapest win) · **print debugging is correct and
  unfashionable** · `breakpoint()` and **`pdb.post_mortem()`** · ⭐ **`strace`** ("what is it *actually*
  doing?") · `tcpdump` · **`dmesg` for OOM** · ⭐ **profile, because your intuition about performance is
  reliably wrong** (`py-spy` works on live processes).
- **Taxonomy shortcuts:** ⭐ **"degrades over time" ⇒ a leak** · ⭐ **"I fixed it and nothing changed" ⇒
  something's cached** · **"works locally, not in prod" ⇒ enumerate the differences; one of them is the bug**
  · ⭐ **stuck 30 minutes ⇒ test an assumption — starting with "am I running this code at all?"**
- **Habits:** ⭐ rubber duck (assumption auditing) · ⭐ **take a break — grinding is worse than useless** ·
  write down what you've ruled out · timebox · ⭐ **always write the regression test** · then ask what let the
  bug happen.

---

## 9. Check Your Understanding

1. State the debugging method as five steps. ⭐ **Why aim to disprove rather than confirm?**
2. Why change only one thing at a time?
3. ⭐ **Explain bisection.** Name four different spaces you can bisect, and the tool for each.
4. What three properties make a reproduction good? Which is hardest, and what have you already built to get
   it?
5. What's a Heisenbug, and why does adding a log make it vanish?
6. "It only breaks in prod." What's the actual technique?
7. When is `strace` the right tool? What question does it answer?
8. ⭐ Why must you profile instead of reasoning about performance?
9. **"It works for an hour then dies."** What's your first hypothesis?
10. **"I fixed it but nothing changed."** What do you check first?
11. You've stared at it for 30 minutes. What's the move, and what's the first assumption to test?
12. Why is the regression test the real fix?

**Do this now:**
- ⭐ **Next bug you hit, write the hypothesis down before you touch anything.** Then write what would disprove
  it. **This one habit is the whole note**, and it feels absurd until it saves you an afternoon.
- Try `strace` on any running process. Watch the syscalls. **The machine stops being opaque.**
- `py-spy top --pid <your dev server>` and find out where the time *actually* goes. It won't be where you
  think.

---

## 🎓 Engineering Foundations — Complete!

**Linux → the shell → processes & signals → Git → Git internals → networking → HTTP/DNS/TLS → SQL → SQL
performance → debugging.**

The threads:
1. ⭐ **Everything is a file** (Linux) — which is why a handful of small tools compose into anything.
2. ⭐ **Understand the model, not the commands.** Git's DAG, the network's layers, SQL's declarative planner.
   **Memorised incantations fail the moment you're off the happy path; a model doesn't.**
3. ⭐ **Layers give you bisection.** Network layers, the stack, git history, the input. **"Which half?" is the
   most powerful question in engineering.**
4. ⭐ **Measure, don't guess.** `EXPLAIN ANALYZE` over intuition, profilers over hunches, `strace` over
   theories, `curl -w` over "the network's slow."
5. ⭐ **Reading beats knowing.** `man`, `--help`, `explainshell`, the error message, the plan. **The answer is
   usually already on the machine.**
6. ⭐ **And the honest one: none of this sticks from reading.** Install WSL. Do SQLBolt. Break a repo and
   recover it. **These notes are a map — the territory is a terminal.**

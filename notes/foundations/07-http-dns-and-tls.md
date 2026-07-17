# 07 · HTTP, DNS & TLS

> **Read as reference.** The application layer you touch every single day and probably half-understand. This
> note is organised around the best systems question ever asked — **"what happens when you type google.com
> and press enter?"** — because answering it properly requires everything here.
>
> Topic 06 gave you the layers; this is the top one, in detail.

---

## 1. The whole journey (the question, answered)

```
   1. DNS        google.com → 142.250.196.14       (§2)
   2. TCP        three-way handshake to :443       (topic 06 — one round-trip)
   3. TLS        handshake, verify cert, agree keys (§4 — 1-2 more round-trips)
   4. HTTP       GET / → 200 OK + HTML             (§3)
   5. Render     parse → more requests → paint
```
⭐ **Notice: you've spent 2–3 round-trips before a single byte of HTML moves.** On a 150ms link that's ~450ms
of pure protocol. **This is why latency dominates web performance, and why HTTP/3 and TLS 1.3 exist** — every
optimisation below is an attempt to delete a round-trip.

---

## 2. DNS — the phone book

**The hierarchy**, resolved right-to-left (`www.google.com.` — note the invisible trailing dot, the root):
```
   .                 root servers        "ask the .com servers"
   .com              TLD servers         "ask google's servers"
   google.com        authoritative       "142.250.196.14"  ← the actual answer
```
**Your resolver** (usually your ISP's or 8.8.8.8) walks that chain **recursively** and caches the result.

**Record types worth knowing:**
- **A** → IPv4. **AAAA** → IPv6.
- **CNAME** → an alias ("this name is really that name"). ⚠️ **Can't exist at the apex** (`example.com`
  itself) — hence provider-specific hacks like ALIAS/ANAME records.
- **MX** → mail. **TXT** → arbitrary text (SPF, domain verification). **NS** → who's authoritative.

⭐ **TTL is the one that bites.** Each record has a TTL and **everyone caches it**. Change a record with a
24-hour TTL and some users hit the old IP for a day. **The fix is planning: lower the TTL to 60s a day
*before* you migrate, cut over, then raise it again.** ⚠️ **Forgetting this is a classic migration outage** —
and once it's cached, you cannot un-cache it. You just wait.

**Why DNS matters beyond name→IP:** it's the internet's **indirection layer** — load balancing (return
different IPs), failover (repoint on outage), geo-routing (nearest datacenter), blue-green cutovers. And
⭐ **"it's always DNS"** is a sysadmin joke because it's true often enough: TTL surprises, stale caches,
resolver misconfiguration, and the fact that DNS failure looks like *everything* being broken.

---

## 3. HTTP

**A request is text.** That's genuinely all it is:
```
   GET /index.html HTTP/1.1
   Host: example.com
   Accept: text/html

   (blank line, then optional body)
```

**Methods and the two properties that matter:**

| Method | Safe? | ⭐ Idempotent? |
|---|---|---|
| GET | ✅ (no side effects) | ✅ |
| PUT | ❌ | ✅ (same result if repeated) |
| DELETE | ❌ | ✅ |
| **POST** | ❌ | ❌ **not idempotent** |
| PATCH | ❌ | ❌ usually not |

⭐ **This isn't trivia — it's the retry contract** (System Design topic 08). Middleboxes, browsers, and
libraries **will retry** GET/PUT/DELETE automatically. **They won't retry POST**, because a retried POST
might charge a card twice. *That's why "use POST for actions" matters and why idempotency keys exist.*

**Status codes — the shape, not the list:** `2xx` fine · `3xx` go elsewhere (**301** permanent — ⚠️ browsers
cache it *hard*, sometimes forever; **302** temporary) · `4xx` **you** messed up (**401** = not
authenticated, **403** = authenticated but not allowed — ⭐ people confuse these constantly; **429** = rate
limited) · `5xx` **we** messed up (**502** bad gateway, **503** unavailable, **504** gateway timeout).

⭐ **`502` vs `504` is a genuinely useful distinction when debugging:** 502 = the upstream gave a garbage
response; 504 = the upstream *never answered in time*. One is a crash, the other is a timeout. Different
bugs.

**Caching headers** (System Design topic 03, at the protocol level):
- `Cache-Control: max-age=3600` — cache for an hour, **don't even ask**.
- `ETag` + `If-None-Match` → **304 Not Modified** — ⭐ "you already have it" with no body. A revalidation
  costs a round-trip but no bytes.
- `Cache-Control: no-store` (never) vs `no-cache` (⚠️ **confusingly: cache it, but revalidate every time**).

**Versions — each one deletes round-trips:**
- **HTTP/1.1** — one request at a time per connection → ⚠️ browsers opened 6 connections per domain to fake
  parallelism.
- **HTTP/2** — **multiplexing**: many streams over one TCP connection, plus header compression. ⚠️ **But
  TCP's head-of-line blocking (topic 06) still stalls every stream on one lost packet.**
- **HTTP/3** — ⭐ **runs on QUIC (over UDP)**, so a lost packet stalls only *its* stream. Plus a faster
  handshake. **That's the whole reason it abandoned TCP** — the fix had to happen below HTTP.

---

## 4. TLS

**What it gives you:** **encryption** (nobody reads it), **integrity** (nobody alters it), **authentication**
(⭐ **you're really talking to google.com** — the part people forget, and the one PKI actually solves).

**The handshake, conceptually:**
1. Client: "hello, here are the ciphers I support."
2. Server: "hello, let's use this one — **here's my certificate**."
3. Client **verifies the certificate** (§below), then they agree a **shared symmetric key** (via
   Diffie-Hellman — ⭐ *without ever sending the key*, which is the beautiful part).
4. Everything after is fast **symmetric** encryption.

⭐ **The key insight: asymmetric crypto is slow, so it's used only to bootstrap.** The handshake establishes
a symmetric key; the actual data uses that. **Public-key crypto for the introduction, symmetric for the
conversation.**

**Certificates & trust:** a cert says "this public key belongs to google.com", signed by a **CA**. Your OS/
browser ships a list of trusted CAs. **The chain: your cert → intermediate → root (trusted).** That's the
whole PKI — and its weakness is that you trust *every* CA in the list.

**Version note:** **TLS 1.3** cut the handshake to **one round-trip** (from two) and removed the legacy
broken ciphers. **1.2 is legacy; 1.0/1.1 are dead.**

⚠️ **The certificate expiry outage is a rite of passage.** Certs expire, monitoring forgets, the site dies at
midnight. **Use Let's Encrypt + automated renewal, and alert on days-until-expiry.** This has taken down
enormous companies.

---

## 5. Code

```bash
# ⭐ The whole stack, verbosely. Learn to read this output — it's the layer model, live.
curl -v https://example.com
#   * Resolving example.com...            ← DNS       (§2)
#   * Connected to example.com :443       ← TCP       (topic 06)
#   * TLSv1.3 handshake, Server cert ok   ← TLS       (§4)
#   > GET / HTTP/2                        ← HTTP      (§3)
#   < HTTP/2 200

# DNS
dig example.com               # ⭐ the answer + the TTL (watch it count down on repeat)
dig +trace example.com        # walk the hierarchy yourself: root → TLD → authoritative
dig example.com @8.8.8.8      # ask a specific resolver (is it MY resolver that's wrong?)

# TLS
openssl s_client -connect example.com:443 </dev/null 2>/dev/null | openssl x509 -noout -dates
#   notBefore / notAfter  ← ⭐ check expiry BEFORE it takes you down

# Timing — where did the time actually go?
curl -w "dns:%{time_namelookup} connect:%{time_connect} tls:%{time_appconnect} total:%{time_total}\n" \
     -o /dev/null -s https://example.com
# ⭐ This one command tells you WHICH LAYER is slow. Use it before guessing.
```

---

## 6. Key Takeaways

- ⭐ **DNS → TCP → TLS → HTTP → render.** You spend **2–3 round-trips before any HTML moves** — which is why
  latency dominates the web and why HTTP/3 and TLS 1.3 exist to **delete round-trips**.
- **DNS** is a cached hierarchy (root → TLD → authoritative). ⭐ **TTL is the trap: lower it to 60s a day
  *before* a migration** — once cached, you can only wait. DNS is the internet's **indirection layer** (LB,
  failover, geo, cutovers) — and **"it's always DNS"** is true often enough to check first.
- **HTTP is text.** ⭐ **Idempotency is the retry contract**: GET/PUT/DELETE get retried automatically;
  **POST doesn't** (it might double-charge). ⭐ **401 ≠ 403** (unauthenticated vs unauthorised); **502 ≠ 504**
  (bad response vs no response in time). ⚠️ **301 is cached hard** — be sure before you send one.
- **Caching:** `max-age` (don't ask) vs `ETag`→**304** (ask cheaply). ⚠️ **`no-cache` means "revalidate", not
  "don't cache"** — the worst-named header in computing.
- **HTTP/2 multiplexes but ⚠️ still suffers TCP head-of-line blocking; HTTP/3 moved to QUIC/UDP** to fix it —
  the problem was below HTTP, so the fix had to be too.
- **TLS = encryption + integrity + ⭐ authentication** (you're really talking to *them*). ⭐ **Asymmetric
  crypto only bootstraps a symmetric key** (via DH, never sending it). **TLS 1.3 = one round-trip.**
  ⚠️ **Automate cert renewal and alert on expiry** — this outage is a rite of passage.
- ⭐ **`curl -w` tells you which layer is slow.** Measure before guessing.

---

## 7. Check Your Understanding

1. ⭐ **Walk through what happens when you type google.com and hit enter.** How many round-trips before HTML
   arrives?
2. Describe the DNS hierarchy. What does the trailing dot mean?
3. ⭐ **You're migrating servers tomorrow. What do you do about TTL, and when?** What happens if you forget?
4. Why is DNS more than name→IP? Name three things it enables.
5. ⭐ **Which HTTP methods are idempotent, and why does that determine what gets retried?** Why is POST
   special?
6. **401 vs 403?** **502 vs 504** — what different bug does each point at?
7. Why is `301` risky? What does `no-cache` actually mean?
8. What does `ETag` + `304` save you? What does it still cost?
9. What does HTTP/2 fix, and what does it *not* fix? ⭐ **Why did HTTP/3 have to leave TCP?**
10. Name TLS's three guarantees. Which is the one people forget?
11. ⭐ **Why is asymmetric crypto only used at the start?**
12. What's the single most preventable TLS outage, and the fix?

**Do this now:**
- ⭐ Run `curl -v https://github.com` and **annotate the output**: mark where DNS ends, TCP starts, TLS
  finishes, HTTP begins. **That's this whole note in twenty lines of terminal.**
- Run the `curl -w` timing command against a slow site. **Find out which layer is actually slow** rather than
  guessing.
- `dig` your own domain twice in a row and watch the TTL count down — that's the cache, visible.

---

### What's next
→ **08 · SQL Fundamentals** — the gap I called embarrassing to miss, and genuinely a weekend's work.

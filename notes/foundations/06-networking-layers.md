# 06 · Networking Layers

> **Read as reference.** The goal isn't to make you a network engineer — it's to make **"it's a networking
> problem"** a *solvable sentence* instead of a shrug. The layer model (§1) is the whole point: it tells you
> **which layer to look at**, which is 80% of debugging.
>
> This connects directly to System Design topic 02's fallacies (*the network is reliable; latency is zero* —
> both false, and this note is why).

---

## 1. The layers

⭐ **The idea: each layer talks to its peer on the other machine, and treats everything below it as a dumb
pipe.** Your HTTP code doesn't know about Ethernet frames. That separation is why the internet scales.

| Layer | Job | Unit | You'll meet |
|---|---|---|---|
| **Application** | what the data *means* | message | HTTP, DNS, SSH (topic 07) |
| **Transport** | ⭐ **process-to-process**, reliability | segment | **TCP, UDP** |
| **Network** | ⭐ **host-to-host across networks**, routing | packet | **IP**, ICMP |
| **Link** | machine-to-machine on one wire | frame | Ethernet, WiFi, ARP |

*(That's the 4-layer TCP/IP model — the practical one. The 7-layer OSI model exists mostly so people can
say "layer 7" and "layer 4"; nobody implements it literally.)*

**Encapsulation** — each layer wraps the one above:
```
   [ Ethernet [ IP [ TCP [ HTTP: GET /index.html ] ] ] ]
     └ MACs     └ IPs └ ports  └ your actual data
```
⭐ **This is the debugging map.** "The site is down" is meaningless. **"DNS resolves, TCP connects, TLS
handshakes, HTTP returns 502"** locates the fault to one layer — and that's the whole game. **Bisect the
stack**, exactly like Git bisect (topic 05) but vertically.

---

## 2. IP — getting to the right machine

**IP addresses** identify a host. **IPv4** = 4 bytes (`192.168.1.10`), and we ran out — hence **NAT** (your
router shares one public IP across your devices) and **IPv6** (16 bytes, effectively unlimited).

**Private ranges** (not routable on the internet — memorise the shapes):
- `10.0.0.0/8` · `172.16.0.0/12` · `192.168.0.0/16` · `127.0.0.0/8` (**loopback** — `localhost`)

⭐ **CIDR** — `192.168.1.0/24` means "the first **24 bits** are the network, the last 8 are hosts" → 256
addresses. **`/24` = 256, `/16` = 65k, `/32` = exactly one host.** You'll read these constantly in AWS
security groups and Kubernetes configs, and `0.0.0.0/0` (⚠️ "the entire internet") is the one to notice in a
firewall rule.

**Routing:** packets hop router to router; each consults a routing table for the next hop. ⭐ **Nobody knows
the whole path** — each hop only knows "the next step." **TTL** decrements per hop and the packet dies at 0,
which prevents infinite loops (and is exactly how `traceroute` works — send packets with TTL 1, 2, 3... and
see who complains).

**ARP** — maps an IP to a MAC address on the local wire. Mentioned only so you recognise the name.

---

## 3. TCP vs UDP — the choice that matters

**Ports** identify the *process* (IP finds the machine, port finds the app). `:80` HTTP, `:443` HTTPS, `:22`
SSH, `:5432` Postgres, `:6379` Redis. **A connection is identified by the 4-tuple** (src IP, src port, dst
IP, dst port) — which is why one server can hold thousands of connections on port 443.

**TCP — reliable, ordered, connection-oriented:**
- ⭐ **The three-way handshake:** `SYN` → `SYN-ACK` → `ACK`. **That's one full round-trip *before any data
  moves*.** On a 150ms link, your request hasn't started yet and 150ms is gone. **This is why connection
  reuse (keep-alive) matters so much** — you pay the handshake once, not per request.
- **Reliability:** sequence numbers + acks + retransmission. Lost packets are resent.
- **Ordering:** data arrives in order, or waits.
- **Flow control** (don't overwhelm the receiver) + **congestion control** (don't overwhelm the *network* —
  TCP slow-start ramps up, backs off on loss).
- ⚠️ ⭐ **Head-of-line blocking:** one lost packet **stalls everything behind it**, because TCP must deliver
  in order. This is real and it's why HTTP/3 abandoned TCP for QUIC (topic 07).

**UDP — fire and forget:**
- No handshake, no acks, no ordering, no congestion control. **Just send.**
- ✅ Low latency, no head-of-line blocking, multicast.
- ❌ Packets may be lost, duplicated, or reordered — **your problem now.**
- **Use for:** DNS, video/voice (a late packet is *worse* than a lost one — you'd rather glitch than lag),
  games, QUIC.

⭐ **The rule: TCP unless you have a specific reason.** And the specific reason is almost always
*"correctness matters less than latency."*

---

## 4. The states that explain real bugs

⚠️ ⭐ **`TIME_WAIT`** — after closing, the side that closed *first* holds the socket for ~60s (so stray
packets from the old connection can't be mistaken for a new one). **A busy server that opens many short-lived
outbound connections accumulates thousands of `TIME_WAIT` sockets and eventually runs out of ephemeral
ports** — connections start failing with no obvious cause. **The fix is connection pooling** (System Design
topic 02), not tuning kernel params. *This is a genuinely common production mystery.*

**`CLOSE_WAIT`** — ⚠️ the *other* side closed and **your app never called `close()`.** A pile of
`CLOSE_WAIT` is **a leak in your code**, not a network issue. It's diagnostic gold: it names the culprit.

**Backlog** — pending connections queue at `listen()`. Full queue = refused connections.

---

## 5. The commands

```bash
# Layer by layer — this IS the debugging procedure
ping 8.8.8.8              # ⭐ layer 3: can I reach it at all? (ICMP; often blocked — a fail isn't proof)
traceroute example.com    # the path, hop by hop (TTL trick)
dig example.com           # DNS resolution (topic 07)
telnet example.com 443    # ⭐ layer 4: does the TCP port actually open?
nc -zv example.com 443    # same, better
curl -v https://example.com   # ⭐ layer 7: the whole stack, verbosely. START HERE.

# What's happening on THIS box
ss -tlnp                  # ⭐ listening TCP sockets + which process (modern netstat)
ss -tan | awk '{print $1}' | sort | uniq -c    # ⭐ count by state — spot TIME_WAIT/CLOSE_WAIT piles
ip addr                   # my addresses
ip route                  # where do packets go?

# When you must look at the actual bytes
sudo tcpdump -i any port 5432 -nn        # watch Postgres traffic
sudo tcpdump -i any -w cap.pcap          # capture → open in Wireshark
```

⭐ **The procedure, in order:** `curl -v` first (it tells you *which layer* failed — DNS? connect? TLS?
HTTP?), then drop to the failing layer. **Don't start with tcpdump.**

⚠️ **`ping` failing proves nothing** — ICMP is frequently blocked by firewalls while TCP works fine. Plenty
of people have declared a host "down" on this basis.

---

## 6. Key Takeaways

- ⭐ **The layer model is a debugging map:** Application (HTTP/DNS) → Transport (**TCP/UDP** — process to
  process) → Network (**IP** — host to host) → Link. **"It's down" is useless; "DNS ok, TCP connects, TLS ok,
  HTTP 502" locates the fault.** Bisect the stack.
- **IP + CIDR:** `/24` = 256 addresses, `/32` = one host, ⚠️ `0.0.0.0/0` = the entire internet. Private
  ranges: `10/8`, `172.16/12`, `192.168/16`, `127/8`. **Routing is hop-by-hop — nobody knows the whole
  path**; TTL prevents loops and powers `traceroute`.
- ⭐ **TCP's three-way handshake costs a full round-trip before any data** — which is why **keep-alive /
  connection reuse** matters enormously. TCP gives reliability + ordering + congestion control; ⚠️ **and
  head-of-line blocking** (one lost packet stalls everything — the reason HTTP/3 left TCP).
- **UDP = no guarantees, your problem.** Right when **latency beats correctness** (voice, video, games, DNS).
  ⭐ **TCP unless you have a specific reason.**
- ⚠️ ⭐ **`TIME_WAIT` exhaustion** (many short outbound connections → ephemeral ports run out) → **the fix is
  connection pooling.** ⚠️ **`CLOSE_WAIT` piles = your code isn't calling `close()`** — a bug, not a network
  fault.
- ⭐ **Debug in order: `curl -v` first**, then drop to the failing layer. **`ss -tlnp`** is your daily
  driver. ⚠️ **A failed `ping` proves nothing** — ICMP is often blocked.

---

## 7. Check Your Understanding

1. Name the four layers and what each is responsible for. Why does the model make debugging tractable?
2. What does encapsulation mean? Draw the nesting for an HTTP request.
3. What does `/24` mean in CIDR? How many addresses? What is `0.0.0.0/0` and why notice it in a firewall
   rule?
4. Does any single router know the full path to a destination? What stops packets looping forever, and which
   tool exploits that?
5. ⭐ **What does the TCP handshake cost, and what does that imply about connection reuse?**
6. What is head-of-line blocking, why does TCP have it, and which protocol was redesigned to avoid it?
7. Give two cases where UDP is correct and explain why "a late packet is worse than a lost one."
8. ⭐ **You have 20,000 sockets in `TIME_WAIT` and new connections are failing. What's happening, and what's
   the real fix?**
9. What does a pile of `CLOSE_WAIT` tell you — network problem or code problem?
10. Your service can't reach an API. What's your **first** command, and why that one?
11. `ping` fails. Is the host down?

**Do this now:**
- ⭐ `curl -v https://github.com` — read the output line by line. **You can see DNS, the TCP connect, the TLS
  handshake, then HTTP.** That output *is* the layer model, live.
- `ss -tan | awk '{print $1}' | sort | uniq -c` — the state distribution on your own machine. (Topic 02's
  `sort | uniq -c` idiom, doing real work.)
- `traceroute google.com` and watch the hops. Then note the TTL trick that makes it possible.

---

### What's next
→ **07 · HTTP, DNS & TLS** — the application layer you actually use every day, and the single best systems
question ever asked.

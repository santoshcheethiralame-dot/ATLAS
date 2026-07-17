# ATLAS ⇄ Orbit bridge

**Status:** ATLAS export ✅ · Orbit import ✅ (`orbitv2`, branch
`feat/study-items-import`) · CRUX export ❌ not built.

The loop works end to end: tick resources off in ATLAS → Dashboard → **Export to
Orbit** → Orbit → Settings → Data → **Import study items**.

## Why

Three apps, one latent architecture:

| App | Role | Owns |
|---|---|---|
| **Orbit** (`~/OneDrive/Documents/orbitv2`) | the **engine** — *when* | SM-2, readiness curves, the planner, Dexie/IndexedDB |
| **CRUX** (`~/projects/crux`) | **content** — *what* (coursework) | 181 topics, 607 MCQs, 419 flashcards, 120 PYQs |
| **ATLAS** (`~/projects/atlas`) | **content** — *what* (career/ML) | 101 notes, 11 tracks, 822 resources |
| **`/dsa-drill`** | the **coach** — *how* | grading, follow-ups, "what was the signal?" |

Orbit's `StudyTopic` already **is** the dsa-ledger schema, in code:

```ts
interface StudyTopic {
  name; subjectId;
  lastStudied; nextReview;      // scheduling
  easeFactor; reviewCount;      // SM-2
  comprehensionHistory: number[];
}
```

The markdown ledger is a hand-rolled reimplementation of it, with a fixed
Leitner ladder where Orbit has real SM-2. Orbit's `comprehensionRating: 1|2|3`
even maps exactly onto the ledger's `fail | hint | clean`.

So: **ATLAS should not grow its own forgetting curve.** It should hand items to
the engine that already has one.

## The constraint

Separate origins cannot share `localStorage`/IndexedDB. There is no backend and
all three apps are local-first by design. So the handoff is a **file**:

```
ATLAS  ──export──▶  atlas-study-items.json  ──import──▶  ORBIT
CRUX   ──export──▶  crux-study-items.json   ──┘
```

## ⚠️ BLOCKER: Orbit's existing importer would wipe the planner

`SettingsView.importData` is a **restore, not a merge**:

```js
await Promise.all([
  db.subjects.clear(), db.logs.clear(), db.assignments.clear(),
  db.plans.clear(), db.topics.clear(), db.projects.clear(),
  db.schedule.clear(), db.blockOutcomes.clear(),
  db.studyBlocks.clear(), db.semesters.clear(), db.exams.clear(),
  db.settings.clear(),
]);
```

Feeding it a partial payload **destroys every subject, log, plan, project and
exam**. It must not be reused for this.

### The interlock (already in place)

Orbit's importer guards with:

```js
if (!imported.version || !imported.data || typeof imported.data !== 'object') {
  throw new Error('not an Orbit backup');
}
```

The bridge envelope therefore uses **neither `version` nor `data`** at the top
level — it uses `kind`. If the file is ever dropped into the backup importer by
mistake, it **throws before the transaction opens** and nothing is cleared.

⭐ **That rejection is a designed safety property. Never add a `version` or
`data` key to the envelope.**

## The envelope

```jsonc
{
  "kind": "study-items/v1",        // ⚠️ NOT version/data — see interlock above
  "source": "atlas",               // or "crux"
  "exportedAt": "2026-07-17T…Z",
  "subjects": [
    {
      "name": "ATLAS · DSA Patterns",
      "code": "ATLAS-DSA",         // stable join key across re-imports
      "credits": 0,
      "difficulty": 3,
      "resources": [
        { "id": "atlas-dsa", "title": "Open DSA Patterns in ATLAS",
          "url": "http://localhost:5173/dsa", "type": "link", "priority": "required" }
      ],
      "items": [
        {
          "name": "Sliding Window · Longest Substring Without Repeating Characters",
          "lastStudied": "2026-07-17T…Z",
          "nextReview": "2026-07-17T…Z",   // due now; Orbit reschedules on first grade
          "easeFactor": 2.5,               // SM-2 default
          "reviewCount": 0,
          "comprehensionHistory": [],
          "sourceUrl": "https://…",        // bridge metadata
          "sourceApp": "atlas",
          "sourcePath": "/dsa"
        }
      ]
    }
  ],
  "counts": { "subjects": 3, "items": 47 }
}
```

**Only completed resources are exported.** Orbit schedules *reviews of things
you've learned*. Exporting the untouched backlog would bury the planner in
hundreds of reviews for material never seen — exactly the failure the ledger's
"reviews before new" rule exists to prevent.

## Orbit's side (built)

`orbitv2/utils/studyItems.ts` — `importStudyItems(file)`, surfaced at
**Settings → Data → Import study items**, deliberately separate from "Import
backup" so the two can't be confused.

1. Validates `kind === 'study-items/v1'`; refuses anything else, and names the
   likely mistake ("that looks like an Orbit backup; use Import backup instead").
2. **Never calls `.clear()` on any table.**
3. Upserts subjects by `code`, so re-importing updates instead of duplicating.
   Refreshes the deep-link resource; leaves difficulty/grades/colour alone —
   those belong to the user, not the exporter.
4. On a topic it already knows: ⭐ **keeps Orbit's `easeFactor` / `reviewCount` /
   `nextReview` / `comprehensionHistory` and ignores the incoming values.**
   They know what was studied; Orbit knows when it's next due.
5. Reports what happened: *"atlas: 2 new items · 35 already scheduled"*.

⭐ **Point 4 is the reason this isn't the backup importer, and it holds even on
an empty database.** These files get re-imported every time more material is
finished. A clear-then-write would reset every ease factor on each sync, so no
topic could ever build up a schedule — the feature would break its own core
loop, data or no data.

### Verified

- re-import of an identical file → 0 duplicates, 0 items added, all kept
- a topic reviewed to `easeFactor 1.7 / reviewCount 3 / nextReview Aug 20`
  **survived** re-import unchanged
- an Orbit backup fed to the study importer → refused
- a study-items file fed to the backup importer → refused before the
  transaction opens (it has no `version`/`data` key)
- `logs` / `projects` untouched by an import

## What CRUX needs (not built)

The same export side as ATLAS: walk its progress, emit the same envelope with
`source: "crux"`, one subject per PES subject. CRUX already has flashcards —
those map onto `StudyTopic.question` / `.answer` and are the more natural fit
for Orbit's SM-2 than resource links are.

## Decided: the dsa-ledger stays where it is

The earlier plan here was "Orbit owns the schedule, `/dsa-drill` owns the
grading and writes outcomes back." ⭐ **That isn't implementable.** `/dsa-drill`
is a Claude Code skill — it reads and writes files. Orbit's data is IndexedDB
inside a browser. **The skill cannot read or write it.** There is no write-back
path, and inventing one (a watched export file, a local server) would buy a sync
problem in exchange for nothing.

So the boundary is drawn by what each loop actually needs:

| | needs | so it lives in |
|---|---|---|
| **DSA reps** | a grader — *"was that clean, or did you peek?"*, "can you do it in O(n)?", "what was the signal?" | **the ledger + `/dsa-drill`** (markdown, agent-driven) |
| **ATLAS/CRUX material** | a scheduler — *"when should this come back?"* | **Orbit** (SM-2, browser) |

⭐ **These aren't the same problem.** Orbit can't judge a solution, and a
markdown file can't run a forgetting curve across 800 resources. Each tool is
doing the thing it's actually good at, and the ledger's Leitner ladder being
cruder than SM-2 doesn't matter for ~100 problems drilled by hand.

**What that means in practice:** don't export DSA to Orbit. The ATLAS `/dsa`
track exports its *reading* like any other track (those are resources), but the
**problems** stay in `os\wiki\dsa-ledger.md`. One scheduler per thing; never two.

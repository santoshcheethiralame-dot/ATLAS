# ATLAS ⇄ Orbit bridge

**Status:** ATLAS export side is built. **Orbit import side is NOT built** — see
the blocker below before doing anything with the exported file.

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

## What Orbit needs (not built)

A **new, additive** importer — `importStudyItems(file)` — that:

1. Validates `kind === 'study-items/v1'`. Rejects anything else.
2. **Never calls `.clear()` on any table.** This is the whole point.
3. Upserts subjects by `code` (`db.subjects.where('code').equals(…)`), creating
   only if absent, so re-importing doesn't duplicate.
4. Upserts topics with `bulkPut` keyed on `(subjectId, name)`. ⭐ **On an
   existing topic, keep Orbit's `easeFactor` / `reviewCount` /
   `comprehensionHistory`** — Orbit's scheduling state is the source of truth
   and must survive a re-import. Only add genuinely new items.
5. Reports what it did: *"3 subjects, 12 new items, 35 already known."*

Suggested placement: Settings → Data, as a distinct control from "Import
backup", worded so the two can't be confused.

**Do it on a branch, and export an Orbit backup first.** `orbitv2` is under git
but the IndexedDB data is not.

## What CRUX needs (not built)

The same export side as ATLAS: walk its progress, emit the same envelope with
`source: "crux"`, one subject per PES subject. CRUX already has flashcards —
those map onto `StudyTopic.question` / `.answer` and are the more natural fit
for Orbit's SM-2 than resource links are.

## Open question

Whether the **dsa-ledger retires into Orbit** once this lands. Orbit's SM-2 is
strictly better than the markdown Leitner ladder — but `/dsa-drill` is
conversational (it grades him, pushes on complexity, asks "what was the
signal?"), and Orbit can't do that. Likely split: **Orbit owns the schedule,
the skill owns the grading and writes outcomes back.** That needs a decision,
not an implementation.

import { ROADMAPS } from './contexts/GamificationContext';

/**
 * ATLAS → Orbit bridge (export side).
 *
 * Orbit (orbitv2) is the scheduler: it owns SM-2, readiness curves and "what
 * should I do today". ATLAS and CRUX are content libraries. Rather than ATLAS
 * growing its own half-baked forgetting curve, it hands Orbit the study items
 * and lets the real engine schedule them.
 *
 * Separate origins can't share IndexedDB, so the handoff is a JSON file:
 *   ATLAS  ──export──▶  atlas-study-items.json  ──import──▶  Orbit
 *
 * ─────────────────────────────────────────────────────────────────────────
 * ⚠️ SAFETY — READ BEFORE CHANGING THE ENVELOPE SHAPE
 *
 * Orbit's existing "Import backup" (SettingsView.importData) is a RESTORE,
 * not a merge: it calls .clear() on every table before bulkAdd. Feeding it a
 * partial payload would DESTROY the planner — every subject, log, plan,
 * project and exam.
 *
 * It guards with:  if (!imported.version || !imported.data) throw ...
 *
 * So this envelope deliberately uses NEITHER `version` NOR `data` at the top
 * level. If this file is ever dropped into the backup importer by mistake, it
 * throws "not an Orbit backup" BEFORE the transaction opens, and nothing is
 * cleared. That rejection is a feature. Do not add a `version` or `data` key.
 *
 * Consuming this needs a NEW, merge-style importer in Orbit (bulkPut keyed on
 * subject+name, never .clear()). See docs/ORBIT-BRIDGE.md for the contract.
 * ─────────────────────────────────────────────────────────────────────────
 */

export const ENVELOPE_KIND = 'study-items/v1';

const safeRead = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}');
  } catch {
    return {};
  }
};

/**
 * One study item per completed resource. Only completed ones: Orbit schedules
 * REVIEWS of things you've learned. Exporting the untouched backlog would
 * bury the planner in hundreds of reviews for material never seen — the exact
 * failure the ledger's "reviews before new" rule exists to prevent.
 *
 * `now` is injected rather than read from the clock so this is testable and
 * deterministic.
 */
export const buildOrbitPayload = ({ now = new Date(), tracks = ROADMAPS } = {}) => {
  const stamp = now.toISOString();
  const subjects = [];

  for (const track of tracks) {
    const progress = safeRead(track.storageKey);
    const items = [];

    for (const [topicName, resources] of Object.entries(track.content)) {
      for (const resource of resources) {
        if (progress[`${topicName}_${resource.url}`] !== true) continue;
        items.push({
          // Orbit StudyTopic fields (types.ts). Left unscheduled on purpose:
          // its brain owns easeFactor/nextReview once the first review lands.
          name: `${topicName} · ${resource.title}`,
          lastStudied: stamp,
          nextReview: stamp, // due immediately; Orbit re-schedules on first grade
          easeFactor: 2.5, // SM-2 default
          reviewCount: 0,
          comprehensionHistory: [],
          // Absolute link back to this track's page in ATLAS, so Orbit can
          // render a working "open in ATLAS" link during review. `/dsa` etc.
          // are real BrowserRouter routes (BrutalApp.jsx); origin resolves to
          // localhost in dev and the deployed URL in production.
          sourceUrl: `${window.location.origin}${track.path}`,
          sourceApp: 'atlas',
        });
      }
    }

    if (!items.length) continue;

    subjects.push({
      // Orbit Subject fields. `code` is the stable join key for a re-import.
      name: `ATLAS · ${track.label}`,
      code: `ATLAS-${track.slug.toUpperCase()}`,
      credits: 0,
      difficulty: 3,
      resources: [
        {
          id: `atlas-${track.slug}`,
          title: `Open ${track.label} in ATLAS`,
          url: `${window.location.origin}${track.path}`,
          type: 'link',
          priority: 'required',
        },
      ],
      items,
    });
  }

  return {
    kind: ENVELOPE_KIND, // ⚠️ NOT `version`/`data` — see the safety note above
    source: 'atlas',
    exportedAt: stamp,
    subjects,
    counts: {
      subjects: subjects.length,
      items: subjects.reduce((n, s) => n + s.items.length, 0),
    },
  };
};

export const downloadOrbitPayload = (payload) => {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `atlas-study-items-${payload.exportedAt.split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

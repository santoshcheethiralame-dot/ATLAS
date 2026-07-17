# ATLAS

A personal study map for machine learning — curated resources plus detailed, written notes across eight
tracks, from the maths up to AI safety.

Not a product, not a public site. A private tool.

## Tracks

| Track | Route | Notes |
|---|---|---|
| Prerequisites | `/prerequisites` | links only |
| Machine Learning | `/machinelearning` | 9 |
| Deep Learning | `/deeplearning` | 8 |
| Generative AI | `/genai` | 12 |
| MLOps | `/mlops` | 10 |
| AI Safety & Interpretability | `/ai-safety` | 10 |
| ML System Design | `/ml-system-design` | 9 |
| Reinforcement Learning | `/reinforcement-learning` | 10 |
| Research Papers | `/researchpapers` | links only |

The notes live as markdown in [`notes/`](notes/), one file per topic, and are bundled at build time —
each topic's modal has a **Notes** button that renders them (with KaTeX for the maths). Each track's
`README.md` in that folder is its index.

## Structure

```
categorized*Content.js     the curated resource list per track (title/url/notes)
notes/<track>/NN-*.md      the written notes, mapped 1:1 to track topics
src/notesRegistry.js       maps a topic name → its note (add a track here)
src/components/*Roadmap.jsx  one per track: topic graph + wiring to RoadmapView
src/components/RoadmapView.jsx  the shared roadmap renderer
```

Progress, bookmarks and personal notes are stored in `localStorage` — there is no backend.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Adding a track

1. Write `categorizedFooContent.js` (sections → resource arrays).
2. Add `src/components/FooRoadmap.jsx` (topics + connections + accent), wrapping `RoadmapView`.
3. Register the route in `src/BrutalApp.jsx` and a nav entry in `src/components/Navbar.jsx`.
4. Drop notes in `notes/foo/` and add the track to `src/notesRegistry.js`.

## Credits

Forked from [anshaneja5/mldl.study](https://github.com/anshaneja5/mldl.study) — the roadmap UI and the
original ML/DL/GenAI resource lists come from that project. MIT licensed; see [LICENSE](LICENSE).

The added tracks (MLOps, AI Safety, ML System Design, Reinforcement Learning), all of the written notes,
and the notes-rendering layer are my own.

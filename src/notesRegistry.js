// Registry that maps a roadmap topic to its detailed markdown note.
//
// The note files live in /notes/<track>/NN-title.md (outside src). Vite bundles
// them as raw strings at build time via import.meta.glob, so no runtime fetch is
// needed and it works on a static deploy.

// Eagerly import every ML note as a raw string, keyed by its 2-digit prefix.
const mlRaw = import.meta.glob('../notes/machine-learning/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const mlByNumber = {};
for (const [path, content] of Object.entries(mlRaw)) {
  const match = path.match(/\/(\d{2})-/); // README.md has no NN- prefix → skipped
  if (match) mlByNumber[match[1]] = content;
}

// Map each roadmap topic name (exactly as defined in the roadmap component) to
// its note's number. Adding a new track = add a block like this.
const NOTE_NUMBER_BY_TOPIC = {
  'Machine Learning': {
    'Introduction to Machine Learning': '01',
    'Data Preprocessing': '02',
    'Regression Techniques': '03',
    'Classification Techniques': '04',
    'Clustering Algorithms': '05',
    'Dimensionality Reduction': '06',
    'Model Evaluation & Tuning': '07',
    'Feature Selection & Engineering': '08',
    'Ensemble Learning': '09',
  },
};

const NOTES_BY_TRACK = {
  'Machine Learning': mlByNumber,
};

// Returns the markdown string for a topic, or null if no note exists yet.
export function getTopicNote(roadmapType, topicName) {
  const number = NOTE_NUMBER_BY_TOPIC[roadmapType]?.[topicName];
  if (!number) return null;
  return NOTES_BY_TRACK[roadmapType]?.[number] || null;
}

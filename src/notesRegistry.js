// Registry that maps a roadmap topic to its detailed markdown note.
//
// The note files live in /notes/<track>/NN-title.md (outside src). Vite bundles
// them as raw strings at build time via import.meta.glob, so no runtime fetch is
// needed and it works on a static deploy.

// Import every note (per track) as a raw string, keyed by its 2-digit prefix.
// README.md has no NN- prefix, so it is naturally skipped.
function byNumber(globResult) {
  const map = {};
  for (const [path, content] of Object.entries(globResult)) {
    const match = path.match(/\/(\d{2})-/);
    if (match) map[match[1]] = content;
  }
  return map;
}

const mlByNumber = byNumber(
  import.meta.glob('../notes/machine-learning/*.md', { query: '?raw', import: 'default', eager: true }),
);
const dlByNumber = byNumber(
  import.meta.glob('../notes/deep-learning/*.md', { query: '?raw', import: 'default', eager: true }),
);
const genaiByNumber = byNumber(
  import.meta.glob('../notes/generative-ai/*.md', { query: '?raw', import: 'default', eager: true }),
);
const mlopsByNumber = byNumber(
  import.meta.glob('../notes/mlops/*.md', { query: '?raw', import: 'default', eager: true }),
);
const aisafetyByNumber = byNumber(
  import.meta.glob('../notes/ai-safety/*.md', { query: '?raw', import: 'default', eager: true }),
);
const sysdesignByNumber = byNumber(
  import.meta.glob('../notes/ml-system-design/*.md', { query: '?raw', import: 'default', eager: true }),
);
const rlByNumber = byNumber(
  import.meta.glob('../notes/reinforcement-learning/*.md', { query: '?raw', import: 'default', eager: true }),
);
const sysByNumber = byNumber(
  import.meta.glob('../notes/system-design/*.md', { query: '?raw', import: 'default', eager: true }),
);
const foundationsByNumber = byNumber(
  import.meta.glob('../notes/foundations/*.md', { query: '?raw', import: 'default', eager: true }),
);
const dsaByNumber = byNumber(
  import.meta.glob('../notes/dsa/*.md', { query: '?raw', import: 'default', eager: true }),
);
const prereqByNumber = byNumber(
  import.meta.glob('../notes/prerequisites/*.md', { query: '?raw', import: 'default', eager: true }),
);

// Map each roadmap topic name (exactly as defined in the roadmap component) to
// its note's number. Adding a new track = add a block like this.
const NOTE_NUMBER_BY_TOPIC = {
  'Prerequisites': {
    'Linear Algebra': '01',
    'Calculus': '02',
    'Probability and Statistics': '03',
    'Matrices': '04',
    'Python': '05',
  },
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
  'Deep Learning': {
    'Introduction to Deep Learning': '01',
    'Artificial Neural Networks (ANNs)': '02',
    'Convolutional Neural Networks (CNNs)': '03',
    'Recurrent Neural Networks (RNNs)': '04',
    'LSTMs and GRUs': '05',
    'Encoder-Decoder Architecture': '06',
    'Transformers': '07',
    'Natural Language Processing': '08',
  },
  'Generative AI': {
    'Courses and Tutorials': '01',
    'Transformer Fundamentals': '02',
    'Prompt Engineering': '03',
    'RAG (Retrieval-Augmented Generation)': '04',
    'Vector Databases & Embeddings': '05',
    'Fine-tuning & PEFT': '06',
    'AI Agents & Agentic Workflows': '07',
    'Multimodal Models': '08',
    'LLM Evaluation & Benchmarks': '09',
    'Deployment & Production': '10',
    'Implementation Guides': '11',
    'Resources & Latest Trends': '12',
  },
  'MLOps': {
    'Introduction to MLOps': '01',
    'Experiment Tracking & Reproducibility': '02',
    'Data & Feature Management': '03',
    'Model Packaging & Serving': '04',
    'Pipelines & Orchestration': '05',
    'CI/CD for Machine Learning': '06',
    'Deployment Strategies & Infrastructure': '07',
    'Monitoring & Observability': '08',
    'Cloud ML Platforms': '09',
    'LLMOps': '10',
  },
  'AI Safety': {
    'Introduction to AI Safety & Alignment': '01',
    'Mechanistic Interpretability Foundations': '02',
    'Circuits & Attention Analysis': '03',
    'Superposition & Sparse Autoencoders': '04',
    'Probing & Representation Engineering': '05',
    'Model Editing & Activation Steering': '06',
    'Alignment Techniques': '07',
    'Evaluations, Red Teaming & Dangerous Capabilities': '08',
    'Introspection, Confabulation & Faithfulness': '09',
    'Open Problems & Research Landscape': '10',
  },
  'ML System Design': {
    'The ML System Design Interview': '01',
    'Problem Framing & Requirements': '02',
    'Data & Labelling Strategy': '03',
    'Feature Engineering at Scale': '04',
    'Model Selection & Training Strategy': '05',
    'Evaluation: Offline & Online': '06',
    'Serving, Latency & Scale': '07',
    'Retrieval & Ranking Systems': '08',
    'Case Studies & Common Pitfalls': '09',
  },
  'Reinforcement Learning': {
    'Introduction to Reinforcement Learning': '01',
    'Markov Decision Processes & Bellman Equations': '02',
    'Dynamic Programming & Model-Based RL': '03',
    'Monte Carlo & Temporal Difference Learning': '04',
    'Q-Learning & SARSA': '05',
    'Deep Q-Networks (DQN)': '06',
    'Policy Gradients & Actor-Critic': '07',
    'PPO & Modern Methods': '08',
    'Exploration & the Challenges of RL': '09',
    'RL for LLMs (RLHF & Beyond)': '10',
  },
  'System Design': {
    'The System Design Interview': '01',
    'Scaling Fundamentals': '02',
    'Caching': '03',
    'Databases & Storage': '04',
    'Messaging & Async': '05',
    'Consistency, CAP & Consensus': '06',
    'Replication & Sharding': '07',
    'Resilience & Failure': '08',
    'Observability & Operations': '09',
    'Case Studies': '10',
  },
  'Engineering Foundations': {
    'Linux Fundamentals': '01',
    'The Shell & Text Processing': '02',
    'Processes, Signals & Resources': '03',
    'Git Fundamentals': '04',
    'Git Internals & Recovery': '05',
    'Networking Layers': '06',
    'HTTP, DNS & TLS': '07',
    'SQL Fundamentals': '08',
    'SQL Performance & Data Modelling': '09',
    'Debugging & Observability': '10',
  },
  'DSA': {
    'The OA & Pattern Recognition': '01',
    'Arrays & Hashing': '02',
    'Two Pointers': '03',
    'Sliding Window': '04',
    'Stack & Monotonic Stack': '05',
    'Binary Search': '06',
    'Linked Lists': '07',
    'Trees, BSTs & Tries': '08',
    'Heaps & Priority Queues': '09',
    'Backtracking': '10',
    'Graphs': '11',
    'Dynamic Programming': '12',
    'Greedy, Intervals & Bit Manipulation': '13',
  },
};

const NOTES_BY_TRACK = {
  'Machine Learning': mlByNumber,
  'Deep Learning': dlByNumber,
  'Generative AI': genaiByNumber,
  'MLOps': mlopsByNumber,
  'AI Safety': aisafetyByNumber,
  'ML System Design': sysdesignByNumber,
  'Reinforcement Learning': rlByNumber,
  'System Design': sysByNumber,
  'Engineering Foundations': foundationsByNumber,
  'DSA': dsaByNumber,
  'Prerequisites': prereqByNumber,
};

// Returns the markdown string for a topic, or null if no note exists yet.
export function getTopicNote(roadmapType, topicName) {
  const number = NOTE_NUMBER_BY_TOPIC[roadmapType]?.[topicName];
  if (!number) return null;
  return NOTES_BY_TRACK[roadmapType]?.[number] || null;
}

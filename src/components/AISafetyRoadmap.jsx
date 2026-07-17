import RoadmapView from './RoadmapView';
import content from '../../categorizedAISafetyContent';

const topics = [
  { id: 1, name: 'Introduction to AI Safety & Alignment', x: 50, y: 8, icon: '🛡️' },
  { id: 2, name: 'Mechanistic Interpretability Foundations', x: 28, y: 24, icon: '🔬' },
  { id: 3, name: 'Circuits & Attention Analysis', x: 16, y: 42, icon: '🕸️' },
  { id: 4, name: 'Superposition & Sparse Autoencoders', x: 44, y: 42, icon: '💡' },
  { id: 5, name: 'Probing & Representation Engineering', x: 72, y: 42, icon: '🧭' },
  { id: 6, name: 'Model Editing & Activation Steering', x: 30, y: 60, icon: '🎛️' },
  { id: 7, name: 'Alignment Techniques', x: 74, y: 24, icon: '⚖️' },
  { id: 8, name: 'Evaluations, Red Teaming & Dangerous Capabilities', x: 72, y: 60, icon: '🚨' },
  { id: 9, name: 'Introspection, Confabulation & Faithfulness', x: 50, y: 78, icon: '🪞' },
  { id: 10, name: 'Open Problems & Research Landscape', x: 50, y: 94, icon: '🔭' },
];

const connections = [
  { from: 1, to: 2 }, { from: 1, to: 7 },
  { from: 2, to: 3 }, { from: 2, to: 4 }, { from: 2, to: 5 },
  { from: 4, to: 6 }, { from: 5, to: 6 },
  { from: 7, to: 8 },
  { from: 6, to: 9 }, { from: 8, to: 9 }, { from: 5, to: 9 },
  { from: 9, to: 10 },
];

const accent = {
  fill: 'var(--pastel-blue)',
  loud: '#3300ff',
};

const AISafetyRoadmap = () => (
  <RoadmapView
    topics={topics}
    connections={connections}
    content={content}
    storageKey="aisafetyRoadmapProgress"
    title="AI Safety & Interpretability"
    subtitle="Open the black box and steer it — circuits, superposition, sparse autoencoders, alignment, evals, and whether a model's self-reports can be trusted."
    accent={accent}
    roadmapType="AI Safety"
    seo={{
      title: 'AI Safety & Interpretability Roadmap | ATLAS',
      description:
        'A roadmap for AI safety and mechanistic interpretability: circuits, induction heads, superposition, sparse autoencoders, probing, activation steering, RLHF/DPO/Constitutional AI, evaluations and red teaming, and model introspection and faithfulness.',
      keywords: 'ai safety roadmap, mechanistic interpretability, alignment, sparse autoencoders, superposition, rlhf, red teaming, interpretability',
      canonical: 'https://mldl.study/ai-safety',
    }}
    next={{
      title: 'Read the primary sources',
      desc: 'Most of this field lives in papers. Go straight to them.',
      href: '/researchpapers',
      label: 'Explore Research Papers',
    }}
  />
);

export default AISafetyRoadmap;

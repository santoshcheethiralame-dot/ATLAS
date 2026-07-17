import RoadmapView from './RoadmapView';
import content from '../../categorizedMLSysDesignContent';

const topics = [
  { id: 1, name: 'The ML System Design Interview', x: 50, y: 8, icon: '🎯' },
  { id: 2, name: 'Problem Framing & Requirements', x: 50, y: 24, icon: '🧩' },
  { id: 3, name: 'Data & Labelling Strategy', x: 20, y: 42, icon: '🏷️' },
  { id: 4, name: 'Feature Engineering at Scale', x: 50, y: 42, icon: '🔧' },
  { id: 5, name: 'Model Selection & Training Strategy', x: 80, y: 42, icon: '🧠' },
  { id: 6, name: 'Evaluation: Offline & Online', x: 30, y: 60, icon: '📊' },
  { id: 7, name: 'Serving, Latency & Scale', x: 70, y: 60, icon: '⚡' },
  { id: 8, name: 'Retrieval & Ranking Systems', x: 50, y: 78, icon: '🔍' },
  { id: 9, name: 'Case Studies & Common Pitfalls', x: 50, y: 94, icon: '📚' },
];

const connections = [
  { from: 1, to: 2 },
  { from: 2, to: 3 }, { from: 2, to: 4 }, { from: 2, to: 5 },
  { from: 3, to: 6 }, { from: 4, to: 6 }, { from: 4, to: 7 }, { from: 5, to: 7 },
  { from: 6, to: 8 }, { from: 7, to: 8 },
  { from: 8, to: 9 },
];

const accent = {
  fill: 'var(--pastel-yellow)',
  loud: '#e07800',
};

const MLSysDesignRoadmap = () => (
  <RoadmapView
    topics={topics}
    connections={connections}
    content={content}
    storageKey="mlsysdesignRoadmapProgress"
    title="ML System Design"
    subtitle="Design ML systems end-to-end — framing, data, features, models, evaluation, serving, and the retrieval-and-ranking pattern behind most real products."
    accent={accent}
    roadmapType="ML System Design"
    seo={{
      title: 'ML System Design Roadmap | ATLAS',
      description:
        'A roadmap for machine learning system design: the interview framework, problem framing, data and labelling strategy, features at scale, model selection, offline and online evaluation, serving and latency, retrieval and ranking, and real case studies.',
      keywords: 'ml system design, machine learning system design interview, recommender systems, ranking, retrieval, mle interview',
      canonical: 'https://mldl.study/ml-system-design',
    }}
    next={{
      title: 'How do you run it?',
      desc: 'System design says what to build. MLOps says how to operate it.',
      href: '/mlops',
      label: 'Explore MLOps',
    }}
  />
);

export default MLSysDesignRoadmap;

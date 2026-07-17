import RoadmapView from './RoadmapView';
import content from '../../categorizedMLOpsContent';

const topics = [
  { id: 1, name: 'Introduction to MLOps', x: 50, y: 8, icon: '🧭' },
  { id: 2, name: 'Experiment Tracking & Reproducibility', x: 26, y: 24, icon: '🔬' },
  { id: 3, name: 'Data & Feature Management', x: 74, y: 24, icon: '🗃️' },
  { id: 4, name: 'Model Packaging & Serving', x: 16, y: 42, icon: '📦' },
  { id: 5, name: 'Pipelines & Orchestration', x: 50, y: 42, icon: '🔁' },
  { id: 6, name: 'CI/CD for Machine Learning', x: 84, y: 42, icon: '⚙️' },
  { id: 7, name: 'Deployment Strategies & Infrastructure', x: 50, y: 60, icon: '🚀' },
  { id: 8, name: 'Monitoring & Observability', x: 50, y: 76, icon: '📈' },
  { id: 9, name: 'Cloud ML Platforms', x: 26, y: 92, icon: '☁️' },
  { id: 10, name: 'LLMOps', x: 74, y: 92, icon: '🤖' },
];

const connections = [
  { from: 1, to: 2 }, { from: 1, to: 3 },
  { from: 2, to: 4 }, { from: 2, to: 5 },
  { from: 3, to: 5 }, { from: 3, to: 6 },
  { from: 4, to: 7 }, { from: 5, to: 7 }, { from: 6, to: 7 },
  { from: 7, to: 8 },
  { from: 8, to: 9 }, { from: 8, to: 10 },
];

const accent = {
  fill: 'var(--pastel-mint)',
  loud: '#0aa06e',
};

const MLOpsRoadmap = () => (
  <RoadmapView
    topics={topics}
    connections={connections}
    content={content}
    storageKey="mlopsRoadmapProgress"
    title="MLOps Roadmap"
    subtitle="Take models from a notebook to production — tracking, data, packaging, pipelines, CI/CD, deployment, monitoring, and LLMOps."
    accent={accent}
    roadmapType="MLOps"
    seo={{
      title: 'MLOps & Deployment Roadmap | ATLAS',
      description:
        'A from-scratch-to-mastery MLOps roadmap: experiment tracking, data and feature management, model packaging and serving, pipelines, CI/CD, deployment strategies, monitoring, cloud platforms, and LLMOps.',
      keywords: 'mlops roadmap, ml deployment, model serving, ci/cd for ml, llmops, ml monitoring, experiment tracking',
      canonical: 'https://mldl.study/mlops',
    }}
    next={{
      title: 'Want the modeling foundations first?',
      desc: 'Backfill the theory with the Machine Learning roadmap.',
      href: '/machinelearning',
      label: 'Explore Machine Learning',
    }}
  />
);

export default MLOpsRoadmap;

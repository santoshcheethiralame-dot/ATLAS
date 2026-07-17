import RoadmapView from './RoadmapView';
import content from '../../categorizedMLOpsContent';

const topics = [
  { id: 1, name: 'Serving & Packaging', x: 30, y: 12, icon: '📦' },
  { id: 2, name: 'Pipelines & Automation', x: 70, y: 12, icon: '🔁' },
  { id: 3, name: 'Tracking & Monitoring', x: 30, y: 60, icon: '📈' },
  { id: 4, name: 'Cloud Platforms & LLMOps', x: 70, y: 60, icon: '☁️' },
];

const connections = [
  { from: 1, to: 2 },
  { from: 1, to: 3 },
  { from: 2, to: 4 },
  { from: 3, to: 4 },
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
    subtitle="Take models from a notebook to production — packaging, pipelines, monitoring, and cloud/LLM deployment."
    accent={accent}
    roadmapType="MLOps"
    seo={{
      title: 'MLOps & Deployment Roadmap | ATLAS',
      description:
        'A from-scratch-to-mastery MLOps roadmap: model serving and packaging, CI/CD and orchestration pipelines, experiment tracking and monitoring, and cloud platforms plus LLMOps.',
      keywords: 'mlops roadmap, ml deployment, model serving, ci/cd for ml, llmops, ml monitoring',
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

import RoadmapView from './RoadmapView';
import content from '../../categorizedFoundationsContent';

const topics = [
  { id: 1, name: 'Linux Fundamentals', x: 22, y: 8, icon: '🐧' },
  { id: 2, name: 'The Shell & Text Processing', x: 22, y: 26, icon: '⌨️' },
  { id: 3, name: 'Processes, Signals & Resources', x: 22, y: 44, icon: '⚙️' },
  { id: 4, name: 'Git Fundamentals', x: 78, y: 8, icon: '🌿' },
  { id: 5, name: 'Git Internals & Recovery', x: 78, y: 26, icon: '🔧' },
  { id: 6, name: 'Networking Layers', x: 50, y: 60, icon: '🌐' },
  { id: 7, name: 'HTTP, DNS & TLS', x: 50, y: 76, icon: '🔗' },
  { id: 8, name: 'SQL Fundamentals', x: 78, y: 44, icon: '🗃️' },
  { id: 9, name: 'SQL Performance & Data Modelling', x: 78, y: 60, icon: '📊' },
  { id: 10, name: 'Debugging & Observability', x: 22, y: 76, icon: '🔍' },
];

const connections = [
  { from: 1, to: 2 }, { from: 2, to: 3 },
  { from: 4, to: 5 },
  { from: 3, to: 6 }, { from: 6, to: 7 },
  { from: 8, to: 9 },
  { from: 3, to: 10 }, { from: 7, to: 10 },
];

const accent = {
  fill: 'var(--pastel-mint)',
  loud: '#0aa06e',
};

const FoundationsRoadmap = () => (
  <RoadmapView
    topics={topics}
    connections={connections}
    content={content}
    storageKey="foundationsRoadmapProgress"
    title="Engineering Foundations"
    subtitle="The unglamorous bedrock — Linux, the shell, Git, networking, SQL, and knowing how to actually debug a thing."
    accent={accent}
    roadmapType="Engineering Foundations"
    seo={{
      title: 'Engineering Foundations | ATLAS',
      description:
        'Linux and the shell, processes and signals, Git fundamentals and internals, networking layers, HTTP/DNS/TLS, SQL and query performance, and debugging and observability.',
    }}
    next={{
      title: 'Build on it',
      desc: 'These are the primitives every distributed system is made of.',
      href: '/system-design',
      label: 'Explore System Design',
    }}
  />
);

export default FoundationsRoadmap;

import RoadmapView from './RoadmapView';
import content from '../../categorizedSysDesignContent';

const topics = [
  { id: 1, name: 'The System Design Interview', x: 50, y: 8, icon: '🎯' },
  { id: 2, name: 'Scaling Fundamentals', x: 50, y: 22, icon: '📈' },
  { id: 3, name: 'Caching', x: 20, y: 38, icon: '⚡' },
  { id: 4, name: 'Databases & Storage', x: 50, y: 38, icon: '🗄️' },
  { id: 5, name: 'Messaging & Async', x: 80, y: 38, icon: '📨' },
  { id: 6, name: 'Consistency, CAP & Consensus', x: 35, y: 56, icon: '⚖️' },
  { id: 7, name: 'Replication & Sharding', x: 65, y: 56, icon: '🧩' },
  { id: 8, name: 'Resilience & Failure', x: 30, y: 74, icon: '🛡️' },
  { id: 9, name: 'Observability & Operations', x: 70, y: 74, icon: '🔭' },
  { id: 10, name: 'Case Studies', x: 50, y: 92, icon: '📚' },
];

const connections = [
  { from: 1, to: 2 },
  { from: 2, to: 3 }, { from: 2, to: 4 }, { from: 2, to: 5 },
  { from: 4, to: 6 }, { from: 4, to: 7 }, { from: 6, to: 7 },
  { from: 5, to: 8 }, { from: 6, to: 8 }, { from: 7, to: 9 },
  { from: 8, to: 10 }, { from: 9, to: 10 },
];

const accent = {
  fill: 'var(--pastel-blue)',
  loud: '#3300ff',
};

const SysDesignRoadmap = () => (
  <RoadmapView
    topics={topics}
    connections={connections}
    content={content}
    storageKey="sysdesignRoadmapProgress"
    title="System Design & Distributed Systems"
    subtitle="Design systems that survive scale and failure — caching, databases, consistency, replication, queues, resilience, and the interview that tests it."
    accent={accent}
    roadmapType="System Design"
    seo={{
      title: 'System Design & Distributed Systems | ATLAS',
      description:
        'A roadmap for system design and distributed systems: the interview framework, scaling, caching, databases and storage, consistency and CAP, consensus, replication and sharding, messaging, resilience, observability, and worked case studies.',
    }}
    next={{
      title: 'The ML flavour of this',
      desc: 'Same skills, pointed at recommenders, ranking and feature pipelines.',
      href: '/ml-system-design',
      label: 'Explore ML System Design',
    }}
  />
);

export default SysDesignRoadmap;

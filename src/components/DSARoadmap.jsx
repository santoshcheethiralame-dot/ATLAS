import RoadmapView from './RoadmapView';
import content from '../../categorizedDSAContent';

const topics = [
  { id: 1, name: 'The OA & Pattern Recognition', x: 50, y: 5, icon: '🎯' },
  { id: 2, name: 'Arrays & Hashing', x: 22, y: 18, icon: '🗂️' },
  { id: 3, name: 'Two Pointers', x: 50, y: 18, icon: '👉' },
  { id: 4, name: 'Sliding Window', x: 78, y: 18, icon: '🪟' },
  { id: 5, name: 'Stack & Monotonic Stack', x: 15, y: 33, icon: '🥞' },
  { id: 6, name: 'Binary Search', x: 40, y: 33, icon: '✂️' },
  { id: 7, name: 'Linked Lists', x: 66, y: 33, icon: '🔗' },
  { id: 8, name: 'Trees, BSTs & Tries', x: 50, y: 48, icon: '🌳' },
  { id: 9, name: 'Heaps & Priority Queues', x: 82, y: 48, icon: '⛰️' },
  { id: 10, name: 'Backtracking', x: 22, y: 63, icon: '🔙' },
  { id: 11, name: 'Graphs', x: 56, y: 63, icon: '🕸️' },
  { id: 12, name: 'Dynamic Programming', x: 38, y: 79, icon: '🧩' },
  { id: 13, name: 'Greedy, Intervals & Bit Manipulation', x: 70, y: 92, icon: '⚡' },
];

const connections = [
  { from: 1, to: 2 }, { from: 1, to: 3 }, { from: 1, to: 4 },
  { from: 2, to: 5 }, { from: 2, to: 6 }, { from: 3, to: 7 },
  { from: 6, to: 8 }, { from: 7, to: 8 }, { from: 8, to: 9 },
  { from: 8, to: 10 }, { from: 8, to: 11 },
  { from: 10, to: 12 }, { from: 11, to: 12 },
  { from: 12, to: 13 }, { from: 9, to: 13 },
];

const accent = {
  fill: 'var(--fill-orange)',
  loud: '#ff5a1f',
};

const DSARoadmap = () => (
  <RoadmapView
    topics={topics}
    connections={connections}
    content={content}
    storageKey="dsaRoadmapProgress"
    title="DSA Patterns"
    subtitle="Seventeen patterns, one map. Read a note once to learn the recognition signal and the template — then close the tab and go drill. The reps are the point."
    accent={accent}
    roadmapType="DSA"
    seo={{
      title: 'DSA Patterns | ATLAS',
      description:
        'Pattern recognition for coding interviews: arrays and hashing, two pointers, sliding window, stacks, binary search, linked lists, trees and tries, heaps, backtracking, graphs, dynamic programming, greedy and intervals.',
    }}
    next={{
      title: 'Now go drill',
      desc: 'Reading is the map. Reps are the territory — run /dsa-drill and let the ledger schedule you.',
      href: '/system-design',
      label: 'Explore System Design',
    }}
  />
);

export default DSARoadmap;

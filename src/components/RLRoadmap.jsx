import RoadmapView from './RoadmapView';
import content from '../../categorizedRLContent';

const topics = [
  { id: 1, name: 'Introduction to Reinforcement Learning', x: 50, y: 8, icon: '🎮' },
  { id: 2, name: 'Markov Decision Processes & Bellman Equations', x: 50, y: 22, icon: '🎲' },
  { id: 3, name: 'Dynamic Programming & Model-Based RL', x: 22, y: 38, icon: '🗺️' },
  { id: 4, name: 'Monte Carlo & Temporal Difference Learning', x: 62, y: 38, icon: '🎯' },
  { id: 5, name: 'Q-Learning & SARSA', x: 62, y: 54, icon: '📋' },
  { id: 6, name: 'Deep Q-Networks (DQN)', x: 30, y: 70, icon: '🕹️' },
  { id: 7, name: 'Policy Gradients & Actor-Critic', x: 74, y: 70, icon: '🎬' },
  { id: 8, name: 'PPO & Modern Methods', x: 74, y: 84, icon: '⚙️' },
  { id: 9, name: 'Exploration & the Challenges of RL', x: 26, y: 84, icon: '🧭' },
  { id: 10, name: 'RL for LLMs (RLHF & Beyond)', x: 50, y: 96, icon: '🤖' },
];

const connections = [
  { from: 1, to: 2 },
  { from: 2, to: 3 }, { from: 2, to: 4 },
  { from: 4, to: 5 },
  { from: 5, to: 6 }, { from: 5, to: 7 },
  { from: 7, to: 8 },
  { from: 6, to: 9 }, { from: 8, to: 9 },
  { from: 8, to: 10 }, { from: 9, to: 10 },
];

const accent = {
  fill: 'var(--pastel-pink)',
  loud: '#ff2e88',
};

const RLRoadmap = () => (
  <RoadmapView
    topics={topics}
    connections={connections}
    content={content}
    storageKey="rlRoadmapProgress"
    title="Reinforcement Learning"
    subtitle="Learning by trial and error — MDPs, Q-learning, policy gradients, PPO, and the path from Atari to RLHF."
    accent={accent}
    roadmapType="Reinforcement Learning"
    seo={{
      title: 'Reinforcement Learning Roadmap | ATLAS',
      description:
        'A roadmap for reinforcement learning: MDPs and Bellman equations, dynamic programming, Monte Carlo and temporal difference learning, Q-learning and SARSA, DQN, policy gradients and actor-critic, PPO, exploration, and RLHF for language models.',
      keywords: 'reinforcement learning roadmap, q-learning, policy gradients, ppo, dqn, rlhf, mdp, bellman',
      canonical: 'https://mldl.study/reinforcement-learning',
    }}
    next={{
      title: 'Where RL meets LLMs',
      desc: 'RLHF, DPO and alignment are where RL has its biggest real-world impact today.',
      href: '/ai-safety',
      label: 'Explore AI Safety',
    }}
  />
);

export default RLRoadmap;

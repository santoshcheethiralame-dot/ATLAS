import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react';
import prerequisiteContent from '../../categorizedPrerequisiteContent';
import mlContent from '../../categorizedMLContent';
import dlContent from '../../categorizedDLContent';
import genaiContent from '../../categorizedGenAIContent';
import dsaContent from '../../categorizedDSAContent';
import foundationsContent from '../../categorizedFoundationsContent';
import mlopsContent from '../../categorizedMLOpsContent';
import aisafetyContent from '../../categorizedAISafetyContent';
import sysdesignContent from '../../categorizedSysDesignContent';
import mlsysdesignContent from '../../categorizedMLSysDesignContent';
import rlContent from '../../categorizedRLContent';

/**
 * Gamification without accounts: XP, levels, streaks, and unlock states
 * are all derived from the same localStorage the roadmaps already write,
 * so existing users get their XP retroactively. One new key is added
 * (the activity log) to power streaks.
 */

export const XP_PER_RESOURCE = 10;
const ACTIVITY_LOG_KEY = 'mldlActivityLog';
const ACTIVITY_LOG_MAX = 400;

/**
 * The single source of truth for "what tracks exist". XP, levels, the
 * dashboard, the command palette and search all derive from this — so a track
 * missing here silently earns no XP and never shows up. Add new tracks HERE,
 * not in a component.
 *
 * `notes` = count of detailed notes (0 = curated links only).
 * `tone`  = solid card fill; see --fill-* in index.css.
 */
export const ROADMAPS = [
  { slug: 'dsa', label: 'DSA Patterns', short: 'DSA', path: '/dsa', storageKey: 'dsaRoadmapProgress', content: dsaContent, notes: 13, tone: 'orange', icon: '⚔️', blurb: 'Seventeen patterns. Read once, then go drill.' },
  { slug: 'foundations', label: 'Engineering Foundations', short: 'Foundations', path: '/foundations', storageKey: 'foundationsRoadmapProgress', content: foundationsContent, notes: 10, tone: 'paper', icon: '🐧', blurb: 'Linux, shell, Git, networking, SQL, debugging.' },
  { slug: 'prerequisites', label: 'Prerequisites', short: 'Prereqs', path: '/prerequisites', storageKey: 'prerequisiteRoadmapProgress', content: prerequisiteContent, notes: 0, tone: 'paper', icon: '📐', blurb: 'The maths and Python everything else assumes.' },
  { slug: 'machinelearning', label: 'Machine Learning', short: 'ML', path: '/machinelearning', storageKey: 'mlRoadmapProgress', content: mlContent, notes: 9, tone: 'ink', icon: '📊', blurb: 'Regression to ensembles. The foundation.' },
  { slug: 'deeplearning', label: 'Deep Learning', short: 'DL', path: '/deeplearning', storageKey: 'dlRoadmapProgress', content: dlContent, notes: 8, tone: 'orange', icon: '🧠', blurb: 'Neural nets, CNNs, RNNs, Transformers.' },
  { slug: 'genai', label: 'Generative AI', short: 'GenAI', path: '/genai', storageKey: 'genaiRoadmapProgress', content: genaiContent, notes: 12, tone: 'yellow', icon: '✨', blurb: 'LLMs, prompting, RAG, fine-tuning, agents.' },
  { slug: 'mlops', label: 'MLOps', short: 'MLOps', path: '/mlops', storageKey: 'mlopsRoadmapProgress', content: mlopsContent, notes: 10, tone: 'paper', icon: '🚀', blurb: 'Getting models out of notebooks and into production.' },
  { slug: 'ai-safety', label: 'AI Safety', short: 'AI Safety', path: '/ai-safety', storageKey: 'aisafetyRoadmapProgress', content: aisafetyContent, notes: 10, tone: 'ink', icon: '🛡️', blurb: 'Interpretability, alignment, evals, introspection.' },
  { slug: 'system-design', label: 'System Design', short: 'Sys Design', path: '/system-design', storageKey: 'sysdesignRoadmapProgress', content: sysdesignContent, notes: 10, tone: 'ink', icon: '🏗️', blurb: 'Scale, failure, distributed systems, the interview.' },
  { slug: 'ml-system-design', label: 'ML System Design', short: 'ML Sys Design', path: '/ml-system-design', storageKey: 'mlsysdesignRoadmapProgress', content: mlsysdesignContent, notes: 9, tone: 'yellow', icon: '🎯', blurb: 'The ML flavour: retrieval, ranking, features.' },
  { slug: 'reinforcement-learning', label: 'Reinforcement Learning', short: 'RL', path: '/reinforcement-learning', storageKey: 'rlRoadmapProgress', content: rlContent, notes: 10, tone: 'orange', icon: '🎮', blurb: 'MDPs to PPO, and the road to RLHF.' },
];

export const TOTAL_NOTES = ROADMAPS.reduce((n, r) => n + r.notes, 0);

/**
 * Calibrated against the real corpus: 822 resources across the 11 tracks
 * = 8,220 XP available. The old curve topped out at 3,200 (39%), which was
 * fine at four tracks and meant maxing out with most of the app unwalked.
 * Top level now lands near 78% — reachable, but it has to be earned.
 * Re-check these if the track list changes much.
 */
export const LEVELS = [
  { xp: 0, name: 'Perceptron' },
  { xp: 600, name: 'Gradient Descender' },
  { xp: 1800, name: 'Backpropagator' },
  { xp: 3800, name: 'Transformer' },
  { xp: 6400, name: 'Superintelligence(ish)' },
];

const safeRead = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const todayStamp = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

const dayBefore = (stamp) => {
  const d = new Date(`${stamp}T12:00:00`);
  d.setDate(d.getDate() - 1);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

/* Count only resources that exist in the current content — stale
   localStorage keys from removed resources never inflate XP. */
const countDone = (content, progress) => {
  let done = 0;
  let total = 0;
  for (const [topic, items] of Object.entries(content)) {
    total += items.length;
    for (const item of items) {
      if (progress[`${topic}_${item.url}`] === true) done += 1;
    }
  }
  return { done, total };
};

export const computeStats = () => {
  const roadmaps = {};
  let completed = 0;
  for (const r of ROADMAPS) {
    const progress = safeRead(r.storageKey, {});
    const { done, total } = countDone(r.content, progress);
    roadmaps[r.slug] = {
      slug: r.slug,
      label: r.label,
      path: r.path,
      storageKey: r.storageKey,
      done,
      total,
      pct: total === 0 ? 0 : Math.round((done / total) * 100),
    };
    completed += done;
  }

  const xp = completed * XP_PER_RESOURCE;
  let levelIndex = 0;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (xp >= LEVELS[i].xp) levelIndex = i;
  }
  const nextLevel = LEVELS[levelIndex + 1] || null;
  const levelFloor = LEVELS[levelIndex].xp;
  const progressToNext = nextLevel
    ? Math.round(((xp - levelFloor) / (nextLevel.xp - levelFloor)) * 100)
    : 100;

  const log = safeRead(ACTIVITY_LOG_KEY, []);
  const days = new Set(Array.isArray(log) ? log : []);
  let streak = 0;
  let cursor = todayStamp();
  if (!days.has(cursor)) cursor = dayBefore(cursor); // streak survives until midnight
  while (days.has(cursor)) {
    streak += 1;
    cursor = dayBefore(cursor);
  }

  return {
    xp,
    completed,
    streak,
    level: {
      index: levelIndex,
      name: LEVELS[levelIndex].name,
      nextName: nextLevel ? nextLevel.name : null,
      nextAt: nextLevel ? nextLevel.xp : null,
      progressToNext,
    },
    roadmaps,
    /* Motivation badges only — nothing is ever actually gated. */
    unlocked: {
      prerequisites: true,
      machinelearning: true,
      deeplearning: (roadmaps.machinelearning?.pct ?? 0) >= 60,
      genai: (roadmaps.deeplearning?.pct ?? 0) >= 60,
    },
  };
};

const GamificationContext = createContext(null);

export const GamificationProvider = ({ children }) => {
  const [stats, setStats] = useState(() => computeStats());
  const [levelUp, setLevelUp] = useState(null); // { name } when a completion crosses a threshold

  const refresh = useCallback(() => {
    setStats((prev) => {
      const next = computeStats();
      if (next.level.index > prev.level.index) {
        setLevelUp({ name: next.level.name });
      }
      return next;
    });
  }, []);

  /* Called by roadmap views whenever progress changes; a completion
     stamps today into the activity log that powers streaks. */
  const notifyProgress = useCallback((completedSomething) => {
    if (completedSomething) {
      try {
        const log = safeRead(ACTIVITY_LOG_KEY, []);
        const today = todayStamp();
        if (!log.includes(today)) {
          log.push(today);
          localStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(log.slice(-ACTIVITY_LOG_MAX)));
        }
      } catch {
        /* private mode: streaks stay at zero, everything else works */
      }
    }
    refresh();
  }, [refresh]);

  const dismissLevelUp = useCallback(() => setLevelUp(null), []);

  useEffect(() => {
    // Pick up changes from other tabs
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [refresh]);

  const value = useMemo(
    () => ({ ...stats, levelUp, notifyProgress, dismissLevelUp, refresh }),
    [stats, levelUp, notifyProgress, dismissLevelUp, refresh]
  );

  return <GamificationContext.Provider value={value}>{children}</GamificationContext.Provider>;
};

export const useGamification = () => {
  const ctx = useContext(GamificationContext);
  if (!ctx) {
    throw new Error('useGamification must be used within a GamificationProvider');
  }
  return ctx;
};

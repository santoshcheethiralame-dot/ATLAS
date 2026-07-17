import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, BookOpen, CheckCircle, Circle, Calendar, BarChart3, ArrowRight, Share2, Satellite } from 'lucide-react';
import Navbar from './Navbar';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';
import Footer from './Footer';
import BrutalBackground from './BrutalBackground';
import useDarkMode from './useDarkMode';
import BackToTopButton from './BackToTopButton';
import ShareDialog from './ShareCard';
import { useGamification, ROADMAPS } from '../contexts/GamificationContext';
import { tone } from '../tones';
import { buildOrbitPayload, downloadOrbitPayload } from '../orbitExport';

// Animation variants — snappy fadeUp + stagger like HomePage
const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.3, ease: 'easeOut' },
  }),
};

const LearnerDashboard = () => {
  const [darkMode, baseToggleDarkMode] = useDarkMode();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [exportNote, setExportNote] = useState(null);
  /* Everything below derives from the gamification context, which reads the
     same localStorage the roadmaps write. This component used to keep its own
     roadmap list and re-count progress itself — that drifted to 4 of 11 tracks
     and quietly under-reported. One source of truth: ROADMAPS. */
  const { streak, level, roadmaps: gamifiedRoadmaps } = useGamification();

  const toggleDarkMode = () => {
    setIsTransitioning(true);
    baseToggleDarkMode();
    setTimeout(() => setIsTransitioning(false), 300);
  };

  // Track cards, in ROADMAPS order, with progress already counted by the context.
  const tracks = ROADMAPS.map((r) => ({ ...r, ...(gamifiedRoadmaps[r.slug] || { done: 0, total: 0, pct: 0 }) }));

  const stats = tracks.reduce(
    (acc, t) => ({ totalTopics: acc.totalTopics + t.total, completedTopics: acc.completedTopics + t.done }),
    { totalTopics: 0, completedTopics: 0 },
  );
  const percentComplete = stats.totalTopics === 0 ? 0 : Math.round((stats.completedTopics / stats.totalTopics) * 100);

  /* Recent activity. Progress keys are `${topic}_${url}` with boolean values;
     insertion order is the only ordering localStorage gives us, so "recent" is
     approximate — good enough for a nudge, not a log. */
  const recentActivity = useMemo(() => {
    const out = [];
    for (const r of ROADMAPS) {
      let parsed;
      try {
        parsed = JSON.parse(localStorage.getItem(r.storageKey) || '{}');
      } catch {
        continue;
      }
      for (const [key, done] of Object.entries(parsed)) {
        if (done === true) out.push({ roadmap: r.label, topic: key.split('_')[0], path: r.path });
      }
    }
    return out.slice(-5).reverse();
  }, []);

  // Share card data — overall totals from the gamification context
  const shareTotals = Object.values(gamifiedRoadmaps).reduce(
    (acc, r) => ({ done: acc.done + r.done, total: acc.total + r.total }),
    { done: 0, total: 0 }
  );
  const sharePct = shareTotals.total === 0 ? 0 : Math.round((shareTotals.done / shareTotals.total) * 100);
  const shareCard = {
    headline: "I'm learning AI.\nNo fluff.",
    pct: sharePct,
    done: shareTotals.done,
    total: shareTotals.total,
    streak,
    levelName: level.name,
  };

  // Summary stat tiles. `toneName` — not a raw fill — so the text stays legible
  // in both themes (see src/tones.js).
  const statCards = [
    { label: 'Total Resources', value: stats.totalTopics, icon: <BookOpen className="h-5 w-5" />, toneName: 'ink' },
    { label: 'Completed', value: stats.completedTopics, icon: <CheckCircle className="h-5 w-5" />, toneName: 'paper' },
    { label: 'Remaining', value: stats.totalTopics - stats.completedTopics, icon: <Circle className="h-5 w-5" />, toneName: 'yellow' },
  ];

  return (
    <>
      <Helmet>
        <title>Dashboard | ATLAS</title>
        <meta
          name="description"
          content="Progress across every ATLAS track, from DSA to AI safety."
        />
      </Helmet>

      <BrutalBackground />

      <div className="flex min-h-screen flex-col">
        <Navbar darkMode={darkMode} toggleDarkMode={toggleDarkMode} isTransitioning={isTransitioning} />

        <main className="mx-auto w-full max-w-7xl flex-grow px-4 pb-20 pt-10 sm:pt-14">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="mx-auto mb-12 max-w-2xl text-center"
          >
            <span className="brut-chip mb-4 bg-fill-yellow">
              <Trophy className="h-4 w-4" /> Your Progress
            </span>
            <h1 className="font-display text-4xl uppercase tracking-tight text-ink sm:text-5xl">
              Your Learning Dashboard
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-soft">
              Every track, and how far in you actually are.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button onClick={() => setShareOpen(true)} className="brut-btn brut-btn-yellow px-6 py-3 text-sm">
                <Share2 className="h-4 w-4" strokeWidth={3} /> Share my progress
              </button>
              <button
                onClick={() => {
                  const payload = buildOrbitPayload();
                  if (!payload.counts.items) {
                    setExportNote('Nothing to send yet — Orbit schedules reviews of what you’ve finished, and nothing is ticked off.');
                    return;
                  }
                  downloadOrbitPayload(payload);
                  setExportNote(`Exported ${payload.counts.items} items across ${payload.counts.subjects} subjects. Orbit can’t read it yet — see docs/ORBIT-BRIDGE.md.`);
                }}
                className="brut-btn brut-btn-surface px-6 py-3 text-sm"
                title="Export completed resources as study items for Orbit's SM-2 scheduler"
              >
                <Satellite className="h-4 w-4" strokeWidth={3} /> Export to Orbit
              </button>
            </div>
            {exportNote && (
              <p className="mx-auto mt-3 max-w-md font-mono text-xs text-faint">{exportNote}</p>
            )}
          </motion.div>

          {/* Overall Stats */}
          <motion.div
            variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
            initial="hidden"
            animate="visible"
            className="mb-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {statCards.map((card) => {
              const t = tone(card.toneName);
              return (
                <motion.div
                  key={card.label}
                  variants={fadeUp}
                  className="border-[3px] border-ink p-6 shadow-brut"
                  style={{ background: t.bg, color: t.fg }}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider" style={{ color: t.sub }}>
                      {card.label}
                    </span>
                    <span
                      className="grid h-11 w-11 place-items-center border-[3px]"
                      style={{ borderColor: t.fg, color: t.fg }}
                    >
                      {card.icon}
                    </span>
                  </div>
                  <div className="font-display text-4xl" style={{ color: t.fg }}>{card.value}</div>
                </motion.div>
              );
            })}

            {/* Overall progress — the loud tile */}
            <motion.div
              variants={fadeUp}
              className="rotate-[-0.5deg] border-[3px] border-[#0a0a0a] bg-orange-500 p-6 shadow-brut"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0a0a0a]">
                  <BarChart3 className="h-4 w-4" /> Overall Progress
                </span>
              </div>
              <div className="font-display text-4xl text-[#0a0a0a]">{percentComplete}%</div>
              <div className="mt-3 h-3 border-2 border-[#0a0a0a] bg-white">
                <div
                  className="h-full bg-[#0a0a0a]"
                  style={{ width: `${percentComplete}%`, transition: 'width 0.5s cubic-bezier(0.22,1,0.36,1)' }}
                />
              </div>
            </motion.div>
          </motion.div>

          {/* Roadmap Progress Cards */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.3, ease: 'easeOut' }}
            className="mb-12"
          >
            <h2 className="mb-6 font-display text-2xl uppercase text-ink">
              Progress by Roadmap
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {tracks.map((track, index) => {
                const t = tone(track.tone);
                return (
                  <motion.div
                    key={track.slug}
                    custom={index}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    className="brut-hover border-[3px] border-ink p-6 shadow-brut"
                    style={{ background: t.bg, color: t.fg }}
                  >
                    <div className="mb-4 flex items-center gap-3">
                      <span
                        className="grid h-12 w-12 shrink-0 place-items-center border-[3px] border-[#0a0a0a] text-2xl shadow-brut-sm"
                        style={{ background: t.badge }}
                      >
                        {track.icon}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg uppercase" style={{ color: t.fg }}>
                          {track.label}
                        </h3>
                        <p className="font-mono text-xs font-bold" style={{ color: t.sub }}>
                          {track.done} of {track.total} resources
                          {track.notes > 0 && ` · ${track.notes} notes`}
                        </p>
                      </div>
                    </div>

                    {/* Progress bar — reads against this card's fill */}
                    <div className="mb-3 h-4 w-full border-[3px]" style={{ borderColor: t.fg }}>
                      <div
                        className="h-full transition-[width] duration-500"
                        style={{ width: `${track.pct}%`, background: t.fg }}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold" style={{ color: t.sub }}>
                        {track.pct}% complete
                      </span>
                      <Link
                        to={track.path}
                        className="group inline-flex items-center gap-1.5 text-sm font-bold uppercase"
                        style={{ color: t.fg }}
                      >
                        {track.done > 0 ? 'Continue' : 'Start'}
                        <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" strokeWidth={3} />
                      </Link>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>

          {/* Recent Activity */}
          {recentActivity.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.3, ease: 'easeOut' }}
              className="brut-card p-6 sm:p-8"
            >
              <div className="mb-6 flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center border-[3px] border-[#0a0a0a] bg-orange-500 text-[#0a0a0a] shadow-brut-sm">
                  <Calendar className="h-5 w-5" />
                </span>
                <h2 className="font-display text-2xl uppercase text-ink">
                  Recent Activity
                </h2>
              </div>
              <div className="space-y-3">
                {recentActivity.map((activity, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between border-2 border-ink bg-surface-soft p-4 transition-colors duration-150 hover:bg-surface"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 shrink-0 text-ink" strokeWidth={3} />
                      <div className="min-w-0">
                        <p className="font-bold text-ink">
                          {activity.topic}
                        </p>
                        <p className="font-mono text-xs text-faint">
                          {activity.roadmap}
                        </p>
                      </div>
                    </div>
                    <span className="brut-chip bg-fill-paper">
                      Completed
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Empty State */}
          {stats.totalTopics === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.3, ease: 'easeOut' }}
              className="brut-card px-6 py-16 text-center"
            >
              <span className="mx-auto mb-5 grid h-16 w-16 place-items-center border-[3px] border-[#0a0a0a] bg-orange-500 text-[#0a0a0a] shadow-brut-sm">
                <BookOpen className="h-8 w-8" />
              </span>
              <h3 className="mb-2 font-display text-xl uppercase text-ink">
                Start Your Learning Journey
              </h3>
              <p className="mb-6 text-soft">
                Begin exploring roadmaps to track your progress.
              </p>
              <Link
                to="/"
                className="brut-btn px-6 py-3 text-[15px]"
              >
                Explore Roadmaps <ArrowRight className="h-4 w-4" strokeWidth={3} />
              </Link>
            </motion.div>
          )}
        </main>

        <Footer darkMode={darkMode} />
      </div>

      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} card={shareCard} />
      <BackToTopButton />
    </>
  );
};

export default LearnerDashboard;

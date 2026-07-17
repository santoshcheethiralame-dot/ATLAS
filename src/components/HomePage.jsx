import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Zap, Flame, BookOpen } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import BrutalBackground from './BrutalBackground';
import BackToTopButton from './BackToTopButton';
import useDarkMode from './useDarkMode';
import { useGamification } from '../contexts/GamificationContext';

/* The tracks, in the order they're meant to be walked.
   `notes` = how many detailed notes that track has (null = links only). */
const TRACKS = [
  {
    path: '/dsa', name: 'DSA Patterns', icon: '⚔️', notes: 13,
    blurb: 'Seventeen patterns. Read once, then go drill.',
    fill: 'var(--pastel-pink)',
  },
  {
    path: '/foundations', name: 'Engineering Foundations', icon: '🐧', notes: 10,
    blurb: 'Linux, shell, Git, networking, SQL, debugging.',
    fill: 'var(--pastel-mint)',
  },
  {
    path: '/prerequisites', name: 'Prerequisites', icon: '📐', notes: null,
    blurb: 'The maths and Python everything else assumes.',
    fill: 'var(--pastel-mint)',
  },
  {
    path: '/machinelearning', name: 'Machine Learning', icon: '📊', notes: 9,
    blurb: 'Regression to ensembles. The foundation.',
    fill: 'var(--pastel-blue)',
  },
  {
    path: '/deeplearning', name: 'Deep Learning', icon: '🧠', notes: 8,
    blurb: 'Neural nets, CNNs, RNNs, Transformers.',
    fill: 'var(--pastel-pink)',
  },
  {
    path: '/genai', name: 'Generative AI', icon: '✨', notes: 12,
    blurb: 'LLMs, prompting, RAG, fine-tuning, agents.',
    fill: 'var(--pastel-yellow)',
  },
  {
    path: '/mlops', name: 'MLOps', icon: '🚀', notes: 10,
    blurb: 'Getting models out of notebooks and into production.',
    fill: 'var(--pastel-mint)',
  },
  {
    path: '/ai-safety', name: 'AI Safety', icon: '🛡️', notes: 10,
    blurb: 'Interpretability, alignment, evals, introspection.',
    fill: 'var(--pastel-blue)',
  },
  {
    path: '/system-design', name: 'System Design', icon: '🏗️', notes: 10,
    blurb: 'Scale, failure, distributed systems, the interview.',
    fill: 'var(--pastel-blue)',
  },
  {
    path: '/ml-system-design', name: 'ML System Design', icon: '🎯', notes: 9,
    blurb: 'The ML flavour: retrieval, ranking, features.',
    fill: 'var(--pastel-yellow)',
  },
  {
    path: '/reinforcement-learning', name: 'Reinforcement Learning', icon: '🎮', notes: 10,
    blurb: 'MDPs to PPO, and the road to RLHF.',
    fill: 'var(--pastel-pink)',
  },
];

const TOTAL_NOTES = TRACKS.reduce((n, t) => n + (t.notes || 0), 0);

const HomePage = () => {
  const [darkMode, toggleDarkMode] = useDarkMode();
  const { xp, streak, level } = useGamification();

  return (
    <>
      <Helmet>
        <title>ATLAS — Personal ML Study Roadmaps</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <BrutalBackground />

      <div className="flex min-h-screen flex-col">
        <Navbar darkMode={darkMode} toggleDarkMode={toggleDarkMode} />

        <main className="mx-auto w-full max-w-7xl flex-grow px-4 pb-20 pt-12 sm:pt-16">
          {/* Hero */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="mx-auto mb-12 max-w-3xl text-center"
          >
            <span className="brut-chip mb-5 bg-acid text-[#0a0a0a]">Personal study map</span>
            <h1 className="font-display text-4xl uppercase leading-none tracking-tight text-ink sm:text-6xl">
              ATLAS
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-soft">
              Eleven tracks, from DSA and Linux up to AI safety — curated resources with{' '}
              <span className="font-bold text-ink">{TOTAL_NOTES} detailed notes</span> written into them.
            </p>

            <div className="mt-6 flex items-center justify-center gap-2">
              <span className="brut-chip bg-pastel-yellow">
                <Zap size={12} strokeWidth={3} /> {xp} XP
              </span>
              {streak > 0 && (
                <span className="brut-chip bg-pastel-pink">
                  <Flame size={12} strokeWidth={3} /> {streak}-day streak
                </span>
              )}
              <span className="brut-chip bg-surface">{level.name}</span>
            </div>
          </motion.div>

          {/* Tracks */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TRACKS.map((t, i) => (
              <motion.div
                key={t.path}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
              >
                <Link
                  to={t.path}
                  className={`group relative flex h-full flex-col border-[3px] border-ink p-5 shadow-brut-sm transition-transform duration-150 hover:-translate-y-1 hover:shadow-brut ${
                    i % 2 === 0 ? 'rotate-[-0.5deg]' : 'rotate-[0.5deg]'
                  }`}
                  style={{ background: t.fill }}
                >
                  <span className="text-3xl leading-none">{t.icon}</span>
                  <h2 className="mt-3 font-display text-lg uppercase leading-tight text-ink">{t.name}</h2>
                  <p className="mt-1.5 flex-grow text-sm text-soft">{t.blurb}</p>
                  <div className="mt-4 flex items-center justify-between">
                    {t.notes ? (
                      <span className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-ink">
                        <BookOpen size={12} strokeWidth={3} /> {t.notes} notes
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] font-bold uppercase text-soft">links only</span>
                    )}
                    <ArrowRight className="h-4 w-4 text-ink transition-transform group-hover:translate-x-1" strokeWidth={3} />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          {/* Quick links */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
            <Link to="/dashboard" className="brut-btn px-5 py-3 text-sm">Dashboard</Link>
            <Link to="/researchpapers" className="brut-btn brut-btn-surface px-5 py-3 text-sm">Research Papers</Link>
            <Link to="/bookmarks" className="brut-btn brut-btn-surface px-5 py-3 text-sm">Bookmarks</Link>
            <Link to="/search" className="brut-btn brut-btn-surface px-5 py-3 text-sm">Search</Link>
          </div>
        </main>

        <Footer darkMode={darkMode} />
      </div>

      <BackToTopButton />
    </>
  );
};

export default HomePage;

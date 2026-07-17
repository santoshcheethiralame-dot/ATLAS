import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Zap, Flame, BookOpen, Search, Bookmark, FileText, Command } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import BrutalBackground from './BrutalBackground';
import BackToTopButton from './BackToTopButton';
import useDarkMode from './useDarkMode';
import { useGamification, ROADMAPS, TOTAL_NOTES } from '../contexts/GamificationContext';
import { tone } from '../tones';

const openPalette = () => window.dispatchEvent(new Event('atlas:open-palette'));

/* One track card. Everything on a solid fill takes its colours from the tone —
   see src/tones.js for why text-ink would be a bug here. */
const TrackCard = ({ track, progress, index }) => {
  const t = tone(track.tone);
  const pct = progress?.pct ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.25 }}
    >
      <Link
        to={track.path}
        className="brut-hover group flex h-full flex-col border-[3px] border-ink p-5 shadow-brut-sm"
        style={{ background: t.bg, color: t.fg }}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-3xl leading-none">{track.icon}</span>
          {pct > 0 && (
            <span
              className="border-2 px-1.5 py-0.5 font-mono text-[10px] font-bold"
              style={{ borderColor: t.fg, color: t.fg }}
            >
              {pct}%
            </span>
          )}
        </div>

        <h2 className="mt-3 font-display text-lg uppercase leading-tight" style={{ color: t.fg }}>
          {track.label}
        </h2>
        <p className="mt-1.5 flex-grow text-sm leading-snug" style={{ color: t.sub }}>
          {track.blurb}
        </p>

        {/* Progress rail — always present so the cards align on a grid */}
        <div className="mt-4 h-1.5 border-2" style={{ borderColor: t.fg }}>
          <div
            className="h-full transition-[width] duration-500"
            style={{ width: `${pct}%`, background: t.fg }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span
            className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase"
            style={{ color: t.sub }}
          >
            {track.notes > 0 ? (
              <>
                <BookOpen size={12} strokeWidth={3} /> {track.notes} notes
              </>
            ) : (
              'links only'
            )}
          </span>
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            strokeWidth={3}
            style={{ color: t.fg }}
          />
        </div>
      </Link>
    </motion.div>
  );
};

const HomePage = () => {
  const [darkMode, toggleDarkMode] = useDarkMode();
  const { xp, streak, level, roadmaps } = useGamification();

  const totals = Object.values(roadmaps).reduce(
    (acc, r) => ({ done: acc.done + r.done, total: acc.total + r.total }),
    { done: 0, total: 0 },
  );
  const pct = totals.total === 0 ? 0 : Math.round((totals.done / totals.total) * 100);

  /* Where to send him next: the least-finished track he's actually started.
     Nothing started → the first track, which is DSA by design. */
  const started = Object.values(roadmaps).filter((r) => r.done > 0);
  const resume = started.length
    ? started.reduce((a, b) => (a.pct <= b.pct ? a : b))
    : roadmaps[ROADMAPS[0].slug];

  return (
    <>
      <Helmet>
        <title>ATLAS — Personal Study Map</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <BrutalBackground />

      <div className="flex min-h-screen flex-col">
        <Navbar darkMode={darkMode} toggleDarkMode={toggleDarkMode} />

        <main className="mx-auto w-full max-w-7xl flex-grow px-4 pb-20 pt-10 sm:pt-14">
          {/* ---- Hero ---------------------------------------------------- */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="mb-10"
          >
            <span className="brut-chip mb-5 bg-orange-500 text-[#0a0a0a]">Personal study map</span>

            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <h1 className="font-display text-5xl uppercase leading-[0.95] tracking-tight text-ink sm:text-7xl">
                  ATLAS
                </h1>
                <p className="mt-5 max-w-xl text-lg leading-snug text-soft">
                  {ROADMAPS.length} tracks, from DSA and Linux up to AI safety — curated resources with{' '}
                  <span className="font-bold text-ink">{TOTAL_NOTES} detailed notes</span> written into them.
                </p>
              </div>

              {/* Status panel — the numbers that should make him open a track */}
              <div className="brut-card shrink-0 p-5 lg:w-[19rem]">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-faint">
                    Overall
                  </span>
                  <span className="font-display text-3xl text-ink">{pct}%</span>
                </div>

                <div className="brut-progress mt-3">
                  <div data-full={pct === 100} style={{ width: `${pct}%`, background: 'var(--orange)' }} />
                </div>

                <p className="mt-2 font-mono text-[11px] font-bold uppercase text-faint">
                  {totals.done} / {totals.total} resources
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t-[3px] border-ink pt-4">
                  <span className="brut-chip bg-fill-yellow text-[#0a0a0a]">
                    <Zap size={12} strokeWidth={3} /> {xp} XP
                  </span>
                  {streak > 0 && (
                    <span className="brut-chip bg-fill-orange text-[#0a0a0a]">
                      <Flame size={12} strokeWidth={3} /> {streak}d
                    </span>
                  )}
                  <span className="brut-chip bg-surface">{level.name}</span>
                </div>
              </div>
            </div>

            {/* Resume — one obvious next action */}
            {resume && (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={resume.path} className="brut-btn px-6 py-3 text-sm">
                  {resume.done > 0 ? 'Resume' : 'Start'}: {resume.label}
                  <ArrowRight size={16} strokeWidth={3} />
                </Link>
                <button onClick={openPalette} className="brut-btn brut-btn-surface px-4 py-3 text-sm">
                  <Command size={14} strokeWidth={3} /> Jump to anything
                </button>
              </div>
            )}
          </motion.div>

          {/* ---- Tracks -------------------------------------------------- */}
          <h2 className="mb-4 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-faint">
            Tracks · in the order they&rsquo;re meant to be walked
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ROADMAPS.map((track, i) => (
              <TrackCard key={track.slug} track={track} progress={roadmaps[track.slug]} index={i} />
            ))}
          </div>

          {/* ---- Elsewhere ----------------------------------------------- */}
          <h2 className="mb-4 mt-14 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-faint">
            Elsewhere
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { to: '/dashboard', label: 'Dashboard', icon: Zap },
              { to: '/researchpapers', label: 'Papers', icon: FileText },
              { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
              { to: '/search', label: 'Search', icon: Search },
            ].map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="brut-hover flex items-center gap-2 border-[3px] border-ink bg-surface px-4 py-3 text-sm font-bold uppercase tracking-wide text-ink shadow-brut-sm"
              >
                <Icon size={15} strokeWidth={3} /> {label}
              </Link>
            ))}
          </div>
        </main>

        <Footer darkMode={darkMode} />
      </div>

      <BackToTopButton />
    </>
  );
};

export default HomePage;

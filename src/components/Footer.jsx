import { Compass, BookCopy, FlaskConical, Waypoints } from 'lucide-react';
import { Link } from 'react-router-dom';

const SECTIONS = [
  {
    title: 'Foundations',
    icon: <Compass className="h-4 w-4" />,
    links: [
      { text: 'Prerequisites', href: '/prerequisites' },
      { text: 'Machine Learning', href: '/machinelearning' },
      { text: 'Deep Learning', href: '/deeplearning' },
    ],
  },
  {
    title: 'Applied',
    icon: <BookCopy className="h-4 w-4" />,
    links: [
      { text: 'Generative AI', href: '/genai' },
      { text: 'MLOps', href: '/mlops' },
      { text: 'ML System Design', href: '/ml-system-design' },
    ],
  },
  {
    title: 'Deeper',
    icon: <FlaskConical className="h-4 w-4" />,
    links: [
      { text: 'AI Safety', href: '/ai-safety' },
      { text: 'Reinforcement Learning', href: '/reinforcement-learning' },
      { text: 'Research Papers', href: '/researchpapers' },
    ],
  },
];

const Footer = () => (
  <footer className="relative mt-auto border-t-[3px] border-ink bg-surface-soft">
    <div className="relative mx-auto max-w-7xl px-5 py-14 lg:px-8">
      <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
        {/* Brand */}
        <div className="col-span-2">
          <Link to="/" className="group inline-flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center border-[3px] border-[#0a0a0a] bg-orange-500 text-[#0a0a0a] shadow-brut-sm">
              <Waypoints className="h-5 w-5" strokeWidth={2.6} />
            </span>
            <span className="font-display text-xl text-ink">ATLAS</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-soft">
            A personal map of machine learning — curated resources and detailed notes across eight tracks,
            from the maths up to AI safety.
          </p>
        </div>

        {/* Sections */}
        {SECTIONS.map((section, i) => (
          <div key={i}>
            <div className="flex items-center gap-2 text-ink">
              {section.icon}
              <h3 className="font-mono text-xs font-bold uppercase tracking-widest">{section.title}</h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {section.links.map((link, j) => (
                <li key={j}>
                  <Link to={link.href} className="text-sm text-soft transition-colors duration-200 hover:text-ink">
                    {link.text}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t-2 border-ink pt-7 text-center font-mono text-xs text-faint sm:flex-row sm:text-left">
        <span>ATLAS · a personal study app</span>
        {/* Upstream attribution — the fork is MIT licensed and the notice stays. */}
        <span>
          Forked from{' '}
          <a
            href="https://github.com/anshaneja5/mldl.study"
            target="_blank"
            rel="noopener noreferrer"
            className="underline transition-colors hover:text-ink"
          >
            mldl.study
          </a>{' '}
          (MIT)
        </span>
      </div>
    </div>
  </footer>
);

export default Footer;

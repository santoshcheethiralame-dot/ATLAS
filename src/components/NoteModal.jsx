import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, BookOpen } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Full-screen reader that renders a topic's detailed markdown note (with GFM
// tables and KaTeX math). Opened from the resource modal's "Notes" button.
const NoteModal = ({ title, markdown, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />

      <motion.div
        className="brut-card-lg relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden"
        initial={{ opacity: 0, scale: 1.03, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.34, 1.56, 0.64, 1] }}
      >
        <div className="brut-titlebar shrink-0">
          <span className="flex items-center gap-2 truncate">
            <BookOpen size={15} /> notes/{title.toLowerCase().replace(/\s+/g, '-')}
          </span>
          <button onClick={onClose} aria-label="Close notes" className="shrink-0 hover:text-orange-500">
            <X size={16} />
          </button>
        </div>

        <div className="note-prose flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {markdown}
          </ReactMarkdown>
        </div>

        <div className="shrink-0 border-t-[3px] border-ink p-3">
          <button onClick={onClose} className="brut-btn w-full py-2.5 text-sm">
            Close notes
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default NoteModal;

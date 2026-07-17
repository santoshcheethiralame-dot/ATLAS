import { useState, useEffect } from 'react';
import { syncCanvasBg } from '../theme';

const useDarkMode = () => {
  // Dark is the default — Orbit's canvas is ink, and ATLAS matches it. Only an
  // explicit saved preference opts into light. This must agree with the
  // pre-paint script in index.html or the first frame flashes the wrong theme.
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return true;
    const savedMode = window.localStorage.getItem('darkMode');
    return savedMode === null ? true : savedMode === 'true';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    // The pre-paint inline style beats the stylesheet, so keep it in step.
    syncCanvasBg();
  }, [darkMode]);

  // Persist only on a real toggle. Writing on mount would turn the dark
  // default into a stored preference the user never actually chose.
  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('darkMode', String(next));
      return next;
    });
  };

  return [darkMode, toggleDarkMode];
};

export default useDarkMode;
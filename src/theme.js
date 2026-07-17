// Single source of truth for the <html> canvas background color.
//
// The pre-paint boot script in index.html sets an inline background-color
// (which wins over the stylesheet, avoiding a flash of the wrong color).
// useDarkMode calls syncCanvasBg() after toggling the `dark` class so the
// inline style always matches whichever classes are currently on <html>.

// Mirrors --bg in index.css. Keep the three in sync: here, the :root/.dark
// blocks in index.css, and the pre-paint script in index.html.
export const CANVAS = { light: '#f7f5ef', dark: '#0a0a0a' };

export function syncCanvasBg() {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  el.style.backgroundColor = el.classList.contains('dark') ? CANVAS.dark : CANVAS.light;
}

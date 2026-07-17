// Single source of truth for the <html> canvas background color.
//
// The pre-paint boot script in index.html sets an inline background-color
// (which wins over the stylesheet, avoiding a flash of the wrong color).
// useDarkMode calls syncCanvasBg() after toggling the `dark` class so the
// inline style always matches whichever classes are currently on <html>.

export const CANVAS = { light: '#fff4e0', dark: '#0d0d0d' };

export function syncCanvasBg() {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  el.style.backgroundColor = el.classList.contains('dark') ? CANVAS.dark : CANVAS.light;
}

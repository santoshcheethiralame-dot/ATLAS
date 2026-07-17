/**
 * Solid card tones (Orbit 4.0 "solid accent cards").
 *
 * ⚠️ Never put `text-ink` / `text-soft` on a filled card. The --fill-* values
 * are FIXED hexes while --ink FLIPS with the theme, so `text-ink` renders
 * invisible in exactly one of the two themes:
 *   fill-paper + text-ink → white on white (dark mode)
 *   fill-ink   + text-ink → black on black (light mode)
 *
 * A tone pairs a fill with foregrounds that are correct in BOTH themes. That
 * works because each fill stays on one side of the light/dark line: paper is
 * always light, ink is always dark, and orange/yellow never move at all.
 *
 * Contrast (AA needs 4.5:1 for body text):
 *   ink on orange  6.4:1 · ink on yellow 13.9:1
 *   ink on paper  19.8:1 · paper on ink  18.2:1
 * White on orange is 2.9:1 and fails — brand fills always take ink text.
 *
 * ⚠️ `sub` is semi-transparent, so it COMPOSITES onto the fill and its real
 * contrast is lower than the raw colour suggests. Orange is the tight one:
 * at 0.72 alpha the blurb lands at 4.35:1 and fails AA. Measure the blended
 * result, not the token, before lowering any of these.
 */
export const TONES = {
  orange: {
    bg: 'var(--fill-orange)',
    fg: '#0a0a0a',
    sub: 'rgba(10, 10, 10, 0.82)', // 5.1:1 blended — 0.72 would be 4.35:1 (fails)
    badge: '#ffd60a', // yellow reads against orange
    bar: '#0a0a0a',
  },
  yellow: {
    bg: 'var(--fill-yellow)',
    fg: '#0a0a0a',
    sub: 'rgba(10, 10, 10, 0.72)',
    badge: '#ff5a1f',
    bar: '#0a0a0a',
  },
  paper: {
    bg: 'var(--fill-paper)',
    fg: '#0a0a0a',
    sub: 'rgba(10, 10, 10, 0.62)',
    badge: '#ff5a1f',
    bar: '#ff5a1f',
  },
  ink: {
    bg: 'var(--fill-ink)',
    fg: '#f7f5ef',
    sub: 'rgba(247, 245, 239, 0.66)',
    badge: '#ff5a1f',
    bar: '#ff5a1f',
  },
};

export const tone = (name) => TONES[name] || TONES.paper;

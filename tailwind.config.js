/** @type {import('tailwindcss').Config} */
// ATLAS runs the Orbit 4.0 design system: flat, high-contrast brutalism in
// black / orange / yellow / paper. Archivo display, Inter body, JetBrains Mono
// for labels and numerics. Tokens mirror orbitv2/tailwind.config.cjs so the two
// apps (and CRUX) read as one suite — keep them in sync when Orbit moves.
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Archivo', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        // Theme-adaptive (resolve via CSS custom properties in index.css)
        ink: 'var(--ink)',
        surface: 'var(--surface)',
        'surface-soft': 'var(--surface-soft)',
        canvas: 'var(--bg)',

        // Orbit brand — fixed across themes. Always paired with ink borders/text.
        orange: {
          200: '#FFB088',
          300: '#FF9460',
          400: '#FF7A3C',
          500: '#FF5A1F', // brand
          600: '#E8480E',
          700: '#C23A0B',
        },
        yellow: {
          200: '#FFEC8A',
          300: '#FFE14D',
          400: '#FFD60A', // brand
          500: '#EFC400',
          600: '#D9B400',
        },
        paper: '#F7F5EF',
        mute: '#9A9AA2',

        // Solid card fills (theme-adaptive; see --fill-* in index.css)
        'fill-orange': 'var(--fill-orange)',
        'fill-yellow': 'var(--fill-yellow)',
        'fill-paper': 'var(--fill-paper)',
        'fill-ink': 'var(--fill-ink)',
      },
      boxShadow: {
        brut: '6px 6px 0 0 var(--shadow-color)',
        'brut-sm': '4px 4px 0 0 var(--shadow-color)',
        'brut-lg': '10px 10px 0 0 var(--shadow-color)',
        'brut-xl': '14px 14px 0 0 var(--shadow-color)',
      },
      keyframes: {
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        wobble: {
          '0%,100%': { transform: 'rotate(6deg)' },
          '50%': { transform: 'rotate(12deg)' },
        },
        'stamp-in': {
          '0%': { opacity: '0', transform: 'scale(1.4) rotate(-4deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(0deg)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        blink: { '50%': { opacity: '0' } },
      },
      animation: {
        marquee: 'marquee 26s linear infinite',
        wobble: 'wobble 4.5s ease-in-out infinite',
        'stamp-in': 'stamp-in 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'fade-up': 'fade-up 0.5s ease-out both',
        'scale-in': 'scale-in 0.3s ease-out both',
        blink: 'blink 1s steps(1) infinite',
      },
    },
  },
  plugins: [],
};

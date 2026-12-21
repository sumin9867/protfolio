/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Framer breakpoints: Desktop >=1280, Tablet 810-1279, Mobile <=809
    screens: {
      sm: '481px',
      md: '810px',
      lg: '1280px',
    },
    extend: {
      colors: {
        // Theme-aware: values live in CSS variables (index.css) and swap in dark mode.
        cream: 'rgb(var(--c-cream) / <alpha-value>)',   // page background
        ink: 'rgb(var(--c-ink) / <alpha-value>)',       // primary text
        forest: 'rgb(var(--c-forest) / <alpha-value>)', // accent
        muted: 'rgb(var(--c-muted) / <alpha-value>)',   // secondary text
        line: 'rgb(var(--c-ink) / 0.1)',
        // Fixed colours that never flip (the footer stays dark in both themes).
        night: '#111111',
        paper: '#faf7f3',
      },
      fontFamily: {
        sans: ['Inter', 'Inter Placeholder', 'sans-serif'],
      },
      letterSpacing: {
        tightest: '-0.04em',
        tighter: '-0.02em',
      },
      maxWidth: {
        container: '1200px',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
}

import { useEffect, useState } from 'react'

const KEY = 'theme'
const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

function readOverride(): 'light' | 'dark' | null {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function writeOverride(value: 'light' | 'dark' | null) {
  try {
    if (value) localStorage.setItem(KEY, value)
    else localStorage.removeItem(KEY)
  } catch {
    /* private mode: just don't remember it */
  }
}

/** Apply a theme to <html>, cross-fading colours when `animate` is set. */
function applyTheme(dark: boolean, animate: boolean) {
  const root = document.documentElement
  if (animate) {
    root.classList.add('theme-transition')
    window.setTimeout(() => root.classList.remove('theme-transition'), 450)
  }
  root.classList.toggle('dark', dark)
}

/**
 * Sun/moon switch. By default the site follows the system theme, live: switch your OS to
 * dark and the page follows. Pressing the button overrides it; pressing it back to the
 * system's theme drops the override, so the site follows the system again.
 */
export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  // Follow system changes while the visitor hasn't picked a theme themselves.
  useEffect(() => {
    const query = systemQuery()
    const onChange = (e: MediaQueryListEvent) => {
      if (readOverride()) return
      applyTheme(e.matches, true)
      setDark(e.matches)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const toggle = () => {
    const next = !dark
    applyTheme(next, true)
    // Choosing the same theme as the system means "follow the system" again.
    writeOverride(next === systemQuery().matches ? null : next ? 'dark' : 'light')
    setDark(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="v2-theme"
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={dark}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {/* The sun's rays fold away and a bite turns the disc into a moon */}
        <mask id="theme-moon">
          <rect width="24" height="24" fill="#fff" />
          <circle className="v2-theme-bite" cx="17" cy="7" r="6" fill="#000" />
        </mask>
        <circle className="v2-theme-disc" cx="12" cy="12" r="5" fill="currentColor" mask="url(#theme-moon)" />
        <g className="v2-theme-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M4.6 19.4L6 18M18 6l1.4-1.4" />
        </g>
      </svg>
    </button>
  )
}

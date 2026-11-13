import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PRELOAD_ATTR, ROOT_ATTR, startSwarm, type SwarmRun } from './engine'
import { sfx } from './sound'
import './swarm.css'

export interface SwarmRebuildProps {
  /** How many cursors build the page (1–12). Default 6. */
  cursorCount?: number
  /** Speed multiplier — 1 is default, 2 is twice as fast, 0.5 half. */
  speed?: number
  /** Run once automatically on page load. Skipped for prefers-reduced-motion. */
  autoRun?: boolean
  /** Delay before the auto-run scan (ms), giving entrance animations time to settle. */
  autoRunDelay?: number
  /** Show name badges next to cursors. */
  showNames?: boolean
  /**
   * Hide the whole page and build each part as it scrolls into view
   * (default). When false, only the visible viewport is rebuilt.
   */
  buildOnScroll?: boolean
  /** Play build sounds (cracks, typing ticks) and show a mute toggle. */
  sound?: boolean
  /** Show the floating "Rebuild Page" button. */
  showTrigger?: boolean
  /** Enable the Alt/Option + Shift + R keyboard shortcut. */
  shortcut?: boolean
}

const MUTE_KEY = 'swarm-rebuild-muted'
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

function isEditable(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Rebuilds the page element-by-element with a swarm of animated
 * multiplayer-style cursors: text is typed in, everything else is dragged
 * into place. Drop it anywhere in the tree — it portals a fixed,
 * click-through overlay to <body>.
 *
 * Elements can opt out with `data-swarm-ignore`, or be forced to build as
 * one unit with `data-swarm-item`.
 */
export function SwarmRebuild({
  cursorCount = 6,
  speed = 1,
  autoRun = false,
  autoRunDelay = 900,
  showNames = true,
  buildOnScroll = true,
  sound = true,
  showTrigger = true,
  shortcut = true,
}: SwarmRebuildProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const runRef = useRef<SwarmRun | null>(null)
  const [running, setRunning] = useState(false)
  const [muted, setMuted] = useState(readMuted)

  sfx.enabled = sound && !muted

  // Keep latest options without re-creating `run`.
  const optsRef = useRef({ cursorCount, speed, showNames, scroll: buildOnScroll })
  optsRef.current = { cursorCount, speed, showNames, scroll: buildOnScroll }

  const run = useCallback(() => {
    sfx.unlock() // called from a click/keydown, so the browser allows audio
    runRef.current?.stop()
    if (!stageRef.current) return
    setRunning(true)
    runRef.current = startSwarm(stageRef.current, {
      ...optsRef.current,
      onDone: () => {
        runRef.current = null
        setRunning(false)
      },
    })
  }, [])

  // Stop + restore the page on unmount.
  useEffect(() => () => runRef.current?.stop(), [])

  // Audio needs a user gesture; unlock on the first interaction anywhere
  // (matters for autoRun, which starts without one).
  useEffect(() => {
    if (!sound) return
    const unlock = () => sfx.unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [sound])

  useEffect(() => {
    if (!shortcut) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyR' && !e.repeat && !isEditable(e.target)) {
        e.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shortcut, run])

  useEffect(() => {
    if (!autoRun || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    document.body.setAttribute(PRELOAD_ATTR, '')
    const t = window.setTimeout(run, autoRunDelay)
    return () => {
      window.clearTimeout(t)
      document.body.removeAttribute(PRELOAD_ATTR)
    }
    // Intentionally once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    if (!next) sfx.unlock()
    try {
      localStorage.setItem(MUTE_KEY, next ? '1' : '0')
    } catch {
      /* storage unavailable — preference just won't persist */
    }
  }

  const keys = isMac ? '⌥⇧R' : 'Alt+Shift+R'

  return createPortal(
    <div className="swarm-root" {...{ [ROOT_ATTR]: '' }}>
      <div className="swarm-stage" ref={stageRef} aria-hidden="true" />
      {(showTrigger || sound) && (
        <div className="swarm-controls">
          {sound && (
            <button
              type="button"
              className="swarm-mute"
              onClick={toggleMute}
              aria-pressed={muted}
              aria-label={muted ? 'Unmute build sounds' : 'Mute build sounds'}
              title={muted ? 'Unmute build sounds' : 'Mute build sounds'}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H2v6h4l5 4V5z" fill="currentColor" />
                {muted ? (
                  <path d="m22 9-6 6M16 9l6 6" />
                ) : (
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
                )}
              </svg>
            </button>
          )}
          {showTrigger && (
            <button
              type="button"
              className="swarm-trigger"
              onClick={run}
              data-running={running ? '' : undefined}
              title={`Rebuild Page (${keys})`}
            >
              <span className="swarm-dot" aria-hidden="true" />
              {running ? 'Rebuilding…' : 'Rebuild Page'}
              {shortcut && <kbd>{keys}</kbd>}
            </button>
          )}
        </div>
      )}
    </div>,
    document.body,
  )
}

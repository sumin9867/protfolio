import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { PRELOAD_ATTR, ROOT_ATTR, agentAt, startSwarm, type SwarmRun } from './engine'
import { sfx } from './sound'
import './swarm.css'

export interface SwarmRebuildProps {
  /** How many cursors build the page (1–64). Default 30. */
  cursorCount?: number
  /** Speed multiplier — 1 is default, 2 is twice as fast, 0.5 half. */
  speed?: number
  /** Run once automatically on page load. Skipped for prefers-reduced-motion. */
  autoRun?: boolean
  /** Delay before the auto-run scan (ms), giving entrance animations time to settle. */
  autoRunDelay?: number
  /** Show name badges on the first few cursors. */
  showNames?: boolean
  /**
   * Hide the whole page and build each part as it scrolls into view
   * (default). When false, only the visible viewport is rebuilt.
   */
  buildOnScroll?: boolean
  /** Play build sounds (cracks, typing ticks) and show a mute toggle. */
  sound?: boolean
  /** Show the floating "Rebuild Page" button (and mute toggle) while idle. */
  showTrigger?: boolean
  /** Show the progress bar (agents, layers, speed, mute, stop) during a build. */
  showHud?: boolean
  /** Enable the Alt/Option + Shift + R keyboard shortcut (Esc stops a run). */
  shortcut?: boolean
}

const MUTE_KEY = 'swarm-rebuild-muted'
const SPEEDS = [1, 2, 4, 0.5]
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

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5z" fill="currentColor" />
      {muted ? <path d="m22 9-6 6M16 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
    </svg>
  )
}

/**
 * Rebuilds the page element-by-element with a swarm of animated
 * multiplayer-style cursors: text is typed in, everything else is dragged
 * into place, with design-tool selection boxes and x/y guides. Drop it
 * anywhere in the tree — it portals a fixed, click-through overlay to <body>.
 *
 * Elements can opt out with `data-swarm-ignore`, or be forced to build as
 * one unit with `data-swarm-item`.
 */
export function SwarmRebuild({
  cursorCount = 30,
  speed = 1,
  autoRun = false,
  autoRunDelay = 900,
  showNames = true,
  buildOnScroll = true,
  sound = true,
  showTrigger = true,
  showHud = true,
  shortcut = true,
}: SwarmRebuildProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const runRef = useRef<SwarmRun | null>(null)
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState({ built: 0, total: 0 })
  const [speedIdx, setSpeedIdx] = useState(0)
  const [muted, setMuted] = useState(readMuted)

  sfx.enabled = sound && !muted
  const mult = SPEEDS[speedIdx]
  const agents = Math.max(1, Math.min(64, Math.round(cursorCount)))

  // Keep latest options without re-creating `run`.
  const optsRef = useRef({ cursorCount: agents, speed: speed * mult, showNames, scroll: buildOnScroll })
  optsRef.current = { cursorCount: agents, speed: speed * mult, showNames, scroll: buildOnScroll }

  const run = useCallback(() => {
    sfx.unlock() // called from a click/keydown, so the browser allows audio
    runRef.current?.stop()
    if (!stageRef.current) return
    setRunning(true)
    setProgress({ built: 0, total: 0 })
    runRef.current = startSwarm(stageRef.current, {
      ...optsRef.current,
      onProgress: (built, total) => setProgress({ built, total }),
      onDone: () => {
        runRef.current = null
        setRunning(false)
      },
    })
  }, [])

  const stop = useCallback(() => {
    runRef.current?.stop()
    runRef.current = null
    setRunning(false)
  }, [])

  // Live speed changes from the HUD.
  useEffect(() => {
    runRef.current?.setSpeed(speed * mult)
  }, [speed, mult])

  // Stop + restore the page on unmount.
  useEffect(() => () => runRef.current?.stop(), [])

  // Audio needs a user gesture; unlock on the first interaction anywhere
  // (matters for autoRun, which starts without one).
  useEffect(() => {
    if (!sound) return
    // These are the events browsers accept as "user activation" for audio
    // (scrolling is not one of them).
    const events = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const
    const unlock = () => {
      sfx.unlock()
      events.forEach((e) => window.removeEventListener(e, unlock))
    }
    events.forEach((e) => window.addEventListener(e, unlock))
    return () => events.forEach((e) => window.removeEventListener(e, unlock))
  }, [sound])

  useEffect(() => {
    if (!shortcut) return
    const onKey = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyR' && !e.repeat) {
        e.preventDefault()
        run()
      } else if (e.key === 'Escape' && runRef.current) {
        stop()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shortcut, run, stop])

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
  const muteLabel = muted ? 'Unmute build sounds' : 'Mute build sounds'
  const pct = progress.total ? progress.built / progress.total : 0

  return createPortal(
    <div className="swarm-root" {...{ [ROOT_ATTR]: '' }}>
      <div className="swarm-stage" ref={stageRef} aria-hidden="true" />

      {running ? (
        showHud && (
        <div className="swarm-hud" role="status" aria-label="Page rebuild progress">
          <span className="swarm-hud-avatars" aria-hidden="true">
            {Array.from({ length: Math.min(5, agents) }, (_, i) => {
              const a = agentAt(i)
              return (
                <span key={i} style={{ ['--c' as string]: a.color }}>
                  {a.name[0]}
                </span>
              )
            })}
          </span>
          <span>
            <b>{agents}</b> <span className="swarm-hud-dim swarm-hud-agents-label">agents</span>
          </span>
          <span className="swarm-hud-sep" />
          <span>
            <b>{progress.built}</b>
            <span className="swarm-hud-dim">
              {' '}
              / {progress.total}
              <span className="swarm-hud-layers-label"> layers</span>
            </span>
          </span>
          <span className="swarm-hud-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${pct})` }} />
          </span>
          <button type="button" onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)} title="Change speed" aria-label={`Speed ${mult}×`}>
            {mult}×
          </button>
          {sound && (
            <button type="button" onClick={toggleMute} aria-pressed={muted} aria-label={muteLabel} title={muteLabel}>
              <SpeakerIcon muted={muted} />
            </button>
          )}
          <button type="button" onClick={stop} aria-label="Stop rebuild" title="Stop (Esc)">
            ✕
          </button>
        </div>
        )
      ) : (
        showTrigger && (
          <div className="swarm-controls">
            {sound && (
              <button type="button" className="swarm-mute" onClick={toggleMute} aria-pressed={muted} aria-label={muteLabel} title={muteLabel}>
                <SpeakerIcon muted={muted} />
              </button>
            )}
            <button type="button" className="swarm-trigger" onClick={run} title={`Rebuild Page (${keys})`}>
              <span className="swarm-dot" aria-hidden="true" />
              Rebuild Page
              {shortcut && <kbd>{keys}</kbd>}
            </button>
          </div>
        )
      )}
    </div>,
    document.body,
  )
}

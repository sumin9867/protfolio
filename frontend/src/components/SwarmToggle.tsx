import { createPortal } from 'react-dom'
import { ROOT_ATTR } from './swarm/engine'

const KEY = 'swarm-enabled'

/** Saved choice — the animation is on unless the visitor turned it off. */
export function readSwarmEnabled() {
  try {
    return localStorage.getItem(KEY) !== '0'
  } catch {
    return true
  }
}

export function saveSwarmEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    /* private mode — just don't remember it */
  }
}

/**
 * Small floating switch (bottom-left) to turn the "swarm builds the page"
 * animation on or off. Rendered straight into <body> and marked as swarm UI so
 * it stays visible while the page is hidden, and the swarm never "builds" it.
 */
export function SwarmToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return createPortal(
    <div {...{ [ROOT_ATTR]: '' }} className="fixed bottom-5 left-5 z-[60]">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        title={on ? 'Turn off the build animation' : 'Turn on the build animation'}
        className="flex items-center gap-2.5 rounded-full bg-ink py-2 pl-3 pr-4 text-xs font-medium text-cream shadow-[0_8px_30px_rgba(0,0,0,0.15)] transition-colors hover:bg-black"
      >
        <span className={`relative h-4 w-7 rounded-full transition-colors duration-300 ${on ? 'bg-emerald-500' : 'bg-cream/25'}`}>
          <span
            className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all duration-300 ${on ? 'left-[14px]' : 'left-0.5'}`}
          />
        </span>
        Build animation
      </button>
    </div>,
    document.body,
  )
}

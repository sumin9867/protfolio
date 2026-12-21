import { lazy, Suspense, useEffect, useState } from 'react'
import { chapterByNumber } from './chapters'

/*
 * Everything scroll-animated is split into its own chunks (with framer-motion), so the
 * first paint only needs React + the page content. These load right after startup.
 */
const ChapterCardImpl = lazy(() => import('./ChapterCard').then((m) => ({ default: m.ChapterCard })))
const ChapterRailImpl = lazy(() => import('./ChapterRail').then((m) => ({ default: m.ChapterRail })))
const StoryCursorImpl = lazy(() => import('./StoryCursor').then((m) => ({ default: m.StoryCursor })))
const ValuePropImpl = lazy(() => import('../../sections/ValueProp').then((m) => ({ default: m.ValueProp })))

/** Run `cb` once the browser is idle after load, so extras never compete with the first paint. */
export function whenIdle(cb: () => void) {
  const run = () => ('requestIdleCallback' in window ? window.requestIdleCallback(cb, { timeout: 2000 }) : setTimeout(cb, 300))
  if (document.readyState === 'complete') run()
  else window.addEventListener('load', run, { once: true })
}

/** Chapter break; the placeholder has the same id and height, so anchors and layout don't jump. */
export function ChapterCard({ number }: { number: string }) {
  const placeholder = <div id={chapterByNumber(number).anchor} className="h-[120vh] md:h-[150vh]" />
  return (
    <Suspense fallback={placeholder}>
      <ChapterCardImpl number={number} />
    </Suspense>
  )
}

export function ValueProp() {
  return (
    <Suspense fallback={<section className="py-16 md:min-h-[60vh] md:py-32" />}>
      <ValuePropImpl />
    </Suspense>
  )
}

/** Desktop-only extras (side rail, custom cursor): mounted after the page is idle. */
export function StoryExtras() {
  const [ready, setReady] = useState(false)
  useEffect(() => whenIdle(() => setReady(true)), [])
  if (!ready) return null
  return (
    <Suspense fallback={null}>
      <ChapterRailImpl />
      <StoryCursorImpl />
    </Suspense>
  )
}

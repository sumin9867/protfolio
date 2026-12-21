import { useEffect } from 'react'
import { whenIdle } from './LazyStory'

/**
 * Inertia smooth scrolling for the whole page. Lenis is downloaded and started only once the
 * browser is idle after load, so it never delays the first paint. Skipped for reduced motion.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let lenis: { destroy: () => void } | undefined
    let cancelled = false
    whenIdle(async () => {
      const [{ default: Lenis }] = await Promise.all([import('lenis'), import('lenis/dist/lenis.css')])
      if (!cancelled) lenis = new Lenis({ lerp: 0.09, anchors: true, autoRaf: true })
    })
    return () => {
      cancelled = true
      lenis?.destroy()
    }
  }, [])
}

import { createElement, useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Scroll-triggered fade + rise. Plain IntersectionObserver + a CSS transition (see
 * `.reveal` in index.css), so this common effect needs no animation library at startup.
 */
export function Reveal({
  children,
  delay = 0,
  className = '',
  as = 'div',
}: {
  children: ReactNode
  delay?: number
  className?: string
  as?: 'div' | 'section' | 'li' | 'article'
}) {
  const ref = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -80px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return createElement(
    as,
    {
      ref,
      className: `reveal ${shown ? 'is-in' : ''} ${className}`,
      style: delay ? { transitionDelay: `${delay}s` } : undefined,
    },
    children,
  )
}

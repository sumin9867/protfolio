import { useEffect, useState } from 'react'
import { nav, site } from '../data/content'
import { handleAnchorClick } from '../lib/scroll'

/** Scroll distance (px) after which the bar shrinks into the compact pill. */
const SHRINK_AT = 60

/**
 * Floating black pill nav.
 * - At the top of the page (desktop): stretches wide and lists every section
 *   link inline, plus a "Let's talk" button.
 * - Once you scroll: shrinks into the small centered pill, the links fold away
 *   and a "…" toggle opens them in a dropdown instead.
 * Phones always use the compact pill (the links don't fit inline).
 */
export function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SHRINK_AT)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const wide = !scrolled

  return (
    <header className="fixed inset-x-0 top-5 z-50 flex justify-center px-4">
      <div
        className={`relative w-full transition-[max-width] duration-500 ease-smooth ${
          wide ? 'max-w-[420px] md:max-w-[860px]' : 'max-w-[420px]'
        }`}
      >
        <nav className="flex items-center justify-between gap-4 rounded-full bg-ink px-5 py-3 text-cream shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          <a
            href="#hero"
            onClick={(e) => handleAnchorClick(e, '#hero')}
            className="shrink-0 text-base font-semibold tracking-tighter"
          >
            {site.name}
          </a>

          {/* Inline links — only on desktop while expanded */}
          <ul
            className={`hidden items-center gap-1 overflow-hidden whitespace-nowrap transition-all duration-500 ease-smooth md:flex ${
              wide ? 'md:max-w-[560px] md:opacity-100' : 'pointer-events-none md:max-w-0 md:opacity-0'
            }`}
          >
            {nav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={(e) => handleAnchorClick(e, item.href)}
                  className="block rounded-full px-3 py-1.5 text-sm font-medium text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-2">
            {/* CTA — only on desktop while expanded */}
            <a
              href="#contact"
              onClick={(e) => handleAnchorClick(e, '#contact')}
              tabIndex={wide ? undefined : -1}
              className={`hidden overflow-hidden whitespace-nowrap rounded-full bg-cream text-sm font-semibold text-ink transition-all duration-500 ease-smooth hover:bg-white md:block ${
                wide ? 'md:max-w-[140px] md:px-4 md:py-1.5 md:opacity-100' : 'pointer-events-none md:max-w-0 md:px-0 md:py-1.5 md:opacity-0'
              }`}
            >
              Let&apos;s talk
            </a>

            {/* "…" toggle — always on phones, on desktop only once shrunk */}
            <button
              type="button"
              aria-label="Toggle menu"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className={`flex h-8 w-9 items-center justify-center rounded-full bg-cream/10 transition-colors hover:bg-cream/20 ${
                wide ? 'md:hidden' : ''
              }`}
            >
              {open ? (
                <span className="relative block h-3 w-3">
                  <span className="absolute left-1/2 top-1/2 h-0.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-cream" />
                  <span className="absolute left-1/2 top-1/2 h-0.5 w-3.5 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-cream" />
                </span>
              ) : (
                <span className="flex gap-[3px]">
                  <span className="h-1 w-1 rounded-full bg-cream" />
                  <span className="h-1 w-1 rounded-full bg-cream" />
                  <span className="h-1 w-1 rounded-full bg-cream" />
                </span>
              )}
            </button>
          </div>
        </nav>

        {/* Dropdown panel (compact mode). Hidden on desktop while expanded — the links are inline then. */}
        <div
          className={`absolute inset-x-0 top-full mt-2 origin-top overflow-hidden rounded-3xl bg-ink p-2 text-cream shadow-[0_8px_30px_rgba(0,0,0,0.18)] transition-all duration-300 ease-smooth ${
            wide ? 'md:hidden' : ''
          } ${open ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'}`}
        >
          <ul className="flex flex-col">
            {nav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={(e) => {
                    handleAnchorClick(e, item.href)
                    setOpen(false)
                  }}
                  className="block rounded-2xl px-4 py-2.5 text-sm font-medium text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream"
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li className="mt-1 border-t border-cream/10 pt-1">
              <a
                href={`mailto:${site.email}`}
                onClick={() => setOpen(false)}
                className="block rounded-2xl px-4 py-2.5 text-sm font-medium text-cream/50 transition-colors hover:bg-cream/10 hover:text-cream"
              >
                {site.email}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </header>
  )
}

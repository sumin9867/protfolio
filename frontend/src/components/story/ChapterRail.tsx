import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { chapters } from './chapters'

/** Fixed table of contents on the left: shows which chapter you're in and how far through the story you are. */
export function ChapterRail() {
  const [active, setActive] = useState(0)
  const [overFooter, setOverFooter] = useState(false)
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })

  useEffect(() => {
    const update = () => {
      let current = 0
      chapters.forEach((chapter, i) => {
        const el = document.getElementById(chapter.anchor)
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.5) current = i
      })
      setActive(current)
      const footerTop = document.querySelector('footer')?.getBoundingClientRect().top ?? Infinity
      setOverFooter(footerTop < window.innerHeight * 0.75)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <nav aria-label="Chapters" className={`fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-500 lg:block ${active === 0 || overFooter ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
      <div className="absolute bottom-2 left-[5px] top-2 w-px bg-ink/10">
        <motion.div style={{ scaleY: progress }} className="h-full origin-top bg-ink" />
      </div>
      <ol className="relative space-y-5">
        {chapters.map((chapter, i) => (
          <li key={chapter.number}>
            <a href={`#${chapter.anchor}`} className="group flex items-center gap-3" aria-current={i === active ? 'step' : undefined}>
              <span className={`h-[11px] w-[11px] rounded-full border border-ink bg-cream transition-transform duration-300 ${i === active ? 'scale-125 !bg-ink' : 'group-hover:scale-110'}`} />
              <span className={`whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.08em] transition-all duration-300 ${i === active ? 'translate-x-0 text-ink opacity-100' : '-translate-x-1 text-muted opacity-0 group-hover:translate-x-0 group-hover:opacity-100'}`}>
                {chapter.number} · {chapter.label}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

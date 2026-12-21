import { useRef } from 'react'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { chapterByNumber } from './chapters'

/**
 * A pinned "chapter break" between sections. While it is pinned, the huge chapter
 * number grows in, the title rises word by word, then everything zooms past the
 * camera before the next section scrolls in.
 */
export function ChapterCard({ number }: { number: string }) {
  const chapter = chapterByNumber(number)
  const ref = useRef<HTMLDivElement>(null)
  // 0 = card's top enters the bottom of the screen, 1 = its bottom leaves the top.
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end start'] })

  const numberScale = useTransform(p, [0.1, 0.42, 0.62, 0.85], [0.55, 1, 1, 1.9])
  const numberOpacity = useTransform(p, [0.1, 0.3, 0.62, 0.8], [0, 1, 1, 0])
  const contentOpacity = useTransform(p, [0.58, 0.72], [1, 0])
  const contentY = useTransform(p, [0.58, 0.72], [0, -60])
  const lineOpacity = useTransform(p, [0.42, 0.52], [0, 1])
  const bar = useTransform(p, [0.33, 0.67], [0, 1])
  const words = (chapter.title ?? chapter.label).split(' ')

  return (
    <div ref={ref} id={chapter.anchor} className="relative h-[120vh] md:h-[150vh]">
      <div className="sticky top-[12vh] flex h-[76vh] items-center justify-center overflow-hidden">
        <motion.span
          aria-hidden="true"
          style={{ scale: numberScale, opacity: numberOpacity }}
          className="pointer-events-none absolute select-none text-[clamp(12rem,42vw,34rem)] font-extrabold leading-none tracking-tightest text-transparent [-webkit-text-stroke:2px_rgb(var(--c-ink)/0.14)]"
        >
          {chapter.number}
        </motion.span>

        <motion.div style={{ opacity: contentOpacity, y: contentY }} className="container-x relative text-center">
          <p className="eyebrow mb-6">Chapter {chapter.number}</p>
          <h2 className="text-[clamp(2.75rem,9vw,7.5rem)] font-semibold leading-[0.95] tracking-tightest">
            {words.map((word, i) => (
              <TitleWord key={i} progress={p} range={[0.25 + i * 0.05, 0.4 + i * 0.05]}>{word}</TitleWord>
            ))}
          </h2>
          {chapter.line && (
            <motion.p style={{ opacity: lineOpacity }} className="mx-auto mt-6 max-w-md text-lg text-ink/60 md:text-xl">
              {chapter.line}
            </motion.p>
          )}
          <div className="mx-auto mt-10 h-px w-40 bg-line">
            <motion.div style={{ scaleX: bar }} className="h-full origin-left bg-ink" />
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function TitleWord({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const y = useTransform(progress, range, ['110%', '0%'])
  const rotate = useTransform(progress, range, [8, 0])
  return (
    <span className="mr-[0.22em] inline-block overflow-hidden pb-[0.08em] align-top last:mr-0">
      <motion.span style={{ y, rotate }} className="inline-block origin-bottom-left">{children}</motion.span>
    </span>
  )
}

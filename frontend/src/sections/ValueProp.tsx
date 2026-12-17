import { useRef } from 'react'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { valueProp } from '../data/content'

/** Opacity of a word that hasn't been "read" yet. */
const DIM = 0.18

/**
 * Full-bleed centered statement that "reads itself" as you scroll: every word
 * starts faint and darkens to solid ink one after another, so by the time the
 * paragraph reaches the middle of the screen the whole sentence is dark.
 */
export function ValueProp() {
  const ref = useRef<HTMLParagraphElement>(null)
  // 0 when the paragraph's top enters the lower part of the screen,
  // 1 when its bottom reaches just above the middle.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] })

  const words = `${valueProp.lead}${valueProp.tail}`.trim().split(/\s+/)

  return (
    <section className="flex items-center py-16 md:min-h-[80vh] md:py-40">
      <div className="container-x">
        <p
          ref={ref}
          className="mx-auto max-w-5xl text-center text-[clamp(1.75rem,4.5vw,3.25rem)] font-medium leading-[1.2] tracking-tighter text-ink"
        >
          {words.map((word, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
              {word}
            </Word>
          ))}
        </p>
      </div>
    </section>
  )
}

function Word({
  children,
  progress,
  range,
}: {
  children: string
  progress: MotionValue<number>
  range: [number, number]
}) {
  const opacity = useTransform(progress, range, [DIM, 1])
  return (
    <>
      <motion.span style={{ opacity }}>{children}</motion.span>{' '}
    </>
  )
}

import { type RefObject } from 'react'
import { bio } from '../data/content'
import { Reveal } from '../components/Reveal'
import { RollingText } from '../components/RollingText'
import { handleAnchorClick } from '../lib/scroll'

/** `slotRef` marks the portrait card slot the travelling image lands in. */
export function Bio({ slotRef }: { slotRef?: RefObject<HTMLDivElement> }) {
  return (
    <section id="bio" className="py-14 md:py-24 lg:py-32">
      <div className="container-x">
        {/* Three-column intro: heading + short bio | portrait | long bio + CTA */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3 lg:gap-12">
          {/* Left: "Hey!" with the short intro directly beneath it */}
          <Reveal className="flex flex-col gap-8">
            <h2 className="text-[clamp(3rem,7vw,5.5rem)] font-semibold leading-none tracking-tightest">
              {bio.heading}
            </h2>
            <p className="max-w-xs text-lg font-medium leading-snug tracking-tighter">
              {bio.intro}
            </p>

            {/* Quick facts */}
            <dl className="grid max-w-xs grid-cols-3 gap-4 border-t border-line pt-6">
              {bio.stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="text-3xl font-semibold leading-none tracking-tightest">
                    {stat.value}
                  </dd>
                  <dd className="mt-2 text-xs leading-snug text-ink/60">{stat.label}</dd>
                </div>
              ))}
            </dl>

          </Reveal>

          {/* Center: portrait slot. Desktop only — an empty spacer where the
              shared travelling image (from <Intro>) lands. On mobile the
              portrait lives solely in the hero, so this is hidden to avoid
              showing the photo twice. */}
          <Reveal delay={0.1} className="hidden md:block">
            <div ref={slotRef} className="flex aspect-[4/5] items-end justify-center">
              <img
                src="/hero/me/beanbag.webp"
                alt="Cartoon of Sumin on a beanbag checking an app on his phone, with his puppy"
                width={700}
                height={862}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain drop-shadow-[0_24px_30px_rgba(17,17,17,0.15)]"
              />
            </div>
          </Reveal>

          {/* Right: longer bio + CTA, pinned to bottom */}
          <Reveal delay={0.2} className="flex flex-col justify-end gap-6">
            <p className="text-[clamp(1.75rem,2.6vw,2.5rem)] font-semibold leading-[1.1] tracking-tightest">
              {bio.headline}
            </p>
            <div className="space-y-4 text-base leading-relaxed text-ink/70 md:text-lg">
              {bio.paragraphs.map((para) => (
                <p key={para}>
                  <Highlighted text={para} />
                </p>
              ))}
            </div>
            <a
              href={bio.cta.href}
              onClick={(e) => handleAnchorClick(e, bio.cta.href)}
              className="group inline-flex w-fit items-center gap-2 text-base font-medium tracking-tighter"
            >
              <RollingText>{bio.cta.label}</RollingText>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line transition-colors duration-300 group-hover:bg-ink group-hover:text-cream">
                <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path
                    d="M3 13L13 3M13 3H5M13 3V11"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/** Renders `**phrase**` in full-strength bold so key phrases stand out from the softer body text. */
function Highlighted({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-ink">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  )
}

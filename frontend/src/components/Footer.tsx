import { footer, site } from '../data/content'
import { handleAnchorClick } from '../lib/scroll'
import { SocialIcons } from './SocialIcons'

/**
 * Closing scene: a big sign-off line with a call to action, the character sitting on the
 * divider line, then one quiet row of links.
 */
export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-night text-paper">
      <div className="container-x pt-20 md:pt-28">
        {/* Sign-off + character */}
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-[1fr_auto] lg:gap-16">
          <div className="pb-4 lg:pb-16">
            <p className="text-sm text-paper/50">/ That's the story so far</p>
            <h2 className="mt-5 max-w-3xl text-[clamp(2.75rem,6.2vw,5.75rem)] font-semibold leading-[0.95] tracking-tightest">
              {footer.heading.join(' ')}
            </h2>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a
                href="#contact"
                onClick={(e) => handleAnchorClick(e, '#contact')}
                className="group inline-flex items-center gap-3 rounded-full bg-paper py-3 pl-6 pr-3 text-base font-medium text-night transition-transform duration-300 hover:-translate-y-0.5"
              >
                Start a project
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-night text-paper transition-transform duration-300 group-hover:rotate-45">
                  ↗
                </span>
              </a>
              <a
                href={`mailto:${footer.email}`}
                className="text-base text-paper/70 underline decoration-paper/20 underline-offset-4 transition-colors hover:text-paper hover:decoration-paper"
              >
                {footer.email}
              </a>
            </div>
          </div>

          <img
            src="/hero/me/build-apps.webp"
            alt="Cartoon of Sumin at his desk with a laptop and his puppy, cheering 'Build better apps'"
            width={700}
            height={921}
            loading="lazy"
            decoding="async"
            className="mx-auto block h-auto w-64 drop-shadow-[0_24px_40px_rgba(0,0,0,0.5)] md:w-80 lg:mx-0 lg:w-[360px]"
          />
        </div>

        {/* Bottom row: the character "sits" on this line */}
        <div className="flex flex-col gap-6 border-t border-paper/15 py-8 text-sm md:flex-row md:items-center md:justify-between">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {footer.quickLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => handleAnchorClick(e, link.href)}
                    className="text-paper/60 transition-colors hover:text-paper"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <SocialIcons tone="dark" />
          <p className="text-paper/40">
            {site.year} {site.fullName} · {site.role}
          </p>
        </div>
      </div>

    </footer>
  )
}

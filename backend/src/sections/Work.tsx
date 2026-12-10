import Image from "next/image";
import type { Project } from "../../generated/prisma/client";
import { Reveal } from "../components/Reveal";
import { StoreBadge } from "../components/StoreBadge";

function AppCard({
  title,
  category,
  description,
  tech,
  icon,
  androidUrl,
  iosUrl,
}: Project) {
  return (
    <div className="group flex h-full flex-col gap-6 rounded-3xl border border-line bg-cream p-6 transition-colors duration-300 hover:border-ink/20 md:p-7">
      {/* Header: icon + name + category */}
      <div className="flex items-center gap-4">
        <Image
          src={icon}
          alt={`${title} app icon`}
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 rounded-2xl border border-line object-cover"
        />
        <div>
          <h3 className="text-lg font-semibold tracking-tighter">{title}</h3>
          <p className="text-sm text-muted">{category}</p>
        </div>
      </div>

      <p className="flex-1 text-sm leading-relaxed text-ink/70">
        {description}
      </p>

      {/* Tech tags */}
      <ul className="flex flex-wrap gap-2">
        {tech.map((t) => (
          <li
            key={t}
            className="rounded-full border border-line px-2.5 py-1 text-xs text-ink/70"
          >
            {t}
          </li>
        ))}
      </ul>

      {/* Store badges */}
      <div className="flex flex-wrap gap-2 border-t border-line pt-5">
        {androidUrl && <StoreBadge store="android" href={androidUrl} />}
        {iosUrl && <StoreBadge store="ios" href={iosUrl} />}
      </div>
    </div>
  );
}

export function Work({ projects }: { projects: Project[] }) {
  return (
    <section id="work" className="py-14 md:py-24 lg:py-28">
      <div className="container-x">
        <Reveal>
          <header className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between md:mb-16">
            <h2 className="text-[clamp(2.5rem,7vw,5rem)] font-semibold leading-[0.95] tracking-tightest">
              Featured
              <br />
              Projects
            </h2>
            <p className="max-w-xs text-sm text-muted">
              Cross-platform apps shipped to the Play Store &amp; App Store.
            </p>
          </header>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, i) => (
            <Reveal
              as="article"
              key={project.id}
              delay={(i % 3) * 0.08}
              className="h-full"
            >
              <AppCard {...project} />
            </Reveal>
          ))}

          {/* ERC: not publicly available; realistic dashboard placeholder */}
          <Reveal as="article" delay={0.16} className="h-full">
            <ErcCard />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

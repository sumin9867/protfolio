import { useEffect, useState } from 'react'
import './hero-v2.css'
import { site } from '../data/content'
import { ThemeToggle } from '../components/ThemeToggle'

export function Hero() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 70)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <section className={scrolled ? 'v2-hero is-scrolled' : 'v2-hero'} id="hero">
      <div className="v2-guides" aria-hidden="true" />
      <header className={scrolled ? 'v2-nav is-scrolled' : 'v2-nav'}>
        <a className="v2-logo" href="#hero"><span className="v2-avatar"><img src="/hero/sumin.webp" alt={site.fullName} width={64} height={64} /></span><span>sumin<span className="v2-logo-muted">.dev</span></span></a>
        <div className="v2-nav-actions"><ThemeToggle /><a href="#contact" className="v2-cta">Let&apos;s build it</a><button className="v2-menu" aria-label="Open menu"><span /><span /></button></div>
      </header>

      <div className="v2-copy">
        <p className="v2-kicker"><strong>{site.fullName}</strong><span>{site.role}</span></p>
        <h1>FLUTTER APPS. <i>◒</i><br />CLEAN CODE.<br />REAL USERS<b>.</b></h1>
        <p className="v2-description">Building cross-platform mobile apps <b>✖</b> with Flutter,{' '}<br />Firebase <b>⚛</b> and Bloc, shipped to the Play Store{' '}<br />&amp; App Store <b>✦</b> since 2024.</p>
        <div className="v2-actions"><a href="#work">View selected work ↗</a><a href="#contact">Tell me about your project or role</a></div>
      </div>

      <div className="v2-art" aria-hidden="true">
        <div className="v2-character"><img src="/hero/me/coder-dog.webp" alt="" width={1000} height={1181} fetchPriority="high" decoding="async" /></div>
        <div className="v2-availability"><strong>↗</strong><span>OPEN TO MOBILE APP ROLES · KATHMANDU, NEPAL ·</span></div>
      </div>
    </section>
  )
}

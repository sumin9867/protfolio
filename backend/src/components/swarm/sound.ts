/**
 * Tiny Web Audio synth for the swarm — no audio files needed.
 * Browsers only allow audio after a user gesture, so call `unlock()` from a
 * click/keydown handler. Until then every sound is a silent no-op.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null
let lastTick = 0

function ready() {
  return sfx.enabled && ctx && master && noise && ctx.state === 'running'
}

/** Band-passed white-noise burst — the basis of every "crack" and "tick". */
function burst(at: number, { freq, q, gain, decay }: { freq: number; q: number; gain: number; decay: number }) {
  const src = ctx!.createBufferSource()
  src.buffer = noise
  src.playbackRate.value = 0.8 + Math.random() * 0.5
  const bp = ctx!.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = freq
  bp.Q.value = q
  const g = ctx!.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(gain, at + 0.002)
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay)
  src.connect(bp).connect(g).connect(master!)
  src.start(at, Math.random() * 0.4, decay + 0.02)
}

export const sfx = {
  enabled: true,

  unlock() {
    if (!sfx.enabled) return
    try {
      if (!ctx) {
        ctx = new AudioContext()
        master = ctx.createGain()
        master.gain.value = 0.55
        master.connect(ctx.destination)
        noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      if (ctx.state === 'suspended') void ctx.resume()
    } catch {
      /* audio unavailable — stay silent */
    }
  },

  /** Element snapped into place: a gritty double "crak" over a small thump. */
  crack(intensity = 1) {
    if (!ready()) return
    const t = ctx!.currentTime
    const f = 1600 + Math.random() * 1800
    burst(t, { freq: f, q: 0.8, gain: 0.9 * intensity, decay: 0.06 })
    burst(t + 0.012 + Math.random() * 0.012, { freq: f * 1.4, q: 1.2, gain: 0.45 * intensity, decay: 0.045 })

    const o = ctx!.createOscillator()
    o.type = 'triangle'
    o.frequency.setValueAtTime(190 + Math.random() * 60, t)
    o.frequency.exponentialRampToValueAtTime(60, t + 0.07)
    const g = ctx!.createGain()
    g.gain.setValueAtTime(0.35 * intensity, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
    o.connect(g).connect(master!)
    o.start(t)
    o.stop(t + 0.1)
  },

  /** A single soft key click while typing (rate-limited across all cursors). */
  tick() {
    if (!ready()) return
    const now = performance.now()
    if (now - lastTick < 32) return
    lastTick = now
    burst(ctx!.currentTime, { freq: 3500 + Math.random() * 2500, q: 2, gain: 0.14, decay: 0.018 })
  },

  /** Cursor grabs an element. */
  grab() {
    if (!ready()) return
    const t = ctx!.currentTime
    const o = ctx!.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(520, t)
    o.frequency.exponentialRampToValueAtTime(880, t + 0.05)
    const g = ctx!.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
    o.connect(g).connect(master!)
    o.start(t)
    o.stop(t + 0.08)
  },
}

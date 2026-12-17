/**
 * Swarm Rebuild engine — framework-agnostic.
 *
 * Scans the page for meaningful elements, hides them, then drives a swarm
 * of fake multiplayer cursors that rebuild each one:
 *   - text is typed in character by character (cursor follows a caret),
 *   - everything else is picked up nearby and dragged into its slot,
 * with design-tool selection boxes (handles, X/Y and W×H readouts) and
 * x/y alignment guides marking where each piece lands. Idle cursors wander.
 * In scroll mode the whole page is hidden up front and elements are built
 * as they scroll into view; otherwise only the current viewport is rebuilt.
 *
 * Page safety: target elements are only ever marked with a data attribute
 * (hidden via a stylesheet rule). Dragging uses Web Animations on the
 * independent `translate`/`scale` properties, and typing uses the CSS Custom
 * Highlight API (ranges styled transparent) — so no inline styles are written,
 * no DOM text is changed, and layout never shifts. framer-motion's inline
 * transform/opacity keep working underneath.
 */

import { sfx } from './sound'

export const ROOT_ATTR = 'data-swarm-root'
export const PRELOAD_ATTR = 'data-swarm-preload'
const STATE_ATTR = 'data-swarm-state'
const HL_NAME = 'swarm-untyped'

export interface SwarmOptions {
  /** Number of cursors (clamped 1–64). */
  cursorCount: number
  /** Speed multiplier: 1 = default, 2 = twice as fast. */
  speed: number
  /** Show a name badge next to each cursor. */
  showNames: boolean
  /** Hide the whole page and build elements as they scroll into view. */
  scroll: boolean
  /** Called whenever an element finishes building. */
  onProgress?: (built: number, total: number) => void
  /** Called when the run finishes on its own (not on stop()). */
  onDone?: () => void
}

export interface SwarmRun {
  /** Abort immediately and restore the page. */
  stop: () => void
  /** Change the speed multiplier mid-run. */
  setSpeed: (speed: number) => void
}

/* ------------------------------------------------------------------ */
/* Scanning                                                            */
/* ------------------------------------------------------------------ */

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'BR', 'WBR'])
/** Always a single unit, never descended into. */
const REPLACED = 'img,svg,video,canvas,picture,iframe,input,textarea,select,progress,meter'
/** Units unless they are huge (then we descend for finer granularity). */
const CONTROLS = 'a[href],button,[role="button"],summary'
const MIN_SIZE = 4
const ROW_TOLERANCE = 24

interface Item {
  el: Element
  /** Built by typing (owns text) rather than dragging. */
  text: boolean
  /** What sort of piece it is — decides which role prefers it. */
  kind: Kind
  /** Viewport rect, measured while the page was scrolled to (sx, sy). */
  vx: number
  vy: number
  w: number
  h: number
  sx: number
  sy: number
  /** Inside a position:fixed ancestor — tracks the viewport, not the document. */
  fixed: boolean
  radius: string
  ph: HTMLDivElement | null
  inView: boolean
  queued: boolean
  assigned: boolean
  done: boolean
}

/** card = panel/pill/button surface, media = image/icon/explicit block, label = short text (code-ish), copy = longer content. */
type Kind = 'card' | 'media' | 'label' | 'copy'
/** Short text (buttons, tags, nav links) goes to developers; longer copy to the typist. */
const LABEL_CHARS = 32

interface Clip {
  l: number
  t: number
  r: number
  b: number
}

function ownsText(el: Element) {
  for (const n of el.childNodes) {
    if (n.nodeType === Node.TEXT_NODE && n.textContent!.trim()) return true
  }
  return false
}

function isTransparent(color: string) {
  return color === 'transparent' || /(,\s*0\)|\/\s*0\))$/.test(color)
}

/** A visually distinct surface: card, pill, panel… */
function isSurface(cs: CSSStyleDeclaration) {
  return !isTransparent(cs.backgroundColor) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none'
}

/** Sort into natural reading order: rows top-to-bottom, left-to-right within a row. */
function readingOrder(items: Item[]) {
  const docY = (it: Item) => it.vy + (it.fixed ? 0 : it.sy)
  const list = items.slice().sort((a, b) => docY(a) - docY(b))
  const sorted: Item[] = []
  let row: Item[] = []
  let rowTop = -Infinity
  for (const it of list) {
    if (docY(it) - rowTop > ROW_TOLERANCE) {
      sorted.push(...row.sort((a, b) => a.vx - b.vx))
      row = []
      rowTop = docY(it)
    }
    row.push(it)
  }
  sorted.push(...row.sort((a, b) => a.vx - b.vx))
  return sorted
}

/**
 * @param full  Collect from the whole page (scroll mode), not just the viewport.
 */
function scan(full: boolean): Item[] {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const sx = window.scrollX
  const sy = window.scrollY
  const bigArea = vw * vh * 0.45
  const body = document.body
  const preloaded = body.hasAttribute(PRELOAD_ATTR)
  const out: Item[] = []
  const NO_CLIP: Clip = { l: -Infinity, t: -Infinity, r: Infinity, b: Infinity }

  const visit = (el: Element, inFixed: boolean, clip: Clip) => {
    if (SKIP_TAGS.has(el.tagName) || el.hasAttribute(ROOT_ATTR) || el.hasAttribute('data-swarm-ignore')) return

    const cs = getComputedStyle(el)
    if (cs.display === 'none') return

    const isFixed = cs.position === 'fixed'
    const fixed = inFixed || isFixed
    if (isFixed) clip = NO_CLIP // fixed boxes escape ancestor overflow clipping

    // Fully transparent subtree. In the viewport that means "hidden" (e.g. a
    // closed dropdown). Off-screen it usually means "waiting for a scroll
    // entrance animation", so in scroll mode we still collect it.
    // (Body children are transparent on purpose during an auto-run preload.)
    if (cs.opacity === '0' && !(preloaded && el.parentElement === body)) {
      if (!full) return
      const r = el.getBoundingClientRect()
      if (fixed || (r.top < vh && r.bottom > 0)) return
    }

    const explicit = el.hasAttribute('data-swarm-item')
    const replaced = el.matches(REPLACED)
    // Text-owning elements (headings, paragraphs, labels…) are units; wrappers
    // whose text lives in child blocks (e.g. a heading split into word spans)
    // are descended so each piece builds separately.
    const text = !replaced && ownsText(el)
    let unit = explicit || replaced || text
    let composite = false
    if (!unit && (el.matches(CONTROLS) || isSurface(cs))) {
      unit = composite = true
    }

    if (unit && cs.display !== 'contents') {
      const r = el.getBoundingClientRect()
      const tooBig = composite && !explicit && r.width * r.height > bigArea
      if (!tooBig) {
        const visible =
          cs.visibility !== 'hidden' &&
          r.width >= MIN_SIZE &&
          r.height >= MIN_SIZE &&
          // not clipped away by an overflow:hidden ancestor
          r.right > clip.l &&
          r.left < clip.r &&
          r.bottom > clip.t &&
          r.top < clip.b &&
          // horizontally on-screen; vertically only matters in viewport mode
          r.right > 0 &&
          r.left < vw &&
          (fixed || full || (r.bottom > 0 && r.top < vh))
        if (visible) {
          const kind: Kind = text
            ? (el.textContent ?? '').trim().length <= LABEL_CHARS ? 'label' : 'copy'
            : composite ? 'card' : 'media'
          out.push({
            el,
            text,
            kind,
            vx: r.left,
            vy: r.top,
            w: r.width,
            h: r.height,
            sx,
            sy,
            fixed,
            radius: cs.borderRadius,
            ph: null,
            inView: false,
            queued: false,
            assigned: false,
            done: false,
          })
        }
        return
      }
    }

    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
      const r = el.getBoundingClientRect()
      clip = {
        l: Math.max(clip.l, r.left),
        t: Math.max(clip.t, r.top),
        r: Math.min(clip.r, r.right),
        b: Math.min(clip.b, r.bottom),
      }
    }

    for (const child of el.children) visit(child, fixed, clip)
  }

  visit(body, false, NO_CLIP)
  return readingOrder(out)
}

/* ------------------------------------------------------------------ */
/* Typing helpers                                                      */
/* ------------------------------------------------------------------ */

const canType = typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined'

interface Typing {
  nodes: Text[]
  /** Cumulative end offset of each node within the element's text. */
  ends: number[]
  total: number
  /** The not-yet-typed tail, styled transparent via ::highlight(). */
  range: Range
  caret: Range
  shown: number
  cx: number
  cy: number
  ch: number
}

function textNodes(el: Element) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const out: Text[] = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.textContent!.trim()) out.push(n as Text)
  }
  return out
}

/** Map a character index to (text node, offset). */
function locate(ty: Typing, idx: number): [Text, number] {
  for (let k = 0; k < ty.nodes.length; k++) {
    if (idx < ty.ends[k]) return [ty.nodes[k], idx - (ty.ends[k] - ty.nodes[k].length)]
  }
  const last = ty.nodes[ty.nodes.length - 1]
  return [last, last.length]
}

/* ------------------------------------------------------------------ */
/* Swarm                                                               */
/* ------------------------------------------------------------------ */

const PALETTE = ['#ff5a5f', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16', '#06b6d4', '#e11d48']
/**
 * The team. Each role has a job:
 *  - UI/UX designers place blocks (images, icons, sections) with selection boxes + guides.
 *  - Developers write the code-ish bits: buttons, labels, tags, links.
 *  - The builder assembles cards and panels.
 *  - The typist types the content: headings and paragraphs.
 * Bigger swarms repeat the team in this order.
 */
type Job = 'design' | 'code' | 'build' | 'type'
const TEAM: { name: string; job: Job }[] = [
  { name: 'Jr UI/UX', job: 'design' },
  { name: 'Sr UI/UX', job: 'design' },
  { name: 'Developer', job: 'code' },
  { name: 'Developer', job: 'code' },
  { name: 'Builder', job: 'build' },
  { name: 'Typist', job: 'type' },
]
/** Which kinds of piece each job reaches for first (falls back to anything so nothing stalls). */
const PREFERS: Record<Job, Kind[]> = {
  design: ['media'],
  code: ['label'],
  build: ['card'],
  type: ['copy', 'label'],
}
/** Developers and the typist type text in; designers and the builder drag blocks into place. */
const TYPES: Record<Job, boolean> = { design: false, code: true, build: false, type: true }
/** How many cursors carry a name badge (the rest are plain arrows). */
const BADGED = TEAM.length

/** Agent identity — shared with the HUD so avatars match cursors. */
export function agentAt(i: number) {
  return {
    name: TEAM[i % TEAM.length].name,
    job: TEAM[i % TEAM.length].job,
    // Hand-picked colours first, then golden-angle hues for big swarms.
    color: i < PALETTE.length ? PALETTE[i] : `hsl(${Math.round((i * 137.508) % 360)} 78% 55%)`,
  }
}

const ARROW_SVG =
  '<svg class="swarm-arrow" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l7.6 19.2 2.7-7.9 7.9-2.7z" fill="currentColor" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
const IBEAM_SVG =
  '<svg class="swarm-ibeam" width="14" height="22" viewBox="0 0 14 22" aria-hidden="true"><path d="M3 2h3l1 1 1-1h3M7 3v16M3 20h3l1-1 1 1h3" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M3 2h3l1 1 1-1h3M7 3v16M3 20h3l1-1 1 1h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'

const POP_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const EDGE = 48
/** Drag animation timeline (ms): 0–GRAB_T materialise at pickup, GRAB_T–1000 travel. */
const DRAG_TL = 1000
const GRAB_T = 80
/** Keep the design-tool overlays sparse: a few boxes and one guide pair at a time. */
const MAX_SELS = 3
const MAX_GUIDES = 2

type Phase = 'idle' | 'wander' | 'move' | 'grab' | 'drag' | 'type' | 'click' | 'leave' | 'gone'

interface Cursor {
  el: HTMLDivElement
  arrow: Element
  caretEl: HTMLDivElement
  sel: HTMLDivElement
  color: string
  job: Job
  /** Position in the team — sets its spot in the parking column. */
  idx: number
  x: number
  y: number
  phase: Phase
  readyAt: number
  nextWander: number
  item: Item | null
  hurry: number
  t0: number
  dur: number
  p0x: number
  p0y: number
  p1x: number
  p1y: number
  p2x: number
  p2y: number
  /** Drag: element animation scrubbed in sync with the cursor. */
  anim: Animation | null
  fromX: number
  fromY: number
  toX: number
  toY: number
  /** Item's slot (top-left, document coords) while selected. */
  slotX: number
  slotY: number
  /** This cursor currently owns one of the MAX_SELS visible selection boxes. */
  selOn: boolean
  typing: Typing | null
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeIn = (t: number) => t * t * t
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function div(className: string, html = '') {
  const d = document.createElement('div')
  d.className = className
  if (html) d.innerHTML = html
  return d
}

export function startSwarm(stage: HTMLElement, opts: SwarmOptions): SwarmRun {
  const clearPreload = () => document.body.removeAttribute(PRELOAD_ATTR)

  // ---- Read phase: all layout reads happen here, before any writes.
  const items = scan(opts.scroll)
  if (!items.length) {
    clearPreload()
    opts.onDone?.()
    return { stop() {}, setSpeed() {} }
  }
  const sx0 = window.scrollX
  const sy0 = window.scrollY
  const vw = window.innerWidth
  const vh = window.innerHeight
  let speed = clamp(opts.speed || 1, 0.1, 10)
  const count = clamp(Math.round(opts.cursorCount), 1, 64)
  const dwell = () => 120 / speed
  const grabMs = () => 90 / speed

  const highlight = canType ? new Highlight() : null
  if (highlight) CSS.highlights.set(HL_NAME, highlight)

  // ---- Write phase: overlay layers, hide targets, placeholders.
  const fixedLayer = div('swarm-layer swarm-fixed')
  const docLayer = div('swarm-layer swarm-doc')
  docLayer.style.transform = `translate3d(${-sx0}px,${-sy0}px,0)`
  stage.append(fixedLayer, docLayer)

  const placePh = (it: Item) => {
    const x = it.fixed ? it.vx : it.vx + it.sx
    const y = it.fixed ? it.vy : it.vy + it.sy
    it.ph!.style.cssText = `width:${it.w}px;height:${it.h}px;border-radius:${it.radius};transform:translate3d(${x}px,${y}px,0)`
  }
  for (const it of items) {
    it.el.setAttribute(STATE_ATTR, 'hidden')
    it.ph = div('swarm-ph')
    placePh(it)
    ;(it.fixed ? fixedLayer : docLayer).append(it.ph)
  }
  clearPreload() // same task as hiding → no flash of content

  /** Item's top-left slot in document coordinates. */
  const slot = (it: Item, sx: number, sy: number) => ({
    x: it.vx + (it.fixed ? sx : it.sx),
    y: it.vy + (it.fixed ? sy : it.sy),
  })
  /** Cursor landing point on an item, in document coordinates. */
  const point = (it: Item, sx: number, sy: number) => {
    const s = slot(it, sx, sy)
    return { x: s.x + Math.min(it.w * 0.3, 28), y: s.y + Math.min(it.h * 0.5, 20) }
  }

  /** Random point just outside the viewport edge, in document coordinates. */
  const edgePoint = (sx: number, sy: number) => {
    const side = Math.floor(Math.random() * 4)
    const rx = Math.random() * vw
    const ry = Math.random() * vh
    const [x, y] = side === 0 ? [rx, -EDGE] : side === 1 ? [vw + EDGE, ry] : side === 2 ? [rx, vh + EDGE] : [-EDGE, ry]
    return { x: x + sx, y: y + sy }
  }

  /** Nearest off-screen exit for a cursor. */
  const exitPoint = (c: Cursor, sx: number, sy: number) => {
    const m = 64
    const x = c.x - sx
    const y = c.y - sy
    const d = [y, vw - x, vh - y, x]
    const side = d.indexOf(Math.min(...d))
    const [ex, ey] = side === 0 ? [x, -m] : side === 1 ? [vw + m, y] : side === 2 ? [x, vh + m] : [-m, y]
    return { x: ex + sx, y: ey + sy }
  }

  const start = performance.now()
  const stagger = Math.min(90, 1800 / count)
  const cursors: Cursor[] = Array.from({ length: count }, (_, i) => {
    const { name, color, job } = agentAt(i)
    const badge = opts.showNames && i < BADGED ? `<span class="swarm-badge">${name}</span>` : ''
    const el = div('swarm-cursor', ARROW_SVG + IBEAM_SVG + badge)
    el.style.setProperty('--c', color)
    const caretEl = div('swarm-caret')
    caretEl.style.setProperty('--c', color)
    // Design-tool selection: box, 4 corner handles, x/y and W×H readouts.
    const sel = div('swarm-sel', '<i></i><i></i><i></i><i></i><span class="swarm-sel-xy"></span><span class="swarm-sel-wh"></span>')
    const p = edgePoint(sx0, sy0)
    el.style.transform = `translate3d(${p.x}px,${p.y}px,0)`
    docLayer.append(sel, caretEl, el)
    return {
      el,
      arrow: el.firstElementChild!,
      caretEl,
      sel,
      color,
      job,
      idx: i,
      x: p.x,
      y: p.y,
      phase: 'idle',
      readyAt: start + i * stagger, // staggered launch
      nextWander: 0,
      item: null,
      hurry: 1,
      t0: 0,
      dur: 0,
      p0x: 0,
      p0y: 0,
      p1x: 0,
      p1y: 0,
      p2x: 0,
      p2y: 0,
      anim: null,
      fromX: 0,
      fromY: 0,
      toX: 0,
      toY: 0,
      slotX: 0,
      slotY: 0,
      selOn: false,
      typing: null,
    }
  })

  const setPos = (c: Cursor) => {
    c.el.style.transform = `translate3d(${c.x}px,${c.y}px,0)`
  }

  // ---- Selection box + alignment guides.
  let sels = 0
  const showSel = (c: Cursor, it: Item, x: number, y: number) => {
    c.slotX = x
    c.slotY = y
    if (sels >= MAX_SELS) return // slot is still tracked for guides
    sels++
    c.selOn = true
    const [xy, wh] = [c.sel.children[4], c.sel.children[5]]
    xy.textContent = `X ${Math.round(x)}  Y ${Math.round(y)}`
    wh.textContent = `${Math.round(it.w)} × ${Math.round(it.h)}`
    c.sel.style.cssText = `display:block;width:${it.w}px;height:${it.h}px;transform:translate3d(${x}px,${y}px,0)`
  }
  const moveSel = (c: Cursor, x: number, y: number) => {
    if (c.selOn) c.sel.style.transform = `translate3d(${x}px,${y}px,0)`
  }
  const hideSel = (c: Cursor) => {
    if (!c.selOn) return
    c.selOn = false
    sels--
    c.sel.style.display = 'none'
  }

  let guides = 0
  /** Brief full-viewport x/y guide lines through a document point. */
  const guide = (x: number, y: number, sx: number, sy: number) => {
    if (guides >= MAX_GUIDES) return
    for (const [cls, tf] of [
      ['swarm-guide swarm-guide-v', `translate3d(${x - sx}px,0,0)`],
      ['swarm-guide swarm-guide-h', `translate3d(0,${y - sy}px,0)`],
    ]) {
      const g = div(cls)
      g.style.transform = tf
      fixedLayer.append(g)
      guides++
      g.animate([{ opacity: 0.9 }, { opacity: 0.9, offset: 0.4 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => {
        g.remove()
        guides--
      }
    }
  }

  /** Plan a curved flight from the cursor's position to (tx, ty). */
  const plan = (c: Cursor, tx: number, ty: number, now: number) => {
    const dx = tx - c.x
    const dy = ty - c.y
    const dist = Math.hypot(dx, dy) || 1
    const bend = (Math.random() - 0.5) * 0.5 * dist
    c.p0x = c.x
    c.p0y = c.y
    c.p1x = c.x + dx / 2 - (dy / dist) * bend
    c.p1y = c.y + dy / 2 + (dx / dist) * bend
    c.p2x = tx
    c.p2y = ty
    c.t0 = now
    c.dur = clamp(260 + dist * 0.45, 280, 1100) / speed
  }

  /** A parked cursor the user has scrolled far away from re-enters from the nearest edge. */
  const bringIntoReach = (c: Cursor, sx: number, sy: number) => {
    const x = c.x - sx
    const y = c.y - sy
    const far = 120
    if (y < -far) c.y = sy - EDGE
    else if (y > vh + far) c.y = sy + vh + EDGE
    if (x < -far) c.x = sx - EDGE
    else if (x > vw + far) c.x = sx + vw + EDGE
  }

  /**
   * Idle cursors (nothing left to build in view) huddle together, overlapping,
   * near the right edge so visitors can read the page undisturbed. The six
   * named team members stand in front, stacked so every name tag stays readable.
   */
  const wander = (c: Cursor, sx: number, sy: number, now: number) => {
    bringIntoReach(c, sx, sy)
    // Leave room on the right for the name tags (clientWidth excludes the scrollbar).
    const cx = sx + document.documentElement.clientWidth - 170
    const cy = sy + vh / 2
    let ox: number
    let oy: number
    const named = opts.showNames && c.idx < BADGED
    if (named) {
      // Front row: a loose vertical stack, one tag per line.
      ox = (c.idx % 2) * 10 - 5
      oy = (c.idx - (BADGED - 1) / 2) * 22
      c.el.style.zIndex = '4'
    } else {
      // Everyone else: a sunflower-spiral blob behind them, packed so arrows overlap.
      const k = c.idx - (opts.showNames ? BADGED : 0)
      const r = 7 * Math.sqrt(k + 1)
      const a = k * 2.39996
      ox = Math.cos(a) * r - 18
      oy = Math.sin(a) * r * 1.6
      c.el.style.zIndex = '3'
    }
    const tx = cx + ox + (Math.random() - 0.5) * 3
    const ty = cy + oy + (Math.random() - 0.5) * 3
    const parked = Math.hypot(tx - c.x, ty - c.y) < 30
    plan(c, tx, ty, now)
    // Already in the bunch: just a slow, tiny sway.
    if (parked) c.dur = (1600 + Math.random() * 1200) / speed
    c.phase = 'wander'
  }

  // ---- Work queue: items currently in view, waiting for a cursor.
  let queue: Item[] = []
  const enqueue = (batch: Item[]) => {
    for (const it of batch) it.queued = true
    queue.push(...readingOrder(batch))
  }

  const lookahead = clamp(count, 3, 8)
  /** Take the closest of the next few queued items — keeps order, avoids criss-crossing. */
  const pick = (c: Cursor, sx: number, sy: number) => {
    const wanted = PREFERS[c.job]
    const nearest = (window: number, ok: (it: Item) => boolean) => {
      let best = -1
      let bestD = Infinity
      for (let i = 0; i < Math.min(queue.length, window); i++) {
        if (!ok(queue[i])) continue
        const p = point(queue[i], sx, sy)
        const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      return best
    }
    // Own job first (looking a bit further ahead), otherwise help with whatever is next.
    let best = nearest(lookahead * 2, (it) => wanted.includes(it.kind))
    if (best < 0) best = nearest(lookahead, () => true)
    const it = queue.splice(best, 1)[0]
    it.queued = false
    it.assigned = true
    return it
  }

  let io: IntersectionObserver | null = null
  if (opts.scroll) {
    const byEl = new Map(items.map((it) => [it.el, it]))
    io = new IntersectionObserver((entries) => {
      const sx = window.scrollX
      const sy = window.scrollY
      const batch: Item[] = []
      let left = false
      for (const e of entries) {
        const it = byEl.get(e.target)
        if (!it || it.done) continue
        it.inView = e.isIntersecting
        if (!e.isIntersecting) {
          left ||= it.queued
          continue
        }
        // Refresh geometry — layout may have shifted since the scan.
        const r = e.boundingClientRect
        Object.assign(it, { vx: r.left, vy: r.top, w: r.width, h: r.height, sx, sy })
        if (it.ph) placePh(it)
        if (!it.queued && !it.assigned) batch.push(it)
      }
      // Scrolled past before a cursor got there — it waits until it's seen again.
      if (left) {
        queue = queue.filter((it) => it.inView || ((it.queued = false), false))
      }
      if (batch.length) enqueue(batch)
    })
    for (const it of items) io.observe(it.el)
  } else {
    enqueue(items)
  }

  // ---- Effects shared by drag-drop and typing.
  const flashPlaceholder = (it: Item, color: string) => {
    const ph = it.ph
    if (!ph) return
    it.ph = null
    ph.style.setProperty('--c', color)
    ph.classList.add('is-built')
    ph.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'forwards' }).onfinish = () =>
      ph.remove()
  }
  const ripple = (c: Cursor) => {
    const r = div('swarm-ripple')
    r.style.setProperty('--c', c.color)
    r.style.transform = `translate3d(${c.x - 18}px,${c.y - 18}px,0)`
    docLayer.append(r)
    r.animate([{ scale: 0.2, opacity: 0.9 }, { scale: 1.6, opacity: 0 }], {
      duration: 520,
      easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
    }).onfinish = () => r.remove()
  }
  const press = (c: Cursor) => c.arrow.animate([{ scale: 1 }, { scale: 0.78 }, { scale: 1 }], { duration: 200, easing: 'ease-out' })

  let doneCount = 0
  opts.onProgress?.(0, items.length)
  const complete = (c: Cursor, now: number) => {
    const it = c.item!
    it.done = true
    doneCount++
    io?.unobserve(it.el)
    hideSel(c)
    c.item = null
    c.phase = 'click'
    c.t0 = now
    opts.onProgress?.(doneCount, items.length)
  }

  // ---- Drag: grab near the slot, carry the real element into place.
  const beginDrag = (c: Cursor, sx: number, sy: number, now: number) => {
    const it = c.item!
    const tgt = point(it, sx, sy)
    // Pickup point: out from the slot toward where the cursor is coming from.
    const vx = c.x - tgt.x
    const vy = c.y - tgt.y
    const d = Math.hypot(vx, vy) || 1
    const len = clamp(d * 0.5, 90, 200)
    const px = clamp(tgt.x + (vx / d) * len, sx + 24, sx + vw - 24)
    const py = clamp(tgt.y + (vy / d) * len, sy + 24, sy + vh - 24)
    c.fromX = px
    c.fromY = py
    c.toX = tgt.x
    c.toY = tgt.y
    const s = slot(it, sx, sy)
    showSel(c, it, s.x, s.y)
    plan(c, px, py, now)
    c.dur /= c.hurry
    c.phase = 'move'
  }

  const grab = (c: Cursor, now: number) => {
    const it = c.item!
    const dx = c.fromX - c.toX
    const dy = c.fromY - c.toY
    const off = `${dx}px ${dy}px`
    it.el.removeAttribute(STATE_ATTR)
    // Paused & scrubbed from the rAF loop, so element and cursor move as one.
    c.anim = it.el.animate(
      [
        { offset: 0, translate: off, opacity: 0, scale: 0.9 },
        { offset: GRAB_T / DRAG_TL, translate: off, opacity: 1, scale: 1.04 },
        { offset: 0.85, scale: 1.04 },
        { offset: 1, translate: '0px 0px', opacity: 1, scale: 1 },
      ],
      { duration: DRAG_TL, fill: 'both' },
    )
    c.anim.pause()
    c.anim.currentTime = 0
    moveSel(c, c.slotX + dx, c.slotY + dy)
    press(c)
    sfx.grab()
    c.phase = 'grab'
    c.t0 = now
    c.dur = clamp(320 + Math.hypot(dx, dy) * 1.2, 380, 800) / speed / c.hurry
  }

  const drop = (c: Cursor, now: number, sx: number, sy: number) => {
    const it = c.item!
    c.anim?.cancel()
    c.anim = null
    it.el.animate([{ scale: 1.04 }, { scale: 0.985, offset: 0.55 }, { scale: 1 }], { duration: 280, easing: 'ease-out' })
    guide(c.slotX, c.slotY, sx, sy)
    flashPlaceholder(it, c.color)
    ripple(c)
    press(c)
    sfx.crack()
    complete(c, now)
  }

  // ---- Typing: reveal the box, then type its text in with a caret.
  const beginType = (c: Cursor, now: number, sx: number, sy: number) => {
    const it = c.item!
    const nodes = textNodes(it.el)
    it.el.removeAttribute(STATE_ATTR)
    it.el.animate([{ opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1 }], { duration: 260, easing: POP_EASE })
    guide(c.slotX, c.slotY, sx, sy)
    flashPlaceholder(it, c.color)
    ripple(c)
    press(c)
    sfx.crack(0.55)

    if (!highlight || !nodes.length) {
      complete(c, now)
      return
    }
    const ends: number[] = []
    let total = 0
    for (const n of nodes) ends.push((total += n.length))
    const range = document.createRange()
    const last = nodes[nodes.length - 1]
    range.setStart(nodes[0], 0)
    range.setEnd(last, last.length)
    highlight.add(range)
    c.typing = { nodes, ends, total, range, caret: document.createRange(), shown: -1, cx: c.x, cy: c.y, ch: 16 }
    c.el.classList.add('is-typing')
    c.phase = 'type'
    c.t0 = now
    c.dur = clamp(total * 22, 300, 1600) / speed / c.hurry
  }

  const stepType = (c: Cursor, now: number, sx: number, sy: number) => {
    const ty = c.typing!
    const raw = Math.min(1, (now - c.t0) / c.dur)
    const typed = Math.floor(raw * ty.total)
    if (typed !== ty.shown) {
      ty.shown = typed
      highlight!.delete(ty.range)
      if (typed < ty.total) {
        const [n, o] = locate(ty, typed)
        ty.range.setStart(n, o)
        highlight!.add(ty.range)
      }
      sfx.tick()
      // Caret sits before the next character (or after the last one).
      const atEnd = typed >= ty.total
      const [cn, co] = locate(ty, Math.min(typed, ty.total - 1))
      ty.caret.setStart(cn, co)
      ty.caret.setEnd(cn, Math.min(co + 1, cn.length))
      const rects = ty.caret.getClientRects()
      const r = rects[rects.length - 1] ?? ty.caret.getBoundingClientRect()
      ty.cx = (atEnd ? r.right : r.left) + sx
      ty.cy = r.top + sy
      ty.ch = r.height || ty.ch
      c.caretEl.style.cssText = `display:block;height:${ty.ch}px;transform:translate3d(${ty.cx}px,${ty.cy}px,0)`
    }
    // The I-beam glides along just under the caret.
    c.x += (ty.cx + 3 - c.x) * 0.35
    c.y += (ty.cy + ty.ch * 0.6 - c.y) * 0.35
    setPos(c)
    if (raw >= 1) endType(c, now)
  }

  const endType = (c: Cursor, now: number) => {
    if (c.typing) highlight?.delete(c.typing.range)
    c.typing = null
    c.caretEl.style.display = 'none'
    c.el.classList.remove('is-typing')
    complete(c, now)
  }

  let raf = 0
  let leaving = false
  let cleaned = false
  let lastSx = sx0
  let lastSy = sy0

  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    cancelAnimationFrame(raf)
    io?.disconnect()
    window.removeEventListener('resize', onResize)
    for (const c of cursors) c.anim?.cancel()
    if (highlight) {
      highlight.clear()
      if (CSS.highlights.get(HL_NAME) === highlight) CSS.highlights.delete(HL_NAME)
    }
    for (const it of items) if (!it.done) it.el.removeAttribute(STATE_ATTR)
    fixedLayer.remove()
    docLayer.remove()
    clearPreload()
  }
  const finish = () => {
    cleanup()
    opts.onDone?.()
  }
  // A width change reflows the page and invalidates every rect, so restore
  // it now. Height-only resizes (mobile URL bar on scroll) are harmless.
  const onResize = () => {
    if (window.innerWidth !== vw) finish()
  }
  window.addEventListener('resize', onResize)

  const free = (c: Cursor) => c.phase === 'idle' || c.phase === 'wander'

  const tick = (now: number) => {
    // Read scroll first (before any writes this frame) to avoid forced layout.
    const sx = window.scrollX
    const sy = window.scrollY
    if (sx !== lastSx || sy !== lastSy) {
      docLayer.style.transform = `translate3d(${-sx}px,${-sy}px,0)`
      lastSx = sx
      lastSy = sy
    }

    // Hurry up when a backlog builds (e.g. fast scrolling).
    const hurry = clamp(queue.length / (count * 2), 1, 2.5)

    for (const c of cursors) {
      if (c.phase === 'click' && now - c.t0 >= dwell()) {
        c.phase = 'idle'
        c.nextWander = now + Math.random() * 600
      }

      if (free(c) && !leaving && now >= c.readyAt) {
        if (queue.length) {
          bringIntoReach(c, sx, sy)
          c.item = pick(c, sx, sy)
          c.hurry = hurry
          if (c.item.text && highlight && TYPES[c.job]) {
            const s = slot(c.item, sx, sy)
            showSel(c, c.item, s.x, s.y)
            const p = point(c.item, sx, sy)
            plan(c, p.x, p.y, now)
            c.dur /= hurry
            c.phase = 'move'
          } else {
            beginDrag(c, sx, sy, now)
          }
        } else if (c.phase === 'idle' && now >= c.nextWander) {
          wander(c, sx, sy, now)
        }
      }

      switch (c.phase) {
        case 'move':
        case 'wander':
        case 'leave': {
          const raw = Math.min(1, (now - c.t0) / c.dur)
          const t = c.phase === 'leave' ? easeIn(raw) : easeInOut(raw)
          const u = 1 - t
          c.x = u * u * c.p0x + 2 * u * t * c.p1x + t * t * c.p2x
          c.y = u * u * c.p0y + 2 * u * t * c.p1y + t * t * c.p2y
          setPos(c)
          if (raw >= 1) {
            if (c.phase === 'leave') c.phase = 'gone'
            else if (c.phase === 'wander') {
              c.phase = 'idle'
              c.nextWander = now + 300 + Math.random() * 1500
            } else if (c.item!.text && highlight && TYPES[c.job]) beginType(c, now, sx, sy)
            else grab(c, now)
          }
          break
        }
        case 'grab': {
          const raw = Math.min(1, (now - c.t0) / grabMs())
          c.anim!.currentTime = raw * GRAB_T
          if (raw >= 1) {
            c.phase = 'drag'
            c.t0 = now
          }
          break
        }
        case 'drag': {
          const raw = Math.min(1, (now - c.t0) / c.dur)
          const p = easeInOut(raw)
          c.x = c.fromX + (c.toX - c.fromX) * p
          c.y = c.fromY + (c.toY - c.fromY) * p
          setPos(c)
          c.anim!.currentTime = GRAB_T + p * (DRAG_TL - GRAB_T)
          // Selection box rides along with the element.
          moveSel(c, c.slotX + (c.fromX - c.toX) * (1 - p), c.slotY + (c.fromY - c.toY) * (1 - p))
          if (raw >= 1) drop(c, now, sx, sy)
          break
        }
        case 'type':
          stepType(c, now, sx, sy)
          break
      }
    }

    // Everything built → fly off and clean up. (In scroll mode, free cursors
    // drift around until more of the page scrolls into view.)
    if (!leaving && doneCount === items.length && cursors.every(free)) {
      leaving = true
      for (const c of cursors) {
        const p = exitPoint(c, sx, sy)
        plan(c, p.x, p.y, now)
        c.dur *= 0.8
        c.phase = 'leave'
      }
    }

    if (leaving && cursors.every((c) => c.phase === 'gone')) {
      finish()
      return
    }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)

  return {
    stop: cleanup,
    setSpeed(n: number) {
      speed = clamp(n || 1, 0.1, 10)
    },
  }
}

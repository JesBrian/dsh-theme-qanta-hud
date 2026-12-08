/**
 * Qan[T] HUD artwork — shared by the Host boot screen (injected as a head
 * script through `webserver/index-inject`) and the Client wallpaper (read
 * from `globalThis.__qantaHudArt`). Every drawing is original SVG geometry in
 * a 1920×1080 viewBox, measured from the reference cockpit menu.
 *
 * Two builders return inner SVG markup (no outer <svg>), each carrying its own
 * <defs> with prefixed ids so they can share one document:
 *   frame(tone)            starfield, light strips, cockpit lines and consoles
 *   hud(tone, opts)        the deployed HUD: ring, wings, labels, panels, bars
 *   idle()                 the menu state after the HUD retracts (thin ring, wordmark)
 * tone: 'boot' (bright, animated) | 'wall' (ghost layer under the shell).
 */
(() => {
  'use strict'

  const CX = 960
  const CY = 477
  const R = 245
  const FONT = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'PingFang SC','Microsoft YaHei',sans-serif"
  const INK = '#aab0bb'
  const LIGHT = '#f4f6fa'
  const DARK = '#0b0b0d'
  const CYAN = '#5ff2f0'
  const MINT = '#8ff5c0'
  const PALE = '#d4fbe6'
  const GRAY = '#9a9ea8'

  const f = (n) => Math.round(n * 100) / 100
  const rad = (d) => (d * Math.PI) / 180
  const P = (r, d) => [f(CX + r * Math.cos(rad(d))), f(CY + r * Math.sin(rad(d)))]
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const attr = (o) => [
    o.opacity !== undefined ? ` opacity="${o.opacity}"` : '',
    o.cls ? ` class="${o.cls}"` : '',
    o.transform ? ` transform="${o.transform}"` : '',
    o.id ? ` id="${o.id}"` : '',
  ].join('')

  const text = (x, y, s, o = {}) => `<text x="${f(x)}" y="${f(y)}" font-family="${FONT}" font-size="${o.size ?? 9}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? LIGHT}" text-anchor="${o.anchor ?? 'middle'}" letter-spacing="${o.ls ?? 0.4}"${o.italic ? ' font-style="italic"' : ''}${attr(o)}${o.i !== undefined ? ` style="--i:${o.i}"` : ''}>${esc(s)}</text>`
  const line = (d, o = {}) => `<path d="${d}" fill="none" stroke="${o.stroke ?? INK}" stroke-width="${o.w ?? 2}"${o.cap ? ` stroke-linecap="${o.cap}"` : ''}${o.draw ? ' pathLength="1"' : ''}${attr(o)}${o.i !== undefined ? ` style="--i:${o.i}"` : ''}/>`
  const poly = (pts, o = {}) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${o.fill ?? GRAY}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : ''}${attr(o)}/>`
  const rect = (x, y, w, h, o = {}) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${o.rx ? ` rx="${o.rx}"` : ''} fill="${o.fill ?? LIGHT}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : ''}${attr(o)}${o.i !== undefined ? ` style="--i:${o.i}"` : ''}/>`
  const circle = (cx, cy, r, o = {}) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${o.fill ?? 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 2}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${attr(o)}/>`

  /** Arc path at radius r from angle a0 to a1 (degrees, clockwise from 3 o'clock). */
  const arcPath = (r, a0, a1) => {
    const [x0, y0] = P(r, a0)
    const [x1, y1] = P(r, a1)
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0
    return `M${x0} ${y0}A${r} ${r} 0 ${large} ${a1 > a0 ? 1 : 0} ${x1} ${y1}`
  }
  /** Annular sector between radii r0 and r1. */
  const sector = (r0, r1, a0, a1, o = {}) => {
    const [x0, y0] = P(r1, a0)
    const [x1, y1] = P(r1, a1)
    const [x2, y2] = P(r0, a1)
    const [x3, y3] = P(r0, a0)
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0
    const sweep = a1 > a0 ? 1 : 0
    return `<path d="M${x0} ${y0}A${r1} ${r1} 0 ${large} ${sweep} ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 ${large} ${1 - sweep} ${x3} ${y3}Z" fill="${o.fill ?? CYAN}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : ''}${attr(o)}/>`
  }
  /** Mirror an angle across the vertical axis. */
  const mA = (a) => ((180 - a) % 360 + 360) % 360

  /** Deterministic starfield. */
  function stars(n, seed) {
    let s = seed
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
    let out = ''
    for (let i = 0; i < n; i += 1) {
      const r = rnd() < 0.8 ? 1 : 1.7
      out += `<circle cx="${Math.floor(rnd() * 1920)}" cy="${Math.floor(rnd() * 1080)}" r="${r}" opacity="${(0.25 + rnd() * 0.65).toFixed(2)}"/>`
    }
    return out
  }

  /**
   * Cockpit frame: starfield, the two light strips, pillars, header with its
   * tick ruler, rails, bracket ticks, consoles and the bottom blocks.
   * @param tone - 'boot' or 'wall'.
   * @param anim - add draw-in hooks (boot).
   */
  function frame(tone, anim = false) {
    const boot = tone === 'boot'
    const p = anim ? 'qh-d' : undefined
    const d = (i) => (anim ? { i } : {})
    const out = []
    out.push(`<defs>
<linearGradient id="qh-f-lbl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${boot ? '#eef0f4' : '#7d818b'}" stop-opacity="0"/><stop offset="${boot ? '0.1' : '0.08'}" stop-color="${boot ? '#eef0f4' : '#7d818b'}"/><stop offset="${boot ? '0.24' : '0.6'}" stop-color="${boot ? '#ffffff' : '#b4b8c0'}"/><stop offset="${boot ? '0.5' : '1'}" stop-color="${boot ? '#dfe3ea' : '#d6dae2'}"/><stop offset="1" stop-color="${boot ? '#dfe3ea' : '#d6dae2'}" stop-opacity="${boot ? 0.25 : 1}"/></linearGradient>
<linearGradient id="qh-f-lbr" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${boot ? '#eef0f4' : '#7d818b'}" stop-opacity="0"/><stop offset="${boot ? '0.1' : '0.08'}" stop-color="${boot ? '#eef0f4' : '#7d818b'}"/><stop offset="${boot ? '0.24' : '0.6'}" stop-color="${boot ? '#ffffff' : '#b4b8c0'}"/><stop offset="${boot ? '0.5' : '1'}" stop-color="${boot ? '#dfe3ea' : '#d6dae2'}"/><stop offset="1" stop-color="${boot ? '#dfe3ea' : '#d6dae2'}" stop-opacity="${boot ? 0.25 : 1}"/></linearGradient>
</defs>`)
    out.push(`<g fill="${LIGHT}">${stars(90, 11)}</g>`)
    const bw = boot ? 130 : 98
    out.push(rect(boot ? 142 : 150, 0, bw, 1080, { fill: 'url(#qh-f-lbl)', opacity: boot ? 0.92 : 0.8 }))
    out.push(rect(1920 - (boot ? 142 : 150) - bw, 0, bw, 1080, { fill: 'url(#qh-f-lbr)', opacity: boot ? 0.96 : 0.8 }))

    // Pillars (thick beams) with their labels.
    out.push(poly([[600, 29], [337, 161], [353, 193], [616, 61]], { fill: GRAY, opacity: 0.94, cls: p, ...d(0) }))
    out.push(poly([[1320, 29], [1583, 161], [1567, 193], [1304, 61]], { fill: GRAY, opacity: 0.94, cls: p, ...d(0) }))
    out.push(line('M352 172L606 40', { stroke: '#d6dae2', w: 1.5, opacity: 0.55 }))
    out.push(line('M1568 172L1314 40', { stroke: '#d6dae2', w: 1.5, opacity: 0.55 }))
    out.push(text(428, 118, 'PUSH FLOW', { size: 8.5, weight: 800, fill: '#1b2436', transform: 'rotate(-26.7 428 118)' }))
    out.push(text(505, 86, 'VERNIER', { size: 8.5, weight: 800, fill: '#1b2436', transform: 'rotate(-26.7 505 86)' }))
    out.push(text(1492, 118, 'TWIN DRIVE', { size: 8.5, weight: 800, fill: '#1b2436', transform: 'rotate(26.7 1492 118)' }))
    out.push(text(1415, 86, 'GN DRIVE', { size: 8.5, weight: 800, fill: '#1b2436', transform: 'rotate(26.7 1415 86)' }))

    // Header, notch, strut and tick ruler.
    out.push(line('M608 68V46H915V34H1005V46H1312V68', { cls: p, ...d(1) }))
    out.push(line('M681 64H1312', { w: 1.5, opacity: 0.8, cls: p, ...d(2) }))
    out.push(rect(673, 0, 14, 64, { fill: GRAY, opacity: 0.92 }))
    out.push(line('M960 99V126', { cls: p, ...d(2) }))
    let ticks = ''
    for (let x = 703; x <= 1245; x += 28) ticks += `M${x} 126V148`
    out.push(line(ticks, { w: 4, cls: p, ...d(3) }))
    out.push(text(793, 166, '36', { size: 20, weight: 700, fill: INK }))
    out.push(text(930, 166, '01', { size: 20, weight: 700, fill: INK }))
    out.push(text(1067, 166, '02', { size: 20, weight: 700, fill: INK }))
    out.push(text(1203, 166, '03', { size: 20, weight: 700, fill: INK }))
    out.push(rect(600, 126, 92, 22, { fill: '#8f949e' }))
    out.push(text(646, 141, 'GN DRIVE / GN CONDENSER', { size: 6.5, fill: '#1b2436', weight: 700 }))
    out.push(rect(1228, 126, 92, 22, { fill: '#8f949e' }))
    out.push(text(1274, 141, 'GN CONDENSER / GN DRIVE', { size: 6.5, fill: '#1b2436', weight: 700 }))
    out.push(text(714, 78, 'P-2000 · GN CONDENSER', { size: 7, fill: '#d9dde6', anchor: 'start' }))

    // Rails and diagonals.
    out.push(line('M356 203L476 363V1016', { cls: p, ...d(4) }))
    out.push(line('M1564 203L1444 363V1016', { cls: p, ...d(4) }))
    out.push(line('M315 1080V941L608 46', { cls: p, ...d(5) }))
    out.push(line('M1605 1080V941L1312 46', { cls: p, ...d(5) }))

    // Bottom blocks and console trapezoid.
    out.push(rect(310, 1016, 166, 42, { fill: '#8f949e' }))
    out.push(rect(1444, 1016, 166, 42, { fill: '#8f949e' }))
    out.push(rect(476, 1016, 157, 42, { fill: '#0e1526', stroke: INK, sw: 1.5 }))
    out.push(rect(1287, 1016, 157, 42, { fill: '#0e1526', stroke: INK, sw: 1.5 }))
    out.push(text(554, 1041, 'DRIVE OUT', { size: 7, fill: '#d9dde6' }))
    out.push(text(612, 1041, 'DRIVE 00Q 00T', { size: 7, fill: '#d9dde6' }))
    out.push(text(1308, 1041, 'DRIVE 00T 00Q', { size: 7, fill: '#d9dde6' }))
    out.push(text(1366, 1041, 'DRIVE OUT', { size: 7, fill: '#d9dde6' }))
    out.push(rect(408, 1065, 68, 15, { fill: '#8f949e' }))
    out.push(rect(1444, 1065, 68, 15, { fill: '#8f949e' }))
    out.push(text(648, 1076, '00', { size: 12, fill: INK, anchor: 'start', weight: 700 }))
    out.push(text(1272, 1076, 'CNTL', { size: 12, fill: INK, anchor: 'end', weight: 700 }))
    out.push(line('M705 780L615 1020', { cls: p, ...d(6) }))
    out.push(line('M1215 780L1305 1020', { cls: p, ...d(6) }))
    out.push(line('M705 780H1215', { opacity: 0.7, cls: p, ...d(6) }))
    out.push(rect(712, 768, 38, 20, { fill: '#8f949e' }))
    out.push(rect(1170, 768, 38, 20, { fill: '#8f949e' }))
    out.push(rect(952, 758, 16, 22, { fill: '#8f949e' }))

    // Bracket tick columns and the centre dashes.
    let bt = ''
    for (const y of [180, 281, 383, 573, 675, 776, 878, 978]) bt += `M570 ${y}H633M633 ${y}V${y + 22}M1350 ${y}H1287M1287 ${y}V${y + 22}`
    out.push(line(bt, { w: 2, cls: p, ...d(7) }))
    out.push(line('M570 477H633', { w: 3 }))
    out.push(line('M1287 477H1350', { w: 3 }))
    out.push(text(345, 480, 'GN DRIVE', { size: 7, fill: '#d9dde6', anchor: 'end' }))
    out.push(text(480, 172, 'VERNIER', { size: 7, fill: '#d9dde6', anchor: 'end' }))
    out.push(text(1575, 480, 'GN DRIVE', { size: 7, fill: '#d9dde6', anchor: 'start' }))
    out.push(text(1440, 172, 'VERNIER', { size: 7, fill: '#d9dde6', anchor: 'start' }))
    return out.join('')
  }

  /** A tilted label block that follows an arc around the ring. */
  function labelBlock(a, r, w, h, label, lines, size = 8) {
    const [x, y] = P(r, a)
    const t = `rotate(${f(a - 270)} ${x} ${y})`
    const body = lines
      ? lines.map((s, i) => text(x, y + (i - (lines.length - 1) / 2) * 11 + 3, s, { size, weight: 800, fill: '#1b2436', ls: 0.6, transform: t })).join('')
      : text(x, y + 3, label, { size, weight: 800, fill: '#1b2436', ls: 0.5, transform: t })
    return rect(x - w / 2, y - h / 2, w, h, { rx: 2.5, transform: t }) + body
  }

  /** A far-side data sheet laid over the light strip; dir = 1 left, -1 right. */
  function sheet(dir, y0, y1, title, rows, values, bullets) {
    const X = (x) => (dir > 0 ? x : 1920 - x)
    const anchor = dir > 0 ? 'start' : 'end'
    const rot = (x, y) => `${f(12 * dir)} ${f(X(x))} ${f(y)}`
    const out = []
    out.push(line(`M${X(28)} ${y0}L${X(212)} ${y0 + 40}`, { stroke: DARK, w: 13 }))
    out.push(text(X(36), y0 + 10, title, { size: 8.5, weight: 800, anchor, transform: rot(36, y0 + 10) }))
    out.push(line(`M${X(28)} ${y0 + 16}L${X(212)} ${y0 + 56}`, { stroke: '#e9ecf1', w: 5 }))
    out.push(text(X(36), y0 + 26, 'STATUS / CONDITION', { size: 6, fill: '#1b2436', anchor, transform: rot(36, y0 + 26) }))
    const n = rows
    for (let i = 0; i < n; i += 1) {
      const y = y0 + 40 + i * 9
      if (y > y1 - 8) break
      out.push(text(X(34), y, `${['E-CARBON', 'OPTICAL', 'DEFORM', 'GN COND', 'TWIN DRIVE', 'PARTICLE', 'CONDENSOR', 'ARMOR', 'FRAME', 'DRIVE', 'SYSTEM', 'SENSOR', 'RELAY', 'BUFFER'][i % 14]} ${String(i + 1).padStart(2, '0')}  ${(i * 37 % 90 + 10)}.${i % 10}`, { size: 6.5, fill: '#111827', anchor, opacity: 0.9 }))
    }
    if (values) {
      values.forEach(([label, y, block], k) => {
        if (block) {
          out.push(rect(X(dir > 0 ? 186 : 204), y - 8, 26, 9, { fill: CYAN }))
          out.push(text(X(200), y, label, { size: 6, fill: DARK, weight: 800, anchor: 'middle' }))
        } else {
          out.push(text(X(212), y, label, { size: 6.5, fill: '#111827', anchor: dir > 0 ? 'end' : 'start' }))
        }
        void k
      })
    }
    if (bullets) {
      for (let y = y0 + 40; y < y1 - 10; y += 20) {
        out.push(circle(X(210), y, 2.4, { fill: '#111827' }))
        out.push(text(X(204), y + 2.5, ['OCCUPATION', 'MODE CHANGE', 'DAMAGE 00', 'OUTPUT 100'][Math.round((y - y0) / 20) % 4], { size: 6.5, fill: '#111827', anchor: dir > 0 ? 'end' : 'start' }))
      }
      out.push(line(`M${X(214)} ${y0 + 44}V${y1 - 12}`, { stroke: '#111827', w: 1.5 }))
    }
    out.push(line(`M${X(28)} ${y1}L${X(212)} ${y1}`, { stroke: DARK, w: 4 }))
    return out.join('')
  }

  /** Tilted stack of cyan / mint readout bars beside a wing; dir = 1 left. */
  function readoutBars(dir) {
    const boxes = [[490, 238, 40, 35], [460, 250, 45, 35], [443, 285, 57, 33], [468, 318, 50, 30], [435, 345, 75, 30], [455, 375, 50, 20]]
    const labels = ['GN DRIVE 01', 'SHIELD 01', 'CONDENSER', 'TWIN DRIVE 2', 'PARTICLE TANK', 'OUTPUT']
    return boxes.map(([x, y, w, h], i) => {
      const cx = dir > 0 ? x + w / 2 : 1920 - x - w / 2
      const t = `rotate(${f(-14 * dir)} ${f(cx)} ${f(y + h / 2)})`
      return rect(dir > 0 ? x : 1920 - x - w, y, w, h, { rx: 3, fill: i < 4 ? (i === 1 ? '#7ff0f8' : CYAN) : MINT, transform: t })
        + text(cx, y + h / 2 + 2.5, labels[i], { size: 6, fill: DARK, weight: 800, transform: t })
    }).join('')
  }

  /** Dense readout text between a wing and the ring; dir = 1 left. */
  function densePanel(dir) {
    const X = (x) => (dir > 0 ? x : 1920 - x)
    const anchor = dir > 0 ? 'start' : 'end'
    const out = []
    for (const [y, s] of [[250, 'DETAIL OF TWIN DRIVE'], [402, 'DETAIL OF TWIN DRIVE']]) {
      out.push(line(`M${X(585)} ${y + 2}L${X(655)} ${y - 6}`, { stroke: DARK, w: 9 }))
      out.push(text(X(620), y + 1, s, { size: 6, fill: LIGHT, weight: 800, transform: `rotate(${f(-7 * dir)} ${f(X(620))} ${f(y + 1)})` }))
    }
    for (let i = 0; i < 14; i += 1) {
      const y = 266 + i * 9.5
      out.push(text(X(598), y, `${['GN', 'DRIVE', 'TWIN', 'SYNC', 'RATE', 'OUTPUT', 'PARTICLE', 'COND', 'TANK', 'MODE', 'LINK', 'EDGE', 'VEDA', 'SYS'][i]} ${(i * 13 % 97).toString().padStart(2, '0')}.${i % 10}%`, { size: 6.5, fill: i % 4 === 1 ? CYAN : '#c9ccd4', anchor, opacity: 0.9 }))
      if (i % 4 === 2) out.push(rect(dir > 0 ? 650 : 1920 - 676, y - 6, 26, 6, { fill: CYAN, opacity: 0.85 }))
    }
    return out.join('')
  }

  /**
   * The deployed HUD.
   * @param tone - 'boot' or 'wall'.
   * @param opts - { center: include the ring-centre text and slabs; anim: add pop-in hooks }.
   */
  function hud(tone, opts = {}) {
    const anim = opts.anim === true
    const g = (i, markup) => (anim ? `<g class="qh-p" style="--i:${i}">${markup}</g>` : markup)
    const out = []
    out.push(`<defs>
<radialGradient id="qh-h-glow" cx="50%" cy="44%" r="50%"><stop offset="0" stop-color="#2d5bc4" stop-opacity=".95"/><stop offset=".45" stop-color="#17328a" stop-opacity=".6"/><stop offset="1" stop-color="#0a1436" stop-opacity="0"/></radialGradient>
<linearGradient id="qh-h-wl" x1="0" y1="197" x2="0" y2="370" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6cc4ff"/><stop offset=".55" stop-color="#5ff2f0"/><stop offset="1" stop-color="#7ff0f0"/></linearGradient>
<linearGradient id="qh-h-wl2" x1="0" y1="560" x2="0" y2="880" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8ff5c0"/><stop offset="1" stop-color="#d4fbe6"/></linearGradient>
<linearGradient id="qh-h-fan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fc9f0"/><stop offset="1" stop-color="#5ff2f0"/></linearGradient>
<linearGradient id="qh-h-vio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b86ff"/><stop offset="1" stop-color="#9fd0ff"/></linearGradient>
<linearGradient id="qh-h-cb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a7bff"/><stop offset="1" stop-color="#5ff2f0"/></linearGradient>
</defs>`)
    out.push(rect(0, 0, 1920, 1080, { fill: 'url(#qh-h-glow)', cls: anim ? 'qh-glow' : undefined }))

    // Black visor arc and its end blocks.
    out.push(g(1, line(arcPath(470, 237, 303), { stroke: DARK, w: 12, opacity: 0.92 })
      + rect(P(470, 237)[0] - 8, P(470, 237)[1] - 7, 16, 14, { fill: LIGHT, transform: `rotate(-33 ${P(470, 237)[0]} ${P(470, 237)[1]})` })
      + rect(P(470, 303)[0] - 8, P(470, 303)[1] - 7, 16, 14, { fill: LIGHT, transform: `rotate(33 ${P(470, 303)[0]} ${P(470, 303)[1]})` })))

    // Label arcs.
    const upper = [[253.5, 58, 20, 'SESSIONS'], [261, 58, 20, 'TOOLS'], [270, 60, 46, null], [279, 58, 20, 'SKILLS'], [286.5, 58, 20, 'AGENTS']]
    out.push(g(2, upper.map(([a, w, h, l]) => labelBlock(a, 435, w, h, l, l ? null : ['DEEPSEEK', 'HARNESS'])).join('')))
    out.push(g(3, [[253.5, 'COMPACT'], [262, 'WORKSPACE'], [270, 'APPROVAL'], [278, 'MCP'], [288.6, 'SESSION LOG']].map(([a, l]) => labelBlock(a, 382, 62, 20, l, null, 7)).join('')
      + [[250, 'TWIN DRIVE'], [259.5, 'HOST'], [280.5, 'CLIENT'], [292, 'TWIN DRIVE']].map(([a, l]) => labelBlock(a, 408, 56, 20, l, null, 7)).join('')))
    out.push(g(3, rect(785, 74, 22, 9, { fill: CYAN, transform: 'rotate(-30 796 78)' }) + rect(1113, 74, 22, 9, { fill: CYAN, transform: 'rotate(30 1124 78)' })
      + rect(802, 122, 22, 9, { fill: CYAN, transform: 'rotate(-22 813 126)' }) + rect(1096, 122, 22, 9, { fill: CYAN, transform: 'rotate(22 1107 126)' })
      + [[728, 78], [735, 98], [745, 118], [758, 138]].map(([x, y]) => rect(x, y, 22, 22, { rx: 2, fill: '#eef0f4' }) + rect(1920 - x - 22, y, 22, 22, { rx: 2, fill: '#eef0f4' })).join('')))

    // Ring with glow and the top tick.
    out.push(g(0, circle(CX, CY, R, { stroke: LIGHT, sw: 16, opacity: 0.18 })
      + (anim ? `<circle class="qh-ring" cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${LIGHT}" stroke-width="4.5" pathLength="1"/>` : circle(CX, CY, R, { stroke: LIGHT, sw: 4.5 }))
      + line(`M${CX} 210V232`, { stroke: LIGHT, w: 5 })))

    // Centre text and slabs (boot only).
    if (opts.center) {
      out.push(g(6, text(CX, 452, 'DSH', { size: 50, weight: 900, italic: true, ls: 3 })
        + text(CX, 477, 'DEEPSEEK HARNESS', { size: 13, weight: 700, ls: 4 })
        + text(CX, 495, 'SYSTEM CHECK', { size: 19, weight: 800, ls: 5 })
        + rect(915, 502, 90, 14, { rx: 3, fill: DARK }) + text(CX, 512, 'ALL SYSTEMS LINK', { size: 8, weight: 800, italic: true, ls: 1 })))
      const slab = (dir) => {
        const X = (x) => (dir > 0 ? x : 1920 - x)
        const cells = [[795, 318, 838, 305, 860, 345, 816, 358], [770, 352, 812, 340, 833, 378, 790, 391], [810, 362, 852, 350, 872, 388, 830, 400], [843, 372, 878, 362, 896, 392, 860, 402]]
        return cells.map((c, i) => poly([c.slice(0, 2), c.slice(2, 4), c.slice(4, 6), c.slice(6, 8)].map(([x, y]) => [X(x), y]), { fill: '#6f7263', stroke: '#3b3d33', sw: 1, opacity: 0.85 })
          + text(X(c[0] + 24), c[1] + 28, `0${i + 1}`, { size: 7, fill: LIGHT, weight: 800 })).join('')
          + poly([[X(760), 384], [X(894), 432], [X(894), 440], [X(760), 392]], { fill: '#d9dde6' })
          + poly([[X(822), 310], [X(832), 304], [X(912), 408], [X(902), 414]], { fill: DARK })
          + text(X(866), 360, 'HARNESS STATUS', { size: 6, fill: LIGHT, weight: 800, transform: `rotate(${53 * dir} ${f(X(866))} 360)` })
      }
      out.push(g(5, slab(1) + slab(-1)))
    }

    // DEPLOY MODE labels, guide lines and the grey bars.
    out.push(g(4, rect(663, 458, 70, 11, { rx: 2, fill: DARK }) + text(698, 466.5, 'DEPLOY MODE', { size: 8, weight: 800, italic: true, ls: 0.6 })
      + line('M663 471H850', { stroke: '#d9dde6', w: 2.5 }) + line('M663 478L885 492', { stroke: DARK, w: 2.5 })
      + rect(1072, 465, 70, 11, { rx: 2, fill: DARK }) + text(1107, 473.5, 'DEPLOY MODE', { size: 8, weight: 800, italic: true, ls: 0.6 })
      + line('M1143 472H1260', { stroke: '#d9dde6', w: 2.5 }) + line('M1143 480L1260 490', { stroke: DARK, w: 2.5 })
      + line('M683 573L858 505', { stroke: '#c9ccd4', w: 11 }) + text(700, 572, 'CAMERA', { size: 6, fill: DARK, weight: 800, transform: 'rotate(-19 700 572)' })
      + line('M1242 575L1068 510', { stroke: '#c9ccd4', w: 11 }) + text(1225, 574, 'CAMERA', { size: 6, fill: DARK, weight: 800, transform: 'rotate(19 1225 574)' })))

    // Blue fan bars: a fan from a virtual centre inside the ring, longer toward the bottom.
    const fan = []
    ;[[157, 100, 180], [152, 98, 192], [147, 96, 204], [142, 94, 216], [137, 92, 226], [131, 88, 232], [125, 85, 236]].forEach(([a, d0, d1], i) => {
      for (const side of [1, -1]) {
        const ang = side > 0 ? a : mA(a)
        const c = side > 0 ? 900 : 1020
        const x0 = f(c + d0 * Math.cos(rad(ang)))
        const y0 = f(500 + d0 * Math.sin(rad(ang)))
        const x1 = f(c + d1 * Math.cos(rad(ang)))
        const y1 = f(500 + d1 * Math.sin(rad(ang)))
        fan.push(line(`M${x0} ${y0}L${x1} ${y1}`, { stroke: i < 5 ? 'url(#qh-h-fan)' : 'url(#qh-h-vio)', w: 9, cap: 'round' }))
      }
    })
    out.push(g(7, fan.join('')))
    out.push(g(7, line('M790 700L890 552', { stroke: DARK, w: 7 }) + text(842, 630, 'SYNC', { size: 6, fill: LIGHT, weight: 800, transform: 'rotate(-56 842 630)' })
      + line('M1145 705L1032 555', { stroke: DARK, w: 7 }) + text(1082, 634, 'SYNC', { size: 6, fill: LIGHT, weight: 800, transform: 'rotate(56 1082 634)' })))

    // Wings: upper cyan band, lower mint band with its wide end block.
    const wing = (dir) => {
      const a = (v) => (dir > 0 ? v : mA(v))
      const [lo, hi] = dir > 0 ? [196, 221] : [mA(221), mA(196)]
      const [ml, mh] = dir > 0 ? [128, 168] : [mA(168), mA(128)]
      const [el, eh] = dir > 0 ? [118, 131] : [mA(131), mA(118)]
      const sep = []
      for (const s of [206, 214]) sep.push(line(`M${P(385, a(s)).join(' ')}L${P(425, a(s)).join(' ')}`, { stroke: '#0e1526', w: 1.5, opacity: 0.6 }))
      return sector(385, 425, lo, hi, { fill: 'url(#qh-h-wl)' }) + sector(425, 437, a(210), a(221), { fill: '#55585f' }) + sep.join('')
        + sector(435, 480, ml, mh, { fill: 'url(#qh-h-wl2)' }) + sector(395, 480, el, eh, { fill: PALE, stroke: '#1b2436', sw: 1.5 })
        + line(`M${P(395, a(124)).join(' ')}L${P(480, a(124)).join(' ')}`, { stroke: '#1b2436', w: 1.5 })
        + rect(P(457, a(166))[0] - 24, P(457, a(166))[1] - 5, 48, 10, { fill: '#eef0f4', transform: `rotate(${f(a(166))} ${P(457, a(166))[0]} ${P(457, a(166))[1]})` })
    }
    out.push(g(2, wing(1) + wing(-1)))

    // Readouts beside the wings and the dense panels next to the ring.
    const panel = (dir) => {
      const X = (x) => (dir > 0 ? x : 1920 - x)
      const t = `rotate(${f(38 * dir)} ${f(X(440))} 190)`
      const block = `<g transform="rotate(${f(-16 * dir)} ${f(X(427))} 225)">${['E-CARBON ARMOR', 'OPTICAL CAMO', 'DEFORM FRAME', 'GN CONDENSER', 'TWIN DRIVE'].map((s, i) => text(X(427), 196 + i * 13, s, { size: 6, fill: '#1b2436' })).join('')}</g>`
      return line(`M${X(410)} 163L${X(468)} 210`, { stroke: DARK, w: 11 }) + text(X(440), 190, 'HARNESS STATUS', { size: 7, fill: LIGHT, weight: 800, transform: t })
        + poly([[X(400), 190], [X(445), 178], [X(452), 252], [X(407), 264]], { fill: '#e9ecf1' }) + block
        + readoutBars(dir)
        + [408, 420, 432].map((y, i) => text(X(427), y, ['SPEC 001', 'OUTPUT 97%', 'SYNC 100'][i], { size: 6, fill: '#c9ccd4' })).join('')
        + densePanel(dir)
    }
    out.push(g(5, panel(1) + panel(-1)))

    // Far-side data sheets and the 387 / 500 readouts.
    out.push(g(8, sheet(1, 200, 380, 'TOKEN BUDGET', 16, [['STATUS', 262], ['CONDITION', 280], ['OK', 296, true], ['NEXT', 330], ['0.00', 348], ['OK', 364, true]])
      + sheet(1, 440, 600, 'PERMISSION MODE', 6, null, true) + sheet(1, 640, 700, 'SESSION DATA', 4)
      + sheet(-1, 200, 380, 'TOKEN BUDGET', 16, [['STATUS', 262], ['CONDITION', 280], ['OK', 296, true], ['NEXT', 330], ['0.00', 348], ['OK', 364, true]])
      + sheet(-1, 440, 600, 'PERMISSION MODE', 6, null, true) + sheet(-1, 640, 700, 'SESSION DATA', 4)))
    const readout = (dir) => {
      const X = (x) => (dir > 0 ? x : 1920 - x)
      const anchor = dir > 0 ? 'start' : 'end'
      const rows = ['LEFT ARM 2   OK', 'TWIN DRIVE   100%', 'GN DRIVE     SYNC', 'PARTICLE     97%', 'GN COND      OK', 'SHIELD       01', 'CAMERA       ON', 'LINK EDGE    12', 'VEDA         SYS', 'OUTPUT       387']
      return line(`M${X(350)} 481L${X(480)} 489`, { stroke: DARK, w: 11 }) + text(X(356), 487, 'TOKEN BUDGET', { size: 8, weight: 800, anchor, transform: `rotate(${f(4.4 * dir)} ${f(X(356))} 487)` })
        + line(`M${X(350)} 495L${X(480)} 503`, { stroke: '#e9ecf1', w: 4 }) + line(`M${X(350)} 506L${X(470)} 510`, { stroke: DARK, w: 5 })
        + (dir > 0 ? text(357, 533, '387', { size: 40, weight: 900, italic: true, fill: CYAN, anchor: 'start', ls: 1 }) : '')
        + text(X(483), 533, '/ 500', { size: 28, weight: 800, fill: '#d9dde6', anchor })
        + rect(dir > 0 ? 365 : 1920 - 413, 545, 48, 10, { rx: 2, fill: CYAN }) + text(X(389), 553, 'RELAY', { size: 6.5, fill: DARK, weight: 800 })
        + rows.map((s, i) => text(X(365), 570 + i * 11, s, { size: 6.5, fill: '#c9ccd4', anchor, opacity: 0.85 })).join('')
    }
    out.push(g(9, readout(1) + readout(-1)))

    // Bottom: arc label, gauge, caption (boot only), cyan tabs, mint panels.
    out.push(g(6, (opts.caption ? line(arcPath(232, 72, 108), { stroke: DARK, w: 14 }) + text(CX, 703, 'DEEPSEEK HARNESS · BOOT SEQUENCE', { size: 7, fill: LIGHT, weight: 700, ls: 1 })
      + line('M948 712H986', { stroke: LIGHT, w: 2 }) + line('M966 712V722', { stroke: LIGHT, w: 2 })
      + rect(956, 729, 22, 13, { fill: '#55585f' }) + rect(942, 744, 50, 29, { fill: '#55585f' }) + rect(948, 773, 10, 45, { fill: '#55585f' }) + rect(970, 773, 12, 45, { fill: '#55585f' }) + rect(993, 727, 20, 91, { fill: '#3e4148' })
      + text(CX, 862, 'EMERGENCY MODE', { size: 7, fill: '#c9ccd4' }) + text(CX, 885, 'DSH-00Q SYSTEM', { size: 20, weight: 800, fill: '#c9ccd4', ls: 3 })
      + rect(940, 892, 40, 12, { fill: DARK }) + text(CX, 901, 'START', { size: 7.5, fill: LIGHT, weight: 800, ls: 1 }) : '')))
    out.push(g(7, poly([[805, 793], [835, 800], [833, 828], [803, 821]], { fill: CYAN }) + poly([[880, 815], [920, 822], [918, 905], [878, 898]], { fill: 'url(#qh-h-cb)' })
      + poly([[1115, 800], [1145, 793], [1147, 821], [1117, 828]], { fill: CYAN }) + poly([[1000, 822], [1040, 815], [1042, 898], [1002, 905]], { fill: 'url(#qh-h-cb)' })
      + line('M708 813L753 900', { stroke: DARK, w: 5 }) + line('M1212 813L1167 900', { stroke: DARK, w: 5 })
      + [[1, 648, 750], [-1, 648, 750]].map(([dir, x, y]) => {
        const X = (v) => (dir > 0 ? v : 1920 - v)
        return poly([[X(x), y], [X(x + 94), y + 18], [X(x + 94), y + 120], [X(x + 2), y + 116]], { fill: PALE, stroke: '#1b2436', sw: 1.5 })
          + line(`M${X(x)} ${y + 50}L${X(x + 94)} ${y + 62}`, { stroke: '#1b2436', w: 1.5 }) + line(`M${X(x + 42)} ${y + 10}L${X(x + 47)} ${y + 120}`, { stroke: '#1b2436', w: 1.5 })
          + text(X(x + 24), y + 36, 'GN DRIVE', { size: 6.5, fill: '#1b2436', weight: 800, transform: `rotate(${f(8 * dir)} ${f(X(x + 24))} ${f(y + 36)})` })
          + text(X(x + 70), y + 90, '00 Q', { size: 8, fill: '#1b2436', weight: 800 })
      }).join('')))
    return out.join('')
  }

  /**
   * The menu state after the HUD retracts: the thin centre ring with its
   * three ticks and `[ ]`, and the wordmark in the bottom console.
   */
  function idle() {
    const ring = '#c9ccd4'
    return `<defs><linearGradient id="qh-i-logo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8ff5c0"/><stop offset=".5" stop-color="#5ff2f0"/><stop offset="1" stop-color="#4fa8ff"/></linearGradient></defs>`
      + circle(CX, CY, R, { stroke: ring, sw: 1.6, opacity: 0.9 })
      + line(`M${CX - 5} 232H${CX + 5}M${CX - 250} ${CY}H${CX - 240}M${CX + 240} ${CY}H${CX + 250}`, { stroke: ring, w: 2.2, opacity: 0.9 })
      + text(CX, CY + 5, '[ ]', { size: 14, fill: ring, ls: 2, weight: 600 })
      + text(CX, 852, '00', { size: 15, weight: 800, fill: '#aab0bb' })
      + text(CX, 912, 'DSH', { size: 78, weight: 900, italic: true, ls: 3, fill: 'url(#qh-i-logo)' })
      + text(CX, 940, 'DEEPSEEK HARNESS', { size: 14, weight: 700, ls: 5, fill: '#c9ccd4' })
      + text(CX, 960, '— AGENT HARNESS · 00Q —', { size: 9, ls: 2, fill: '#8f949e' })
  }

  globalThis.__qantaHudArt = { frame, hud, idle, CX, CY, R }
})();

/**
 * Host half of the Qan[T] HUD theme.
 *
 * Contributes rows to the Web shell's boot HTML through `webserver/index-inject`:
 * the frame artwork (as data URIs) and the live plugin configuration as globals,
 * and — while the boot animation is enabled — a head stylesheet, the
 * fixed-position HUD overlay right after `<body>`, and a body script that
 * dismisses the overlay once the React shell has mounted (or on any key or
 * click).
 *
 * The artwork is real frames extracted from the reference cockpit recording,
 * with the uploader watermark removed by mirroring the clean half of the
 * symmetric frame. The Client half (client.js) owns everything that needs the
 * running app: the palette override layer and the cockpit wallpaper.
 *
 * This build is intended for local use only: keep the original reference and
 * credit the source; do not redistribute these frames in a published theme.
 */

import { readFileSync } from 'node:fs'

/** Stable Cordis plugin name. */
export const name = 'qanta-hud-theme'

/** Settings the Client half reads through `globalThis.__qantaHudConfig`. */
const DEFAULTS = Object.freeze({ chatBackground: 'menu', veil: 60, boot: true })

// schemastery ships with DSH; resolve it lazily so a composition that cannot
// intercept the bare request still loads the plugin with the default settings.
let z
try { ({ default: z } = await import('@deepseek-ai/schemastery')) } catch { z = undefined }

/** Row configuration, edited from the bundle's page in Plugins. */
export const Config = z?.object({
  chatBackground: z.union(['menu', 'hud', 'off']).default(DEFAULTS.chatBackground).description('Conversation background: menu = the fully-deployed HUD (default); hud = deployed HUD with a stronger idle-cockpit underlay; off = plain navy'),
  veil: z.number().step(5).min(0).max(100).default(DEFAULTS.veil).description('How opaque the ground surface is over the wallpaper, in percent (lower = wallpaper more visible)'),
  boot: z.boolean().default(DEFAULTS.boot).description('Play the HUD boot animation while the shell loads'),
})

/** Boot-screen strings come from the bundle's locale files; the script picks by browser language. */
const BOOT_STRINGS = Object.fromEntries(['en', 'zh'].map((code) => {
  const url = new URL(`./locale/${code}.json`, import.meta.url)
  const locale = JSON.parse(readFileSync(url, 'utf8'))
  return [code, locale.boot]
}))

/** Read a packaged asset and encode it as a data URI for the browser. */
const assetUri = (file, mime) => {
  const buf = readFileSync(new URL(`./assets/${file}`, import.meta.url))
  return `data:${mime};base64,${buf.toString('base64')}`
}

/**
 * Shared frame data: the fully-deployed still shown from the very first paint
 * of the boot overlay, plus the idle still used by the Client wallpaper.
 */
const FRAMES = Object.freeze({
  deployed: assetUri('frame-deployed.webp', 'image/webp'),
  idle: assetUri('frame-idle.webp', 'image/webp'),
})

/**
 * The boot overlay: the fully-deployed HUD is on screen from the first frame —
 * no black lead-in, no cut to an empty cockpit. It simply holds until the
 * shell mounts, then fades out.
 */
function bootHtml() {
  return `<div id="qanta-hud-boot" aria-hidden="true"><div class="qh-hold"></div><button type="button" class="qh-hint"></button></div>`
}

/**
 * Head stylesheet: navy canvas from the very first paint, the deployed frame
 * filling the overlay immediately, the exit fade, and a CSS failsafe that
 * hides the overlay if the script never runs.
 */
const BOOT_CSS = `#qanta-hud-boot{position:fixed;inset:0;z-index:2147483646;margin:0;display:grid;place-items:center;pointer-events:auto;user-select:none;cursor:progress;color:#fff;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif;background:#070d1f;animation:qh-failsafe .6s ease-in 12s forwards}
#qanta-hud-boot .qh-hold{position:absolute;inset:0;width:100%;height:100%;display:block;background-image:url("${FRAMES.deployed}");background-position:center;background-repeat:no-repeat;background-size:cover}
#qanta-hud-boot[data-phase=exit]{pointer-events:none;cursor:default;animation:qh-out .55s cubic-bezier(.4,0,.6,1) forwards}
@keyframes qh-failsafe{to{opacity:0;visibility:hidden}}
@keyframes qh-out{to{opacity:0}}
.qh-hint{position:absolute;bottom:28px;left:0;right:0;z-index:2;margin:0 auto;width:max-content;appearance:none;border:0;background:none;padding:8px 14px;border-radius:6px;font:inherit;font-size:12px;letter-spacing:.28em;text-indent:.28em;color:rgb(255 255 255 / .78);cursor:pointer;opacity:0;animation:qh-fade .5s ease-out .6s forwards}
.qh-hint:hover,.qh-hint:focus-visible{color:#fff;background:rgb(255 255 255 / .1);outline:none}
@keyframes qh-fade{to{opacity:1}}
@media (prefers-reduced-motion:reduce){#qanta-hud-boot *,#qanta-hud-boot[data-phase=exit]{animation-duration:.01ms!important;animation-delay:0ms!important}#qanta-hud-boot{animation:qh-failsafe .01ms linear 12s forwards}}`

/**
 * Body script: hold the overlay for a minimum beat, then fade it as soon as
 * `#root` receives its first child. Any key or pointer press skips the wait;
 * after a long stall the hint explains how to continue instead of leaving a
 * blank canvas behind a vanished boot screen. A reload within the same tab
 * plays a short beat only, and the stylesheet hides the overlay by itself
 * should this script never run.
 */
const BOOT_SCRIPT = `(() => {
  const el = document.getElementById('qanta-hud-boot')
  if (!el) return
  const strings = ${JSON.stringify(BOOT_STRINGS).replaceAll('<', '\\u003c')}
  const zh = (navigator.language || '').toLowerCase().startsWith('zh')
  const text = zh ? strings.zh : strings.en
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  let seen = false
  try { seen = sessionStorage.getItem('qh-seen') === '1'; sessionStorage.setItem('qh-seen', '1') } catch {}
  const MIN = reduced ? 0 : seen ? 700 : 2300
  const STALL = 9000
  const hint = el.querySelector('.qh-hint')
  if (hint) hint.textContent = text.skip
  const start = performance.now()
  let done = false
  let obs = null
  const exit = () => {
    if (done) return
    done = true
    if (obs) obs.disconnect()
    window.removeEventListener('keydown', exit, true)
    window.removeEventListener('pointerdown', exit, true)
    window.setTimeout(() => {
      el.setAttribute('data-phase', 'exit')
      window.setTimeout(() => el.remove(), 700)
    }, Math.max(0, MIN - (performance.now() - start)))
  }
  const watch = () => {
    const root = document.getElementById('root')
    if (!root || root.firstElementChild) { exit(); return }
    obs = new MutationObserver(() => { if (root.firstElementChild) exit() })
    obs.observe(root, { childList: true })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch, { once: true })
  else watch()
  window.addEventListener('keydown', exit, true)
  window.addEventListener('pointerdown', exit, true)
  window.setTimeout(() => {
    if (done || !hint) return
    hint.textContent = text.stall
  }, STALL)
})()`

/**
 * Contribute the rows to every index render.
 * @param ctx - Host plugin context.
 * @param config - validated row configuration (defaults when no schema is available).
 */
export function apply(ctx, config) {
  const cfg = { ...DEFAULTS, ...(config ?? {}) }
  if (!['menu', 'hud', 'off'].includes(cfg.chatBackground)) cfg.chatBackground = DEFAULTS.chatBackground
  if (!(typeof cfg.veil === 'number' && cfg.veil >= 0 && cfg.veil <= 100)) cfg.veil = DEFAULTS.veil
  ctx.on('webserver/index-inject', (table) => {
    table.push(
      { kind: 'global', name: '__qantaHudConfig', value: cfg },
      { kind: 'global', name: '__qantaHudFrames', value: FRAMES },
    )
    if (cfg.boot) {
      table.push(
        { kind: 'style', text: BOOT_CSS },
        { kind: 'html', placement: 'body', html: bootHtml() },
        { kind: 'script', placement: 'body', text: BOOT_SCRIPT },
      )
    }
  })
}

/** Expose the raw frame URIs so a local preview generator can reuse them. */
export { FRAMES }

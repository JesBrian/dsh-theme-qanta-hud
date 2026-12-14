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
 */

import { readFileSync } from 'node:fs'

/** Stable Cordis plugin name. */
export const name = 'qanta-hud-theme'

/** Settings the Client half reads through `globalThis.__qantaHudConfig`. */
const DEFAULTS = Object.freeze({ chatBackground: 'menu', veil: 60, blur: 4, boot: true })

// The Config schema is what DSH reads for the bundle's Settings page; it only
// recognises schemastery (a schema carrying `Symbol.for("schemastery")`), so a
// zod schema would be reported as `unsupported`. schemastery is a declared
// dependency, as in the stock bundles; the import stays dynamic so that a
// profile where it has not been installed yet still loads the theme with the
// default settings instead of failing the whole module.
let z
try { ({ default: z } = await import('@deepseek-ai/schemastery')) } catch { z = undefined }

/** Row configuration, edited from the bundle's page in Plugins. */
export const Config = z?.object({
  chatBackground: z.union(['menu', 'hud', 'off']).default(DEFAULTS.chatBackground).description('对话背景：menu = 仅驾驶舱线框（默认）；hud = 展开 HUD 叠加驾驶舱；off = 纯深蓝'),
  veil: z.number().step(5).min(0).max(100).default(DEFAULTS.veil).description('不透明度：底色盖住壁纸的程度（数值越低，壁纸越清晰）'),
  blur: z.number().step(1).min(0).max(20).default(DEFAULTS.blur).description('壁纸模糊度（像素，0 = 清晰；进入应用后首页与对话都会模糊）'),
  boot: z.boolean().default(DEFAULTS.boot).description('加载时播放 HUD 启动动画'),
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
 * Shared frame data: the boot clip (MP4 + WebM sources) plus the still frames
 * used by the Client wallpaper. The clip is the real 1080p deploy sequence —
 * no frame stepping, so it stays sharp and fluid at any window size.
 */
const FRAMES = Object.freeze({
  bootMp4: assetUri('boot.mp4', 'video/mp4'),
  bootWebm: assetUri('boot.webm', 'video/webm'),
  deployed: assetUri('frame-deployed.webp', 'image/webp'),
  idle: assetUri('frame-idle.webp', 'image/webp'),
})

/**
 * The boot overlay: the HUD deploy clip plays once at native 1080p, then the
 * fully-deployed still holds underneath while the shell mounts.
 */
function bootHtml() {
  return `<div id="qanta-hud-boot" aria-hidden="true"><video class="qh-sequence" autoplay muted playsinline preload="auto"><source src="${FRAMES.bootWebm}" type="video/webm"><source src="${FRAMES.bootMp4}" type="video/mp4"></video><div class="qh-hold"></div><button type="button" class="qh-hint"></button></div>`
}

/**
 * Head stylesheet: navy canvas from the very first paint, the full-resolution
 * deploy clip on top of a matching still (so playback hands off seamlessly),
 * the exit fade, and a CSS failsafe that hides the overlay if the script never
 * runs.
 */
const BOOT_CSS = `#qanta-hud-boot{position:fixed;inset:0;z-index:2147483646;margin:0;display:grid;place-items:center;pointer-events:auto;user-select:none;cursor:progress;color:#fff;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif;background:#070d1f;animation:qh-failsafe .6s ease-in 12s forwards}
#qanta-hud-boot .qh-hold,#qanta-hud-boot .qh-sequence{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;background-position:center;background-repeat:no-repeat;background-size:cover}
#qanta-hud-boot .qh-hold{background-image:url("${FRAMES.deployed}")}
#qanta-hud-boot .qh-sequence{z-index:1}
#qanta-hud-boot[data-phase=exit]{pointer-events:none;cursor:default;animation:qh-out .55s cubic-bezier(.4,0,.6,1) forwards}
@keyframes qh-failsafe{to{opacity:0;visibility:hidden}}
@keyframes qh-out{to{opacity:0}}
.qh-hint{position:absolute;bottom:28px;left:0;right:0;z-index:2;margin:0 auto;width:max-content;appearance:none;border:0;background:none;padding:8px 14px;border-radius:6px;font:inherit;font-size:12px;letter-spacing:.28em;text-indent:.28em;color:rgb(255 255 255 / .78);cursor:pointer;opacity:0;animation:qh-fade .5s ease-out .6s forwards}
.qh-hint:hover,.qh-hint:focus-visible{color:#fff;background:rgb(255 255 255 / .1);outline:none}
@keyframes qh-fade{to{opacity:1}}
@media (prefers-reduced-motion:reduce){#qanta-hud-boot .qh-sequence{display:none}#qanta-hud-boot *,#qanta-hud-boot[data-phase=exit]{animation-duration:.01ms!important;animation-delay:0ms!important}#qanta-hud-boot{animation:qh-failsafe .01ms linear 12s forwards}}`

/**
 * The application's own plugin-loading screen ([data-dsh-boot]) is rendered by
 * the DSH web boot before the shell mounts, so it appears ahead of the themed
 * boot overlay. It is themed via CSS variables and carries a stable
 * `data-dsh-boot` attribute, so a stylesheet injected into <head> at page load
 * restyles it before it is created. Give this earliest frame the same HUD
 * backdrop instead of a plain black "HARNESS / Loading plugins" screen. The
 * attribute selector survives the app's hashed CSS-module class names.
 */
const LOADING_CSS = `[data-dsh-boot]{background:linear-gradient(180deg,rgb(7 13 31/.40),rgb(7 13 31/.58)),url("${FRAMES.deployed}") center/cover no-repeat !important;--dsh-boot-label-primary:#eaf6ff;--dsh-boot-label-secondary:#c6d9e8;--dsh-boot-label-tertiary:#a9c4d8;--dsh-boot-border:rgb(125 211 252/35%);--dsh-boot-brand:#7dd3fc}`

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
  const MIN = reduced ? 0 : seen ? 700 : 3200
  const STALL = 9000
  const hint = el.querySelector('.qh-hint')
  if (hint) hint.textContent = text.skip
  // The video plays once; when it ends the matching still is already beneath
  // it, so reveal it. If autoplay is blocked, fall back to the still quickly.
  const video = el.querySelector('video.qh-sequence')
  if (video) {
    let started = false
    const reveal = () => { video.style.display = 'none' }
    video.addEventListener('playing', () => { started = true }, { once: true })
    video.addEventListener('ended', reveal, { once: true })
    video.addEventListener('error', reveal, { once: true })
    const play = video.play()
    if (play && typeof play.catch === 'function') play.then(() => {
      window.setTimeout(() => { if (!started) reveal() }, 600)
    }).catch(reveal)
  }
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
  if (!(typeof cfg.blur === 'number' && cfg.blur >= 0 && cfg.blur <= 20)) cfg.blur = DEFAULTS.blur
  ctx.on('webserver/index-inject', (table) => {
    table.push(
      { kind: 'global', name: '__qantaHudConfig', value: cfg },
      { kind: 'global', name: '__qantaHudFrames', value: FRAMES },
      { kind: 'style', text: LOADING_CSS },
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

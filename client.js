/**
 * Client half of the Qan[T] HUD theme.
 *
 * 1. Stacks a palette override layer on the active theme (light and dark
 *    variants of the cyan-on-navy HUD palette) through `ctx.theme`.
 * 2. Paints the cockpit as two fixed layers behind the shell: the idle cockpit
 *    frame and the deployed HUD, both real frames from the reference. During
 *    conversations only the idle cockpit shows; the deployed HUD is reserved
 *    for the blank home. Once the shell has mounted, both layers are softly
 *    blurred into a backdrop (strength from the `blur` setting, 0 = sharp).
 *    Settings arrive through the globals injected by the Host half
 *    (`__qantaHudFrames`, `__qantaHudConfig`).
 *
 * Everything is registered as an effect, so disabling the bundle restores the
 * previous palette, stylesheet and root attribute.
 */

window.__ModuleLoader__.load({
  id: 'dsh-theme-qanta-hud',
  factory(require) {
    const PKG = 'dsh-theme-qanta-hud'
    const ROOT_ATTR = 'data-qanta-hud'
    const frames = globalThis.__qantaHudFrames
    const cfg = { chatBackground: 'menu',     veil: 60, blur: 4, boot: true, ...(globalThis.__qantaHudConfig ?? {}) }
    const mode = ['menu', 'hud', 'off'].includes(cfg.chatBackground) ? cfg.chatBackground : 'menu'
    const veil = Number.isFinite(cfg.veil) ? Math.min(100, Math.max(0, cfg.veil)) / 100 : 0.6
    // How much the wallpaper softens once the shell has mounted, in pixels (0 = sharp).
    const blur = Number.isFinite(cfg.blur) ? Math.min(20, Math.max(0, cfg.blur)) : 4
    // Wallpaper strength per conversation-background mode: [idle cockpit, deployed HUD].
    // Default 'menu' shows ONLY the idle cockpit line-art behind conversations — the
    // deployed HUD is fully hidden there (opacity 0). The deployed HUD still shows on
    // the blank home. 'hud' favours the deployed frame; 'off' hides the wallpaper.
    const LAYERS = { menu: [1, 0], hud: [0.9, 0.55], off: [0.3, 0] }

    /** Alias-token override layer: every value is a { light, dark } pair. */
    const TOKENS = {
      // Ground and raised surfaces (bg-base lets the wallpaper through; `veil` sets how much).
      '--dsw-alias-bg-base': { light: `rgb(255 255 255 / ${(veil + 0.02).toFixed(2)})`, dark: `rgb(10 18 42 / ${veil.toFixed(2)})` },
      '--dsw-alias-bg-layer-1': { light: '#ffffff', dark: '#111d40' },
      '--dsw-alias-bg-layer-2': { light: '#f2f6fc', dark: '#16264f' },
      '--dsw-alias-bg-layer-3': { light: '#e6eef9', dark: '#1b2e5e' },
      '--dsw-alias-bg-overlay': { light: '#ffffff', dark: '#0f1b3b' },
      '--dsw-alias-bg-skeleton': { light: '#e9eef7', dark: '#16244b' },
      '--dsw-specific-sidebar-fill': { light: '#e4edf9', dark: '#0b1533' },
      '--dsw-specific-sidebar-tint': { light: 'rgb(228 237 249 / 0.8)', dark: 'rgb(11 21 51 / 0.8)' },
      // Lines (sky blue #7DD3FC family)
      '--dsw-alias-border-l1': { light: 'rgb(20 60 110 / 0.1)', dark: 'rgb(125 200 250 / 0.1)' },
      '--dsw-alias-border-l2': { light: 'rgb(20 60 110 / 0.16)', dark: 'rgb(125 200 250 / 0.18)' },
      '--dsw-alias-border-l3': { light: 'rgb(20 60 110 / 0.24)', dark: 'rgb(125 200 250 / 0.26)' },
      '--dsw-alias-border-l4': { light: 'rgb(20 60 110 / 0.34)', dark: 'rgb(125 200 250 / 0.34)' },
      '--dsw-alias-border-selected': { light: 'rgb(14 110 168 / 0.6)', dark: 'rgb(125 211 252 / 0.6)' },
      // Ink
      '--dsw-alias-label-primary': { light: '#10213f', dark: '#e9f2ff' },
      '--dsw-alias-label-secondary': { light: '#45597c', dark: '#a9bbdc' },
      '--dsw-alias-label-tertiary': { light: '#6b7f9e', dark: '#93a7cc' },
      '--dsw-alias-label-caption': { light: '#8798b3', dark: '#8ea3c9' },
      '--dsw-alias-label-dimmed': { light: '#aab7cb', dark: '#5a6f96' },
      '--dsw-alias-menu-icon': { light: '#45597c', dark: '#a9bbdc' },
      // Accent: sky blue #7DD3FC primary with dark ink, lighter business state
      '--dsw-alias-brand-primary': { light: '#0e6fa8', dark: '#7dd3fc' },
      '--dsw-alias-button-primary-fill': { light: '#0e6fa8', dark: '#7dd3fc' },
      '--dsw-alias-button-primary-hover': { light: '#0a5b8c', dark: '#a5e2ff' },
      '--dsw-alias-label-on-color': { light: '#ffffff', dark: '#06202a' },
      '--dsw-alias-label-primary-foreground': { light: '#ffffff', dark: '#06202a' },
      '--dsw-alias-state-business-primary': { light: '#0a6d90', dark: '#7dd3fc' },
      '--dsw-alias-state-business-tertiary': { light: 'rgb(10 109 144 / 0.14)', dark: 'rgb(125 211 252 / 0.16)' },
      '--dsw-alias-link': { light: '#085c8c', dark: '#8ddcff' },
      '--dsw-alias-trajectory-accent': { light: 'rgb(14 111 168 / 0.5)', dark: 'rgb(125 211 252 / 0.55)' },
      // States
      '--dsw-alias-state-success-primary': { light: '#138a52', dark: '#7ef0a8' },
      '--dsw-alias-state-error-primary': { light: '#c22a40', dark: '#ff7a8a' },
      '--dsw-alias-state-warn-primary': { light: '#9a6512', dark: '#ffc857' },
      '--dsw-alias-state-idle-primary': { light: '#8a9bb5', dark: '#7a8fb5' },
      // Interactive fills
      '--dsw-alias-interactive-bg-hover': { light: 'rgb(20 90 140 / 0.08)', dark: 'rgb(125 200 250 / 0.1)' },
      '--dsw-alias-interactive-bg-active': { light: 'rgb(20 90 140 / 0.16)', dark: 'rgb(125 200 250 / 0.18)' },
      '--dsw-alias-interactive-bg-hover-accent': { light: 'rgb(14 110 168 / 0.14)', dark: 'rgb(125 211 252 / 0.16)' },
      // Surfaces and chrome
      '--dsw-alias-card-fill': { light: '#ffffff', dark: '#0f1b3c' },
      '--dsw-alias-card-fill-hover': { light: '#f3f7fc', dark: '#14234a' },
      '--dsw-alias-markdown-inline-code': { light: '#e7eef9', dark: '#152449' },
      '--dsw-alias-markdown-code-block': { light: '#eef3fa', dark: '#0c1736' },
      '--dsw-alias-markdown-code-block-banner': { light: '#e6edf7', dark: '#111e44' },
      '--dsw-alias-tooltip-bg': { light: '#16274a', dark: '#0c1a40' },
      '--dsw-alias-tooltip-label': { light: '#e9f2ff', dark: '#e9f2ff' },
      '--dsw-alias-toast-bg': { light: '#16274a', dark: '#0e1d45' },
      '--dsw-alias-toast-label': { light: '#e9f2ff', dark: '#e9f2ff' },
      '--dsw-alias-toast-action': { light: '#7dd3fc', dark: '#7dd3fc' },
      '--dsw-alias-scrollbar-bg-l1': { light: 'rgb(30 80 130 / 0.3)', dark: 'rgb(125 200 250 / 0.25)' },
      '--dsw-alias-scrollbar-bg-l2': { light: 'rgb(30 80 130 / 0.45)', dark: 'rgb(125 200 250 / 0.4)' },
      '--dsw-specific-menu': { light: 'rgb(255 255 255 / 0.94)', dark: 'rgb(14 24 54 / 0.92)' },
      '--dsw-specific-sidebar-nav-item-active': { light: 'rgb(14 110 168 / 0.12)', dark: 'rgb(125 211 252 / 0.14)' },
      '--dsw-specific-sidebar-nav-item-active-accent': { light: 'rgb(14 110 168 / 0.55)', dark: 'rgb(125 211 252 / 0.5)' },
    }

    const IDLE_URL = frames?.idle ? `url("${frames.idle}")` : 'none'
    const HUD_URL = frames?.deployed ? `url("${frames.deployed}")` : 'none'
    const heroBase = Math.max(0.3, veil - 0.15).toFixed(2)

    /** Root-scoped variables, canvas, the two wallpaper layers and the home veil; light first, dark on the host's body attribute. */
    const CSS = `
html[${ROOT_ATTR}]{--qh-canvas:#e9f0fa;--qh-hero-base:rgb(255 255 255 / ${(veil + 0.02).toFixed(2)});--qh-wall-filter:blur(${blur}px);--qh-wall-zoom:scale(1.03)}
html[${ROOT_ATTR}] body[data-ds-dark-theme]{--qh-canvas:#070d1f;--qh-hero-base:rgb(10 18 42 / ${heroBase})}
/* Light mode inverts the artwork, keeping the same blur. */
html[${ROOT_ATTR}] body:not([data-ds-dark-theme]){--qh-wall-filter:invert(1) hue-rotate(180deg) blur(${blur}px)}
/* Once the shell has mounted, both the home and conversation wallpapers are
   softly blurred so the artwork recedes behind the UI. The zoom pushes the
   softened edges past the viewport so no halo shows at the rim. Set blur to 0
   in Settings for the sharp, unblurred artwork. */
html[${ROOT_ATTR}] body{background-color:var(--qh-canvas)}
html[${ROOT_ATTR}] body::before,html[${ROOT_ATTR}] body::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background-position:center center;background-repeat:no-repeat;background-size:cover;filter:var(--qh-wall-filter);transform:var(--qh-wall-zoom);transition:opacity .6s ease,filter .6s ease,transform .6s ease}
html[${ROOT_ATTR}] body::before{background-image:${IDLE_URL};opacity:${LAYERS[mode][0]}}
html[${ROOT_ATTR}] body::after{background-image:${HUD_URL};opacity:${LAYERS[mode][1]}}
html[${ROOT_ATTR}]:has([data-phase=hero]) body::before{opacity:1}
html[${ROOT_ATTR}]:has([data-phase=hero]) body::after{opacity:${mode === 'off' ? 0.7 : 0.94}}
html[${ROOT_ATTR}] [data-phase=hero]{--dsw-alias-bg-base:var(--qh-hero-base)}
/* Side conversations (sidechat) open in a dockkit pane of the right column.
   The centre column stacks only two grounds — the app frame and the
   conversation root — so the wallpaper reads through them. The sidechat
   column stacked three more (the right column on macOS, the pane, and the
   panel root) and the extra translucent grounds buried the artwork. While a
   sidechat is open the container grounds are cleared, so the sidechat shows
   the same cockpit wallpaper as the main conversation. \`[data-sidechat]\` is
   the sidechat root's stable attribute; the hashed CSS-module class is not. */
html[${ROOT_ATTR}] [data-rightbar-col]:has([data-sidechat]){background:transparent}
html[${ROOT_ATTR}] [data-dockkit-pane]:has([data-sidechat]){background:transparent}
/* Ambient light effect over the static cockpit during conversations: a soft
   breathing halo only. The former diagonal sweep animated background-position
   over a 1.6x-viewport layer and forced a full repaint every frame; it has been
   removed to cut cost. The halo animates compositor-only opacity/transform. */
html[${ROOT_ATTR}] .qh-glow{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;transition:opacity .6s ease}
html[${ROOT_ATTR}] .qh-glow::after{content:"";position:absolute;inset:0;background:radial-gradient(62% 52% at 50% 44%,rgb(125 211 252 / .16),transparent 72%);animation:qh-breathe 9s ease-in-out infinite}
html[${ROOT_ATTR}]:has([data-phase=hero]) .qh-glow{opacity:.22}
html[${ROOT_ATTR}] body:not([data-ds-dark-theme]) .qh-glow{opacity:.45}
/* The ambient layer is decoration, not a surface. The shell marks every body
   child as no-drag, and Electron collects app-regions by geometry: a
   full-viewport no-drag box would subtract the header's drag row and leave the
   window undraggable. \`initial\` computes to \`none\`, which contributes no
   box at all, so the layer stays out of the window's drag geometry. */
html[${ROOT_ATTR}] body > div#qh-glow{-webkit-app-region:initial}
@keyframes qh-breathe{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:.9;transform:scale(1.06)}}
@media (prefers-reduced-motion:reduce){html[${ROOT_ATTR}] body::before,html[${ROOT_ATTR}] body::after{transition:none}html[${ROOT_ATTR}] .qh-glow::after{animation:none;opacity:.5}}`

    return {
      // Older Harness profiles do not expose a `styles` service: inject the
      // stylesheet directly so the theme works on both DSH NEXT and 0.2.x.
      inject: ['theme'],
      apply(ctx) {
        ctx.effect(() => ctx.theme.overrideTokens(PKG, TOKENS), 'qanta-hud: palette')
        ctx.effect(() => {
          document.documentElement.setAttribute(ROOT_ATTR, '')
          const style = document.createElement('style')
          style.setAttribute('data-qanta-hud-style', '')
          style.textContent = CSS
          ;(document.head || document.documentElement).appendChild(style)
          const glow = document.createElement('div')
          glow.className = 'qh-glow'
          glow.id = 'qh-glow'
          glow.setAttribute('aria-hidden', 'true')
          document.body.append(glow)
          return () => {
            glow.remove()
            style.remove()
            document.documentElement.removeAttribute(ROOT_ATTR)
          }
        }, 'qanta-hud: wallpaper')
      },
    }
  },
})

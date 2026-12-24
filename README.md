# dsh-theme-qanta-hud

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) theme bundle that restyles the Web / Desktop shell after the Gundam 00 cockpit menu (the "00 Qan[T] HUD" look): light strips and pillars of the cockpit frame, a centre ring with cyan wings, label arcs, readout panels, all in cyan-on-navy.

The cockpit artwork uses **real frames** extracted from the reference recording (`BV1C8Nqe1EP8`, by EXAlexChen on Bilibili), covering the full HUD-deploy sequence. The uploader watermark is removed by mirroring the clean, symmetric side of each frame. The palette and UI chrome remain original CSS.

![Boot screen](assets/preview-boot.jpg)

## What it does

| Part | Where | Behaviour |
|---|---|---|
| **HUD boot screen** | Web shell `index.html` (Host row `qanta-hud-theme`, `webserver/index-inject`) | Plays the native 1080p HUD deploy clip (WebM/MP4, ~190–320 KB) — fluid and sharp at any window size — then holds the matching still and fades as soon as `#root` mounts. Any key or click skips it; `prefers-reduced-motion` jumps straight to the final frame; a CSS failsafe hides it if the dismiss script never runs. |
| **Plugin-loading screen** | Host half, `index-inject` style on `[data-dsh-boot]` | The DSH web boot renders its own "HARNESS / Loading plugins…" screen before the shell mounts and before the themed boot overlay exists. A head stylesheet injected at page load reskins that screen with the same deployed-HUD backdrop, so there is no plain black flash. Always applied (independent of the `boot` switch); uses the stable `data-dsh-boot` attribute, not the app's hashed CSS-module classes. |
| **Palette** | Client half, `ctx.theme.overrideTokens` | A sky-blue (`#7DD3FC`) on navy alias-token layer for dark mode and a daylight variant for light mode — sampled from the reference HUD's lighter blue. The ground surface (`--dsw-alias-bg-base`) is translucent so the cockpit reads through; cards, menus and overlays stay opaque. |
| **Cockpit wallpaper** | Client half, injected `<style>` + `html[data-qanta-hud]` | Two fixed layers behind the shell: the idle cockpit line-art and the deployed HUD. During conversations only the idle cockpit shows; on the blank home the HUD brightens and the centre ring frames the composer. Once the shell mounts, the wallpaper is softly blurred (strength from the **Wallpaper blur** setting, 0 = sharp) with a soft breathing halo (`qh-glow`, CSS only — no frame sequence; the old light sweep was dropped to save CPU since its background-position animation forced a full repaint each frame). Light mode inverts the artwork; `prefers-reduced-motion` freezes the effect. |
| **Side conversations** | Client half, `[data-sidechat]` rules | A side conversation (the sidechat tab in the right column) shows the same wallpaper as the main conversation. The centre column stacks two translucent grounds (app frame + conversation root) so the artwork reads through them; the sidechat column stacked three more (right column on macOS, dockkit pane, panel root) and buried it. While a sidechat is open the container grounds are cleared, so the panel reads like the centre column. A sidechat dragged out into a floating window keeps its opaque frame — it covers the centre conversation, and a translucent panel would let that text bleed through. |
| **Settings** | Host `Config` (schemastery) + client globals | Four options on the bundle's page in **Plugins → Settings**: **Conversation background** (`menu` idle cockpit / `hud` deployed / `off` plain), **Veil** (ground opacity over the wallpaper), **Wallpaper blur** (0–20 px, applies to both home and conversation after the shell mounts), and **Boot animation** toggle. |
| **Window drag** | Client half, `html[data-qanta-hud] body > div#qh-glow` | The ambient layer is a body child, which the shell marks `no-drag` — Electron composes app-regions from geometry, so a full-viewport `no-drag` box would subtract the header's drag row and leave the window undraggable. The theme declares its own layers `initial`, which contributes no box at all, so the header keeps its drag region. |

![Blank home](assets/preview-home.jpg)

![Conversation](assets/preview-chat.jpg)

Disable the bundle in **Plugins** to restore the previous theme, wallpaper and boot screen. The Host half is a normal Loader row, so the first enable after installing needs one DSH restart.

## Install

**From a local directory:** **Plugins › Add plugin** and pick this folder (or `plugin_manager install_bundle` with the absolute path).

**From GitHub:** `dsh plugin --profile <profile> add github:JesBrian/dsh-theme-qanta-hud`

**From npm:** `dsh plugin --profile <profile> add dsh-theme-qanta-hud`

**From a plugin index:** add the index URL under **Plugins › Discover › Index sources**, then install `dsh-theme-qanta-hud`.

## Compatibility

- Declared as `engines.dsh`: `>=0.2.2-rc.3` (no upper bound — 0.4.x and later are allowed). DSH checks its running version against this range at installation and activation, with prereleases included, so `0.4.0-alpha.1` satisfies it.
- DSH `0.2.2-rc.3` (Desktop `2.0.23-next`), `0.3.0-rc.2` and `0.4.0-alpha.1` — uses `webserver/index-inject` rows (`global` / `style` / `html` / `script`), `ctx.theme.overrideTokens`, and CSS `:has()` for the home state and for the sidechat rules. The 0.4 release keeps every one of these: the injection row kinds, the `theme` client service, `overrideTokens(source, tokens)`, the `data-phase` attribute on the conversation root and the `data-sidechat` attribute on the sidechat panel are unchanged.
- Requires the Web shell (Desktop and `dsh --profile web`); a composition without the webserver simply skips the boot screen and the wallpaper (the palette still applies).

## Layout of this package

```
index.js      Host half: injects video/still data URIs, the boot stylesheet, the overlay and its dismiss script
assets/       boot.mp4 + boot.webm (1080p deploy clip), frame-deployed/idle.webp (+ preview gallery)
client.js     Client half: palette layer + the two wallpaper layers
locale/       Plugin-page copy (en, zh) and the boot-screen strings
scripts/      market-index.mjs — emits a validated format-1 plugin-market index
submission/   Registry entry file and publishing steps
```

## License

MIT. Gundam 00 and 00 Qan[T] are trademarks of their respective owners; this is an unaffiliated fan theme.

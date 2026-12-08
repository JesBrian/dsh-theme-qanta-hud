# dsh-theme-qanta-hud

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) theme bundle that restyles the Web / Desktop shell after the Gundam 00 cockpit menu (the "00 Qan[T] HUD" look): light strips and pillars of the cockpit frame, a centre ring with cyan wings, label arcs, readout panels, all in cyan-on-navy.

The cockpit artwork uses **real frames** extracted from the reference recording (`BV1C8Nqe1EP8`, by EXAlexChen on Bilibili), covering the full HUD-deploy sequence. The uploader watermark is removed by mirroring the clean, symmetric side of each frame. The palette and UI chrome remain original CSS.

> **Local use only.** These frames are third-party artwork. Keep the source credit and do not redistribute this bundle (or its frames) on a plugin market, npm, or any public channel. For a publishable build, replace the frame assets with original vector artwork.

![Boot screen](assets/preview-boot.jpg)

## What it does

| Part | Where | Behaviour |
|---|---|---|
| **HUD boot screen** | Web shell `index.html` (Host row `qanta-hud-theme`, `webserver/index-inject`) | The fully-deployed HUD is on screen from the very first frame — no black lead-in, no cut to an empty cockpit — at native 1080p, then fades as soon as `#root` mounts. Any key or click skips it; `prefers-reduced-motion` collapses the animation; a CSS failsafe hides it if the dismiss script never runs. |
| **Palette** | Client half, `ctx.theme.overrideTokens` | A cyan-on-navy alias-token layer for dark mode and a daylight variant for light mode. The ground surface (`--dsw-alias-bg-base`) is translucent so the cockpit reads through; cards, menus and overlays stay opaque. |
| **Cockpit wallpaper** | Client half, `styles.insert` + `html[data-qanta-hud]` | Two fixed layers behind the shell: the idle cockpit frame and the deployed HUD as a ghost. On the blank home the HUD brightens and the centre ring frames the composer. Light mode inverts the artwork. |

![Blank home](assets/preview-home.jpg)

![Conversation](assets/preview-chat.jpg)

Disable the bundle in **Plugins** to restore the previous theme, wallpaper and boot screen. The Host half is a normal Loader row, so the first enable after installing needs one DSH restart.

## Install

**From a local directory:** **Plugins › Add plugin** and pick this folder (or `plugin_manager install_bundle` with the absolute path).

**From GitHub:** `dsh plugin --profile <profile> add github:JesBrian/dsh-theme-qanta-hud`

**From npm:** `dsh plugin --profile <profile> add dsh-theme-qanta-hud`

**From a plugin index:** add the index URL under **Plugins › Discover › Index sources**, then install `dsh-theme-qanta-hud`.

## Compatibility

- DSH `0.2.2-rc.3` (Desktop `2.0.23-next`) — uses `webserver/index-inject` rows, `ctx.theme.overrideTokens`, `styles.insert`, and CSS `:has()` for the home state.
- Requires the Web shell (Desktop and `dsh --profile web`); a composition without the webserver simply skips the boot screen and the wallpaper (the palette still applies).

## Layout of this package

```
index.js      Host half: injects still data URIs, the boot stylesheet, the overlay and its dismiss script
assets/       frame-deployed.webp + frame-idle.webp (+ preview gallery)
client.js     Client half: palette layer + the two wallpaper layers
art.js        Legacy vector artwork builders (kept for reference; no longer injected)
locale/       Plugin-page copy (en, zh) and the boot-screen strings
scripts/      market-index.mjs — emits a validated format-1 plugin-market index
submission/   Registry entry file and publishing steps
```

## License

MIT. Gundam 00 and 00 Qan[T] are trademarks of their respective owners; this is an unaffiliated fan theme.

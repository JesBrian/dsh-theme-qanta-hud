**Theme bundle** — `dsh-theme-qanta-hud` 1.0.0 (MIT, no dependencies, no install scripts, no network calls).

- **HUD boot animation** — four `webserver/index-inject` rows (the shared art module, a head stylesheet, the fixed overlay and its dismiss script): the cockpit frame draws in, then the deployed HUD pops in group by group (ring, wings, label arcs, readout panels, fan bars); the overlay fades as soon as `#root` mounts, any key or click skips it, `prefers-reduced-motion` collapses every animation, and a CSS failsafe hides it if the dismiss script never runs.
- **Cockpit wallpaper** — `styles.insert` + `html[data-qanta-hud]`: two fixed layers behind the shell — the menu state (light strips, pillars, header ruler, consoles, thin ring, wordmark) and the deployed HUD as a ghost that brightens on the blank home. Light mode inverts the artwork.
- **Palette** — `ctx.theme.overrideTokens` with `{ light, dark }` pairs: cyan-on-navy for dark, a daylight variant for light; the ground surface token is translucent so the cockpit reads through while cards, menus and overlays stay opaque.
- **Settings** — three row options on the bundle's page: `chatBackground` (`menu` / `hud` / `off`), `veil` (how opaque the ground surface is over the wallpaper) and `boot` (play the boot animation).

Declares `dsh.bundle.patch` + `dsh.client`; installs with `dsh plugin add github:JesBrian/dsh-theme-qanta-hud`. All artwork is drawn from scratch as inline SVG — no frames or assets from the film are redistributed.

Validated locally on DSH 0.2.2-rc.3 (Desktop 2.0.23-next).

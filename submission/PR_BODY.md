**Theme bundle** — `dsh-theme-qanta-hud` 1.0.0 (MIT, no dependencies, no install scripts, no network calls).

- **HUD boot animation** — three `webserver/index-inject` rows (head style, fixed overlay, dismiss script): cockpit lines draw in, centre ring and cyan wings pop, label arc / readout bars / radar sweep animate; the overlay fades as soon as `#root` mounts, any key or click skips it, `prefers-reduced-motion` collapses every animation, and a CSS failsafe hides it if the script never runs.
- **Cockpit wallpaper** — `styles.insert` + `html[data-qanta-hud]`: original SVG line-art behind every column; the ground surface token is 80% opaque so it reads through while cards, menus and overlays stay opaque.
- **Home HUD** — a `conversation.hero.frame` layer painting the ring, cyan wing arcs and a rotating tick ring at negative z-index on the blank home.
- **Palette** — `ctx.theme.overrideTokens` with `{ light, dark }` pairs: cyan-on-navy for dark, a daylight variant for light.

Declares `dsh.bundle.patch` + `dsh.client`; installs with `dsh plugin add github:JesBrian/dsh-theme-qanta-hud` (or from npm as `dsh-theme-qanta-hud`). All artwork is drawn from scratch; no frames or assets from the film are redistributed.

Validated locally on DSH 0.2.2-rc.3 (Desktop 2.0.23-next).

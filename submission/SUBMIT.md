# Publish `dsh-theme-qanta-hud` to the DSH plugin market

The market this Desktop ships with (**dshmarket**, `dshmarket` 1.73) lists plugins from the curated
**awesome-dsh-plugin** registry. Listing = one YAML file in that repo pointing at a public GitHub repo.
npm publication is optional but recommended (fast installs, one-click install in the community market).

## One-time authentication 🔐

The GitHub device flow (`gh auth login`) needs a stable connection to `github.com`, which is unreliable from
this network — `api.github.com` answers fine. So use a token instead:

1. In the browser open <https://github.com/settings/tokens> → **Generate new token (classic)** → scope **`repo`** → copy it.
2. In a terminal (the token is read from stdin, never appears in chat):

   ```sh
   echo 'PASTE_TOKEN_HERE' | ~/.local/bin/gh auth login --with-token
   npm login            # web flow on registry.npmjs.org (reachable)
   ```

## Publish (one command)

```sh
cd dsh-theme-qanta-hud
node scripts/publish.mjs --npm          # drop --npm to skip npm; --skip-pr to skip the registry PR; --dry-run to preview
```

It does everything through the REST API — no `git push`:

1. Creates the public repo `JesBrian/dsh-theme-qanta-hud` if missing and mirrors the local git tree
   (blobs → tree → commit → `main`).
2. Creates the GitHub Release `v1.0.0` with `npm pack`'s tarball attached (the registry can install it without a build).
3. Forks `awesome-dsh-plugin/awesome-dsh-plugin`, adds
   `data/plugins/JesBrian__dsh-theme-qanta-hud.yml` (copy in this folder) on a branch, opens the PR
   (body from `PR_BODY.md`). After merge the READMEs regenerate and dshmarket lists the theme under **Themes**.
4. Regenerates `market/index.json` against the pushed commit — any URL serving it works under
   **Plugins › Discover › Index sources**, e.g.
   `https://cdn.jsdelivr.net/gh/JesBrian/dsh-theme-qanta-hud@main/market/index.json`.
5. `npm publish --access public` (dependency-free, no install scripts; `files` ships exactly the runtime + docs + assets).

## Install command (after publishing)

```sh
dsh plugin --profile <profile> add github:JesBrian/dsh-theme-qanta-hud   # or: add dsh-theme-qanta-hud
```

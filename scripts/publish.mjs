#!/usr/bin/env node
/**
 * Publish dsh-theme-qanta-hud through the GitHub REST API — no `git push` and
 * no browser device flow, so it works from networks where github.com is
 * unreachable but api.github.com answers.
 *
 *   node scripts/publish.mjs [--npm] [--skip-pr] [--dry-run]
 *
 * 1. Ensure the public repo `<login>/dsh-theme-qanta-hud` exists and mirror
 *    the local git tree into it (blobs → tree → commit → refs/heads/main).
 * 2. Create the GitHub Release `v<version>` with the npm tarball attached.
 * 3. Fork awesome-dsh-plugin/awesome-dsh-plugin, add the registry entry on a
 *    branch, open the PR.
 * 4. Regenerate market/index.json against the pushed commit and push it.
 * 5. With --npm, run `npm publish --access public`.
 *
 * Authentication: `gh auth login --with-token` (scope `repo`) beforehand; the
 * token is read through `gh auth token` and never printed.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, resolve, basename, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = new Set(process.argv.slice(2))
const DRY = args.has('--dry-run')
const WANT_NPM = args.has('--npm')
const SKIP_PR = args.has('--skip-pr')
const REGISTRY = 'awesome-dsh-plugin/awesome-dsh-plugin'
const API = 'https://api.github.com'
const BINARY = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.woff2', '.ttf', '.mp4', '.webm'])

const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const REPO = pkg.name
const VERSION = pkg.version

const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const log = (s) => process.stdout.write(`${s}\n`)

let token = ''
if (!DRY) {
  try { token = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim() } catch { token = '' }
  if (!token) { console.error('not authenticated: run `gh auth login --with-token` (scope: repo) first'); process.exit(2) }
}

async function api(path, init = {}, body) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': `${REPO}-publish`,
      ...(init.headers ?? {}),
    },
    body: body ?? (init.body ?? undefined),
  })
  const text = await res.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch { json = null }
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path} → ${res.status} ${json?.message ?? text.slice(0, 200)}`)
  return json
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---- 0. Identity and local tree ------------------------------------------------
const login = DRY ? 'JesBrian' : (await api('/user')).login
const ownerRepo = `${login}/${REPO}`
log(`publisher: ${login}  repo: ${ownerRepo}  version: ${VERSION}${DRY ? '  (dry run)' : ''}`)

const entries = git('ls-files', '-s', '-z').split('\0').filter(Boolean).map((line) => {
  const [meta, path] = line.split('\t')
  const [mode, sha] = meta.split(' ')
  return { path, mode: mode === '100755' ? '100755' : '100644', gitSha: sha }
})
const submissionYaml = resolve(root, 'submission', `${login}__${REPO}.yml`)
if (!existsSync(submissionYaml)) {
  // The prepared entry names the intended owner; re-point it at the actual login.
  const oldPath = resolve(root, 'submission', `JesBrian__${REPO}.yml`)
  if (existsSync(oldPath)) {
    const yaml = readFileSync(oldPath, 'utf8').replaceAll('JesBrian', login)
    writeFileSync(submissionYaml, yaml)
  } else {
    writeFileSync(submissionYaml, `url: https://github.com/${login}/${REPO}\nname: ${login}/${REPO}\ncategory: theme\ndescription:\n  en: 'Qan[T]-style HUD theme after the Gundam 00 cockpit menu: a boot animation while the shell loads, cockpit line-art wallpaper behind every column, a centre ring with cyan wings on the blank home, and a cyan-on-navy palette with a daylight variant for light mode.'\nicon: https://raw.githubusercontent.com/${login}/${REPO}/main/assets/icon-180.png\n`)
  }
  const files = entries.filter((e) => !e.path.startsWith('submission/')).map((e) => e.path)
  files.push(`submission/${login}__${REPO}.yml`)
  entries.length = 0
  for (const path of files) entries.push({ path, mode: '100644' })
}
const registryFile = basename(submissionYaml)

if (DRY) {
  log(`would mirror ${entries.length} files to ${ownerRepo}, release v${VERSION}, PR to ${REGISTRY} (${registryFile}), refresh market/index.json${WANT_NPM ? ', npm publish' : ''}`)
  process.exit(0)
}

// ---- 1. Repository + mirror ------------------------------------------------------
let repo = null
try { repo = await api(`/repos/${ownerRepo}`) } catch (e) { if (!/404/.test(e.message)) throw e }
if (!repo) {
  log(`creating ${ownerRepo}`)
  await api('/user/repos', { method: 'POST' }, JSON.stringify({
    name: REPO, description: pkg.description, private: false, has_issues: true, has_wiki: false,
    homepage: `https://dshmarket.com`, topics: pkg.keywords,
  }))
  for (let i = 0; i < 10 && !repo; i += 1) { await sleep(1500); try { repo = await api(`/repos/${ownerRepo}`) } catch { /* not ready */ } }
}
log(`repo: ${repo.html_url}`)

async function putBlob(path) {
  const abs = resolve(root, path)
  const binary = BINARY.has(extname(path).toLowerCase())
  const content = binary ? readFileSync(abs).toString('base64') : readFileSync(abs, 'utf8')
  const blob = await api(`/repos/${ownerRepo}/git/blobs`, { method: 'POST' }, JSON.stringify({ content, encoding: binary ? 'base64' : 'utf-8' }))
  return { path, mode: entries.find((e) => e.path === path)?.mode ?? '100644', type: 'blob', sha: blob.sha }
}

async function headRef() {
  try { return (await api(`/repos/${ownerRepo}/git/ref/heads/main`)).object.sha } catch (e) {
    // An empty repository answers 409, not 404: it has no ref yet.
    if (/404|409|empty/i.test(e.message)) return null
    throw e
  }
}

async function commitPaths(paths, message, { baseTree = false } = {}) {
  let parent = await headRef()
  let baseTreeSha
  if (!parent) {
    // GitHub refuses blob writes to an empty repository, so the first file goes
    // through the contents API, which creates the repository's initial commit.
    const first = paths[0]
    const abs = resolve(root, first)
    const binary = BINARY.has(extname(first).toLowerCase())
    const content = binary ? readFileSync(abs).toString('base64') : readFileSync(abs, 'utf8')
    const created = await api(`/repos/${ownerRepo}/contents/${first.split('/').map(encodeURIComponent).join('/')}`, {
      method: 'PUT',
    }, JSON.stringify({
      message: `${message} (initial commit)`,
      content: binary ? content : Buffer.from(content, 'utf8').toString('base64'),
      branch: 'main',
    }))
    void created
    parent = await headRef()
    if (!parent) throw new Error('could not read the initial commit of the new repository')
    baseTreeSha = (await api(`/repos/${ownerRepo}/git/commits/${parent}`)).tree.sha
    paths = paths.slice(1)
  }
  const treeItems = []
  for (const path of paths) treeItems.push(await putBlob(path))
  if (baseTree && parent) baseTreeSha = (await api(`/repos/${ownerRepo}/git/commits/${parent}`)).tree.sha
  const tree = await api(`/repos/${ownerRepo}/git/trees`, { method: 'POST' }, JSON.stringify({ ...(baseTreeSha ? { base_tree: baseTreeSha } : {}), tree: treeItems }))
  const commit = await api(`/repos/${ownerRepo}/git/commits`, { method: 'POST' }, JSON.stringify({
    message, tree: tree.sha, ...(parent ? { parents: [parent] } : {}),
    author: { name: git('config', 'user.name').trim(), email: git('config', 'user.email').trim() },
  }))
  if (parent) await api(`/repos/${ownerRepo}/git/refs/heads/main`, { method: 'PATCH' }, JSON.stringify({ sha: commit.sha, force: true }))
  else await api(`/repos/${ownerRepo}/git/refs`, { method: 'POST' }, JSON.stringify({ ref: 'refs/heads/main', sha: commit.sha }))
  return commit.sha
}

const firstSha = await commitPaths(entries.map((e) => e.path), `${REPO} ${VERSION}: Qan[T] HUD theme for DeepSeek Harness`)
log(`mirrored ${entries.length} files → main ${firstSha.slice(0, 7)}`)
try { git('remote', 'get-url', 'origin') } catch { git('remote', 'add', 'origin', `https://github.com/${ownerRepo}.git`) }

// ---- 2. Release with the npm tarball ------------------------------------------------
const tarball = execFileSync('npm', ['pack', '--pack-destination', '/tmp', '--json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
const packInfo = JSON.parse(tarball)[0]
const tarPath = resolve('/tmp', packInfo.filename)
let release
try { release = (await api(`/repos/${ownerRepo}/releases/tags/v${VERSION}`)) } catch (e) { if (!/404/.test(e.message)) throw e }
if (!release) {
  release = await api(`/repos/${ownerRepo}/releases`, { method: 'POST' }, JSON.stringify({
    tag_name: `v${VERSION}`, target_commitish: firstSha, name: `v${VERSION}`,
    body: readFileSync(resolve(root, 'submission', 'PR_BODY.md'), 'utf8'),
  }))
}
const assetName = packInfo.filename
const existing = (release.assets ?? []).find((a) => a.name === assetName)
if (!existing) {
  const up = await fetch(`https://uploads.github.com/repos/${ownerRepo}/releases/${release.id}/assets?name=${encodeURIComponent(assetName)}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/gzip', 'User-Agent': `${REPO}-publish` },
    body: readFileSync(tarPath),
  })
  if (!up.ok) log(`warning: tarball upload failed (${up.status}); the registry install falls back to source`)
  else log(`attached ${assetName}`)
}
log(`release: ${release.html_url}`)

// ---- 3. Registry PR -----------------------------------------------------------------
if (!SKIP_PR) {
  const fork = await api(`/repos/${REGISTRY}/forks`, { method: 'POST' }, JSON.stringify({ default_branch_only: true }))
  const forkRepo = fork.full_name
  const branch = fork.default_branch ?? 'main'
  let head
  for (let i = 0; i < 10 && !head; i += 1) {
    await sleep(i ? 2000 : 0)
    try { head = (await api(`/repos/${forkRepo}/git/ref/heads/${branch}`)).object } catch { /* fork still provisioning */ }
  }
  if (!head) throw new Error(`fork ${forkRepo} did not become readable`)
  const headTree = (await api(`/repos/${forkRepo}/git/commits/${head.sha}`)).tree.sha
  const yamlContent = readFileSync(submissionYaml, 'utf8')
  const blob = await api(`/repos/${forkRepo}/git/blobs`, { method: 'POST' }, JSON.stringify({ content: yamlContent, encoding: 'utf-8' }))
  const tree = await api(`/repos/${forkRepo}/git/trees`, { method: 'POST' }, JSON.stringify({ base_tree: headTree, tree: [{ path: `data/plugins/${registryFile}`, mode: '100644', type: 'blob', sha: blob.sha }] }))
  const commit = await api(`/repos/${forkRepo}/git/commits`, { method: 'POST' }, JSON.stringify({ message: `Add ${login}/${REPO}`, tree: tree.sha, parents: [head.sha] }))
  const prBranch = `add-${REPO}`
  try { await api(`/repos/${forkRepo}/git/refs`, { method: 'POST' }, JSON.stringify({ ref: `refs/heads/${prBranch}`, sha: commit.sha })) } catch (e) {
    if (!/Reference already exists/.test(e.message)) throw e
    await api(`/repos/${forkRepo}/git/refs/heads/${prBranch}`, { method: 'PATCH' }, JSON.stringify({ sha: commit.sha, force: true }))
  }
  let pr
  try {
    pr = await api(`/repos/${REGISTRY}/pulls`, { method: 'POST' }, JSON.stringify({
      title: `Add ${login}/${REPO}`, head: `${login}:${prBranch}`, base: branch,
      body: readFileSync(resolve(root, 'submission', 'PR_BODY.md'), 'utf8'),
    }))
  } catch (e) {
    // A second run finds the open PR and reuses it.
    const existing = await api(`/repos/${REGISTRY}/pulls?state=open&head=${login}:${prBranch}&base=${branch}`)
    pr = Array.isArray(existing) ? existing[0] : null
    if (!pr) throw e
    log('reusing the open registry PR')
  }
  log(`registry PR: ${pr.html_url}`)
}

// ---- 4. Market index against the pushed commit ---------------------------------------
mkdirSync(resolve(root, 'market'), { recursive: true })
execFileSync(process.execPath, [resolve(root, 'scripts', 'market-index.mjs'), '--repo', `https://github.com/${ownerRepo}`, '--commit', firstSha], { cwd: root, stdio: 'inherit' })
const indexRel = 'market/index.json'
if (!entries.some((e) => e.path === indexRel)) entries.push({ path: indexRel, mode: '100644' })
const indexSha = await commitPaths([indexRel], 'Add plugin-market index', { baseTree: true })
log(`market index committed → ${indexSha.slice(0, 7)}  (https://raw.githubusercontent.com/${ownerRepo}/main/market/index.json)`)

// ---- 5. npm --------------------------------------------------------------------------------
if (WANT_NPM) {
  execFileSync('npm', ['publish', '--access', 'public'], { cwd: root, stdio: 'inherit' })
  log(`npm: https://www.npmjs.com/package/${REPO}`)
}
log('done')

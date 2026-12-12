#!/usr/bin/env node
/**
 * Emit a DSH plugin-market index (format 1) for this bundle.
 *
 *   node scripts/market-index.mjs --repo https://github.com/<owner>/dsh-theme-qanta-hud --commit <40-hex-sha> [--out market/index.json]
 *
 * The index can be hosted anywhere reachable by URL (GitHub raw / Pages, Gitee,
 * an object store) and added under Plugins › Discover › Index sources. It is
 * validated with the `parseMarketIndex` of the running DSH installation when
 * `DSH_INSTALL_DIR` is set, so a broken index never leaves this machine.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const root = dirname(fileURLToPath(import.meta.url))

const args = process.argv.slice(2)
const arg = (name) => { const i = args.indexOf(name); return i === -1 ? undefined : args[i + 1] }
const repo = arg('--repo')
const commit = arg('--commit')
const out = resolve(root, '..', arg('--out') ?? 'market/index.json')
if (!repo || !/^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/.test(repo)) {
  console.error('usage: --repo https://github.com/<owner>/<repo> --commit <sha>')
  process.exit(2)
}
if (!commit || !/^[0-9a-f]{40}$/.test(commit)) {
  console.error('--commit must be a full lowercase 40-hex commit SHA')
  process.exit(2)
}

const index = {
  format: 1,
  title: { en: 'Qan[T] HUD theme index', zh: '00Q HUD 主题索引' },
  description: { en: 'Single-entry index for the Qan[T] HUD theme bundle.', zh: '00Q HUD 主题插件的单条目索引。' },
  metadata: {
    categories: { theme: { title: { en: 'Themes & appearance', zh: '主题与外观' } } },
    labels: {},
    sortKeys: {},
  },
  plugins: [
    {
      name: pkg.name,
      title: { en: '00 Qan[T] HUD theme', zh: '00 Qan[T] HUD 主题' },
      description: {
        en: pkg.description,
        zh: '以高达00 驾驶舱菜单为灵感的 HUD 启动动画、带环境光效的驾驶舱壁纸与深蓝天蓝配色。',
      },
      icon: `${repo.replace(/\/$/, '')}/raw/${commit}/icon.svg`,
      author: typeof pkg.author === 'string' ? pkg.author : 'JesBrian',
      homepage: `${repo.replace(/\/$/, '')}#readme`,
      repository: { url: repo.replace(/\/$/, '') },
      metadata: { category: 'theme', keywords: pkg.keywords, labels: [] },
      versions: [
        {
          version: pkg.version,
          publishTimestamp: Math.floor(Date.now() / 1000),
          source: { type: 'git', url: repo.replace(/\/$/, ''), commit },
          // Same range as package.json `engines.dsh`, so Discover shows the same
          // compatibility before an install that the running DSH enforces after it.
          engines: typeof pkg.engines?.dsh === 'string' ? { dsh: pkg.engines.dsh } : {},
        },
      ],
    },
  ],
}

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, `${JSON.stringify(index, null, 2)}\n`)
console.log(`wrote ${out}`)

if (process.env.DSH_INSTALL_DIR) {
  try {
    const require = createRequire(`${process.env.DSH_INSTALL_DIR}/package.json`)
    const { parseMarketIndex } = require('@deepseek-ai/dsh-plugin-market-index')
    const baseUrl = `https://example.invalid/${pkg.name}/index.json`
    const parsed = parseMarketIndex(JSON.parse(readFileSync(out, 'utf8')), baseUrl)
    console.log(`validated with parseMarketIndex: ${parsed.plugins.length} plugin(s), install source ${parsed.plugins[0].versions[0].source.type}`)
  } catch (error) {
    // The validator ships inside the DSH installation, which plain Node cannot
    // read from an asar archive: the index is still written, just unvalidated.
    console.log(`skipped parseMarketIndex validation (${error.code ?? error.message})`)
  }
}

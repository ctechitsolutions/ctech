// Writes one HTML file per public page, plus 404, the admin app shell, sitemap and robots.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadEnv } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const env = loadEnv('production', root, 'VITE_')
const dist = resolve(root, 'dist')

async function loadContent() {
  const api = env.VITE_API_URL
  if (!api) {
    if (process.env.VERCEL) throw new Error('VITE_API_URL is not set')
    console.warn('VITE_API_URL is not set: prerendering the seed content')
    return JSON.parse(await readFile(resolve(root, '../backend/seed/content.json'), 'utf8'))
  }
  // A sleeping free-tier API can take a minute to wake up.
  let last
  for (let i = 0; i < 6; i++) {
    try {
      const res = await fetch(`${api}/content`, { signal: AbortSignal.timeout(60_000) })
      if (res.ok) return res.json()
      last = new Error(`HTTP ${res.status}`)
    } catch (e) {
      last = e
    }
    await new Promise((r) => setTimeout(r, 3000 * (i + 1)))
  }
  // Fail the build: the previous deployment stays live, which beats publishing old prices.
  throw new Error(`Could not load content from ${api}: ${last?.message}`)
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c')

const { render, headFor, publicPaths, SITE_URL } = await import(
  pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href
)
const content = await loadContent()
const template = await readFile(resolve(dist, 'index.html'), 'utf8')

function headHtml(h) {
  const image = `${SITE_URL}/img/og.png`
  return [
    `<title>${esc(h.title)}</title>`,
    h.description && `<meta name="description" content="${esc(h.description)}">`,
    h.noindex && '<meta name="robots" content="noindex">',
    h.canonical && `<link rel="canonical" href="${esc(h.canonical)}">`,
    `<meta property="og:title" content="${esc(h.title)}">`,
    h.description && `<meta property="og:description" content="${esc(h.description)}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:type" content="website">',
    '<meta name="twitter:card" content="summary_large_image">',
    ...(h.jsonld || []).map((d) => `<script type="application/ld+json">${json(d)}</script>`),
  ].filter(Boolean).join('\n    ')
}

function page(path) {
  return template
    .replace(/<!--head-->[\s\S]*<!--\/head-->/, () => headHtml(headFor(path, content)))
    .replace('<!--app-->', () => render(path, content))
    .replace('<!--content-->', () => `<script id="content" type="application/json">${json(content)}</script>`)
}

async function out(file, html) {
  const target = resolve(dist, file)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, html)
}

const paths = publicPaths(content)
const pages = paths.map((p) => [p === '/' ? 'index.html' : `${p.slice(1)}.html`, page(p)])
await out('404.html', page('/404'))
await out('app-shell.html', template
  .replace(/<!--head-->[\s\S]*<!--\/head-->/, '<title>CS-Tech IT Solutions</title>')
  .replace('<!--app-->', '').replace('<!--content-->', ''))
for (const [file, html] of pages) await out(file, html)
await out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${esc(SITE_URL + (p === '/' ? '/' : p))}</loc></url>`).join('\n')}
</urlset>
`)
await out('robots.txt', `User-agent: *\nDisallow: /admin\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
await rm(resolve(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`Prerendered ${paths.length} pages`)

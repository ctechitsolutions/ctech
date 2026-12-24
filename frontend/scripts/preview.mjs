// Serves dist/ with the same clean URLs and rewrites as vercel.json.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = resolve(fileURLToPath(import.meta.url), '../../dist')
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp',
  '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain',
}
const port = Number(process.env.PORT || 4173)

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  const shell = /^\/admin(\/|$)|^\/services\/[^/]+$/.test(path)
  const tries = [path === '/' ? '/index.html' : path, `${path}.html`, shell && '/app-shell.html', '/404.html']
  for (const t of tries.filter(Boolean)) {
    const file = resolve(dist, `.${t}`)
    if (!file.startsWith(dist + sep)) continue
    try {
      const body = await readFile(file)
      res.writeHead(t === '/404.html' ? 404 : 200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
      return res.end(body)
    } catch { /* try the next one */ }
  }
  res.writeHead(404).end()
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`))

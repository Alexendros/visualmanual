import { readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml'
}

/**
 * Sirve un sitio estático aplicando las cabeceras y redirecciones de vercel.json.
 * @param {string} [directory] - Raíz del sitio a servir
 * @param {{ port?: number, config?: { headers: Array, redirects?: Array } }} [options] - Puerto (0 = aleatorio)
 * @returns {Promise<{ url: string, port: number, close: () => Promise<void> }>}
 */
export async function serve(directory = process.cwd(), { port = 0, config: optionsConfig } = {}) {
  const root = resolve(directory)
  const config = optionsConfig ?? JSON.parse(await readFile(resolve(root, 'vercel.json')))

  const matches = (source, path) => {
    if (!source.endsWith('/(.*)')) return source === path
    const prefix = source.replace(/\/\(\.\*\)$/, '')
    return prefix === '' || path === prefix || path.startsWith(prefix + '/')
  }

  const headersFor = path => {
    const headers = {}
    for (const group of config.headers) {
      if (!matches(group.source, path)) continue
      for (const { key, value } of group.headers) headers[key] = value
    }
    return headers
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    const redirect = (config.redirects || []).find(item => item.source === path)
    if (redirect) {
      res.writeHead(redirect.permanent ? 308 : 307, {
        Location: redirect.destination,
        'Cache-Control': 'public, max-age=0, must-revalidate'
      })
      res.end()
      return
    }
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
    const type = path.endsWith('/LICENSE') ? TYPES['.txt'] : TYPES[extname(file)]
    try {
      if (!file.startsWith(root + sep) || !type) throw Error()
      const data = await readFile(file)
      const stamp = (await stat(file)).mtime.toUTCString()
      const cached = req.headers['if-modified-since'] === stamp
      res.writeHead(cached ? 304 : 200, {
        ...headersFor(path),
        'Content-Type': type,
        'Last-Modified': stamp
      })
      res.end(cached ? undefined : data)
    } catch {
      const fallback = await readFile(resolve(root, '404.html')).catch(() => undefined)
      res.writeHead(404, { ...headersFor(path), 'Content-Type': TYPES['.html'] })
      res.end(fallback)
    }
  })

  await new Promise((done, fail) => server.once('error', fail).listen(port, '127.0.0.1', done))
  const actualPort = server.address().port
  return {
    url: 'http://127.0.0.1:' + actualPort,
    port: actualPort,
    close: () => new Promise(done => server.close(done))
  }
}

// Utilidades compartidas para tests de browser — consolidado desde browser-site.mjs
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cp, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { BROWSER } from '../../scripts/utils/constants.mjs'
import { sitio } from '../../scripts/utils/site-data.mjs'

export const pages = sitio.paginas.map(pagina => pagina.href)
export const axeTags = BROWSER.AXE_TAGS

/**
 * Copia el sitio a un directorio temporal para tests aislados.
 * @param {string} destination - Directorio destino
 * @returns {string[]} Versiones encontradas (vX.Y.Z)
 */
export async function stageSite(destination) {
  const versions = (await readdir('.', { withFileTypes: true }))
    .filter(entry => entry.isDirectory() && /^v\d+\.\d+\.\d+$/.test(entry.name))
    .map(entry => entry.name)
    .sort()

  const files = [
    ...pages,
    '404.html',
    'starter.html',
    'starter-theme.js',
    'symbols.svg',
    'LICENSE',
    'tokens.css',
    'components.css',
    'docs.css',
    'color.js',
    'catalog-logic.js',
    'catalog.js',
    'favicon.svg',
    'icons.svg',
    'og.png',
    'tokens.json',
    'tokens.index.json',
    'tokens.resolver.json',
    'tailwind.snippet.js',
    'lista-comprobacion.md',
    'ROADMAP.md',
    'ACCESSIBILITY.md',
    'ADOPTIONS.md',
    'CONTENIDO.md',
    'piezas.json',
    'sitio.json',
    'content',
    'fonts',
    'robots.txt',
    'sitemap.xml',
    'vercel.json',
    ...versions
  ]

  await Promise.all(files.map(file => cp(file, join(destination, file), { recursive: true })))
  return versions
}

/**
 * Ejecuta axe-core y devuelve violaciones formateadas.
 * @param {import("@playwright/test").Page} page
 * @returns {Array<[string, string[]]>}
 */
export async function axeViolations(page) {
  const result = await new AxeBuilder({ page }).withTags(axeTags).analyze()
  return result.violations.map(violation => [
    violation.id,
    violation.nodes.map(node => node.target)
  ])
}

/**
 * Recorrido completo del sitio: CSP, a11y, layout, enlaces, recursos, versiones inmutables.
 * @param {import("playwright").Browser} browser
 * @param {string} origin - URL base del servidor de pruebas
 * @param {string[]} versions - Versiones vX.Y.Z disponibles
 */
export async function checkSite(browser, origin, versions) {
  const missing = BROWSER.MISSING_ROUTE
  const routes = [
    '/',
    ...pages.map(page => '/' + page),
    '/404.html',
    '/starter.html',
    missing,
    ...versions.map(v => '/' + v + '/starter.html')
  ]

  const anchors = new Map()
  const links = new Map()
  const captures = process.env.VISUALMANUAL_CAPTURAS
  if (captures) await mkdir(captures, { recursive: true })

  for (const width of BROWSER.VIEWPORTS) {
    for (const colorScheme of BROWSER.COLOR_SCHEMES) {
      const context = await browser.newContext({
        viewport: { width, height: 800 },
        colorScheme,
        reducedMotion: 'reduce'
      })
      try {
        await context.addInitScript(() => {
          window.cspViolations = []
          document.addEventListener('securitypolicyviolation', event =>
            window.cspViolations.push(event.effectiveDirective)
          )
        })
        const page = await context.newPage()
        let failures = []
        page.on('pageerror', error => failures.push(error.message))
        page.on('requestfailed', request =>
          failures.push(request.url() + ' ' + request.failure()?.errorText)
        )
        page.on('response', response => {
          if (response.status() >= 400 && response.url() !== origin + missing) {
            failures.push(response.status() + ' ' + response.url())
          }
        })
        page.on('console', message => {
          if (message.type() !== 'error') return
          if (message.location().url === origin + missing && message.text().includes('404')) return
          failures.push(message.text())
        })

        for (const route of routes) {
          failures = []
          const label = `${route} · ${width} px · ${colorScheme}`
          const response = await page.goto(origin + route)
          assert.equal(response.status(), route === missing ? 404 : 200, label)
          await page.evaluate(() => document.fonts.ready)
          assert.equal(await page.locator('h1').count(), 1, label)

          const layout = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ids: [...document.querySelectorAll('[id]')].map(node => node.id),
            hrefs: [...document.querySelectorAll('a[href], link[href], svg use[href]')].map(node =>
              node.getAttribute('href')
            ),
            csp: window.cspViolations
          }))

          assert(layout.overflow <= 1, `Desborde de ${layout.overflow} px en ${label}`)
          assert.equal(new Set(layout.ids).size, layout.ids.length, `ID duplicado en ${label}`)
          assert.deepEqual(layout.csp, [], `Incidencias de CSP en ${label}`)
          assert.deepEqual(await axeViolations(page), [], label)
          assert.deepEqual(failures, [], label)

          anchors.set(route, new Set(layout.ids))
          links.set(route, new Set(layout.hrefs))

          if (captures && (route === '/' || pages.slice(1).some(name => route === '/' + name))) {
            const name = route === '/' ? 'index' : route.slice(1, -5)
            await page.screenshot({ path: join(captures, `${name}-${width}-${colorScheme}.png`) })
          }
        }
      } finally {
        await context.close()
      }
    }
  }

  // Validar enlaces internos y anclas
  const resources = new Set()
  for (const [route, hrefs] of links) {
    for (const href of hrefs) {
      const target = new URL(href, origin + route)
      if (target.origin !== origin) continue
      if (anchors.has(target.pathname)) {
        const id = decodeURIComponent(target.hash.slice(1))
        if (id) assert(anchors.get(target.pathname).has(id), `Ancla rota en ${route}: ${href}`)
      } else {
        resources.add(target.pathname)
      }
    }
  }
  for (const path of resources) {
    assert.equal((await fetch(origin + path)).status, 200, `Recurso roto: ${path}`)
  }

  // Archivos de publicación
  for (const [path, type] of [
    ['/robots.txt', 'text/plain'],
    ['/sitemap.xml', 'application/xml']
  ]) {
    const response = await fetch(origin + path)
    assert.equal(response.status, 200, path)
    assert.equal(response.headers.get('content-type').split(';')[0], type, path)
  }

  // Versiones inmutables + SRI
  for (const version of versions) {
    const response = await fetch(`${origin}/${version}/sri.json`)
    assert.equal(response.status, 200, version)
    const sri = await response.json()
    assert.deepEqual(Object.keys(sri).sort(), ['components.css', 'tokens.css'], version)
    for (const [file, declared] of Object.entries(sri)) {
      const path = `/${version}/${file}`
      const asset = await fetch(origin + path)
      assert.equal(asset.status, 200, path)
      assert.equal(asset.headers.get('access-control-allow-origin'), '*', path)
      assert.match(asset.headers.get('cache-control'), /\bimmutable\b/, path)
      const actual =
        'sha384-' +
        createHash('sha384')
          .update(Buffer.from(await asset.arrayBuffer()))
          .digest('base64')
      if (path === '/v0.3.0/components.css') {
        // Histórico: hoja y metadato se conservan como se publicaron
        assert.equal(
          declared,
          'sha384-JsN/TGu4fARL2G5RKdWNRaczum48W5vtx90+yF932Ukwkjm2rwfCBLfx94kMSKn7',
          path
        )
        assert.equal(
          actual,
          'sha384-xCYNKqHS46K1rAP42dE/5kOstMSrkcvR4C/D0XTNs3uNpr6NV5iGCwbr0AdCV1M0',
          path
        )
      } else {
        assert.equal(actual, declared, path)
      }
    }
  }
  console.log(
    `Recorrido del sitio OK · ${routes.length * 6} visitas y ${resources.size} recursos enlazados.`
  )
}

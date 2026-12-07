import { writeFile } from 'node:fs/promises'
import { expect, test } from './project-fixtures.mjs'

test.use({ reducedMotion: 'reduce' })

const limits = { lcp: 2500, cls: 0.1, tbt: 200, inp: 200, fcp: 1800, ttfb: 800 }
const PAGES = ['/', '/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']

// Se ejecuta antes del código de cada documento, también en las navegaciones de la misma página.
function observePerformance() {
  const available = globalThis.PerformanceObserver?.supportedEntryTypes ?? []
  const observers = {}
  for (const type of [
    'paint',
    'largest-contentful-paint',
    'layout-shift',
    'longtask',
    'event',
    'first-input'
  ]) {
    if (!available.includes(type)) continue
    const entries = []
    const observer = new PerformanceObserver(list => entries.push(...list.getEntries()))
    observer.observe({
      type,
      buffered: true,
      ...(type === 'event' ? { durationThreshold: 16 } : {})
    })
    observers[type] = { observer, entries }
  }
  const measured = value => ({ status: 'measured', value })
  const unavailable = reason => ({ status: 'unavailable', reason })
  const result = (type, value) =>
    !observers[type]
      ? unavailable('API no disponible: ' + type)
      : value === undefined
        ? unavailable('Sin entradas en la ventana observada')
        : measured(value)
  const entries = (type, end) =>
    (observers[type]?.entries ?? [])
      .filter(entry => entry.startTime <= end)
      .sort((a, b) => a.startTime - b.startTime)

  window.visualmanualPerformance = (navigationEnd = performance.now()) => {
    for (const { observer, entries: collected } of Object.values(observers)) {
      collected.push(...observer.takeRecords())
    }
    const nav = performance.getEntriesByType('navigation')[0]
    const fcp = entries('paint', navigationEnd).find(
      entry => entry.name === 'first-contentful-paint'
    )
    const lcp = entries('largest-contentful-paint', navigationEnd).at(-1)?.startTime

    let cls = 0
    let windowStart = -Infinity
    let last = -Infinity
    let sum = 0
    for (const entry of entries('layout-shift', navigationEnd)) {
      if (entry.hadRecentInput) continue
      if (entry.startTime - last >= 1000 || entry.startTime - windowStart >= 5000) {
        windowStart = entry.startTime
        sum = 0
      }
      last = entry.startTime
      sum += entry.value
      cls = Math.max(cls, sum)
    }

    const tbt =
      fcp &&
      entries('longtask', navigationEnd).reduce((total, entry) => {
        const start = Math.max(entry.startTime, fcp.startTime)
        const end = Math.min(entry.startTime + entry.duration, navigationEnd)
        return total + Math.max(0, end - start - 50)
      }, 0)
    const interactions = new Map()
    for (const entry of [
      ...entries('event', performance.now()),
      ...entries('first-input', performance.now())
    ]) {
      if (!entry.interactionId) continue
      const previous = interactions.get(entry.interactionId) ?? 0
      interactions.set(entry.interactionId, Math.max(previous, entry.duration))
    }
    const latencies = [...interactions.values()].sort((a, b) => b - a)
    const count = performance.interactionCount ?? latencies.length
    const inp = latencies[Math.min(latencies.length - 1, Math.floor(count / 50))]
    return {
      ttfb:
        nav?.responseStart > 0
          ? measured(nav.responseStart - nav.startTime)
          : unavailable('Navegación sin respuesta medida'),
      fcp: result('paint', fcp?.startTime),
      lcp: result('largest-contentful-paint', lcp),
      cls: result('layout-shift', cls),
      tbt:
        observers.longtask && !fcp
          ? unavailable('Sin FCP para iniciar la ventana de TBT')
          : result('longtask', tbt),
      inp: result('event', inp)
    }
  }
}

function assess(metrics, budget = limits) {
  return Object.fromEntries(
    Object.entries(budget).map(([name, limit]) => {
      const metric = metrics[name]
      return [
        name,
        {
          ...metric,
          limit,
          verdict:
            metric.status === 'unavailable'
              ? 'unavailable'
              : metric.value <= limit
                ? 'pass'
                : 'fail'
        }
      ]
    })
  )
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}

async function sample(page, url) {
  const response = await page.goto(url)
  expect(response?.ok(), 'No se pudo cargar la página medida').toBe(true)
  await settle(page)
  await page
    .waitForFunction(
      () => {
        const types = globalThis.PerformanceObserver?.supportedEntryTypes ?? []
        const report = window.visualmanualPerformance()
        return (
          (!types.includes('paint') || report.fcp.status === 'measured') &&
          (!types.includes('largest-contentful-paint') || report.lcp.status === 'measured')
        )
      },
      null,
      { timeout: 2500 }
    )
    .catch(error => {
      if (error.name !== 'TimeoutError') throw error
    })
  const navigationEnd = await page.evaluate(() => performance.now())
  await page.locator('#abrir-busqueda').click()
  await settle(page)
  return page.evaluate(end => window.visualmanualPerformance(end), navigationEnd)
}

async function checkBudget(metrics, testInfo, label, browserName) {
  const report = assess(metrics)
  const path = testInfo.outputPath('performance-' + label + '.json')
  await writeFile(path, JSON.stringify(report, null, 2) + '\n')
  await testInfo.attach('performance-' + label, { path, contentType: 'application/json' })
  for (const [metric, result] of Object.entries(report)) {
    if (result.verdict === 'unavailable') {
      testInfo.annotations.push({
        type: 'sin-medición',
        description: metric + ': ' + result.reason
      })
      continue
    }
    expect(result.verdict, `${label}: ${metric} (${result.value})`).toBe('pass')
  }
  expect(report.ttfb.verdict, 'Navegación sin TTFB').toBe('pass')
  if (browserName === 'chromium') {
    for (const metric of ['fcp', 'lcp', 'cls', 'tbt']) {
      expect(report[metric].verdict, `${label}: Chromium debe medir ${metric}`).toBe('pass')
    }
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(observePerformance)
})

test.describe('Presupuesto de rendimiento', () => {
  for (const path of PAGES) {
    test(`${path}: presupuesto de laboratorio`, async ({
      page,
      suiteSite: site,
      browserName
    }, testInfo) => {
      await checkBudget(
        await sample(page, site.url + path),
        testInfo,
        path === '/' ? 'portada' : path.slice(1),
        browserName
      )
    })
  }
  test('portada en tema oscuro', async ({ page, suiteSite: site, browserName }, testInfo) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await checkBudget(await sample(page, site.url + '/'), testInfo, 'portada-oscura', browserName)
  })
  test('una API ausente no produce un aprobado', async ({ page }) => {
    await page.goto('about:blank')
    await page.evaluate(() => {
      delete globalThis.PerformanceObserver
    })
    await page.evaluate(observePerformance)
    const result = await page.evaluate(() => window.visualmanualPerformance())
    const report = assess(result, { lcp: limits.lcp, tbt: limits.tbt })
    expect(report.lcp).toMatchObject({ verdict: 'unavailable', reason: /API no disponible/ })
    expect(report.lcp).not.toHaveProperty('value')
    expect(report.tbt.verdict).toBe('unavailable')
  })
  test('un contenido tardío y un desplazamiento superan sus presupuestos', async ({
    page,
    suiteSite: site,
    browserName
  }) => {
    test.skip(browserName !== 'chromium', 'La página de control requiere LCP y Layout Instability')
    await page.route('**/control-rendimiento.html', route =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
        <main style="width:100%;height:90vh;background:#eee"><h1 style="font:40px sans-serif">Contenido inicial</h1></main>
        <script>
          setTimeout(() => {
            const heading = document.createElement('h2');
            heading.style.cssText = 'height:45vh;margin:0;font:60px sans-serif';
            heading.textContent = 'Contenido principal que llega tarde y desplaza la página';
            document.body.prepend(heading);
          }, 2700);
        </script>`
      })
    )
    await page.goto(site.url + '/control-rendimiento.html')
    await page.getByRole('heading', { name: /contenido principal/i }).waitFor()
    await settle(page)
    const results = assess(await page.evaluate(() => window.visualmanualPerformance()), {
      lcp: limits.lcp,
      cls: limits.cls
    })
    expect(results.lcp.verdict).toBe('fail')
    expect(results.cls.verdict).toBe('fail')
  })
})

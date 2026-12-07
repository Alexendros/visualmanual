// Tests de rendimiento: Core Web Vitals con umbrales "Good"
import { expect, test } from './project-fixtures.mjs'

test.use({ reducedMotion: 'reduce' })

const THRESHOLDS = {
  LCP_MAX_MS: 2500,
  CLS_MAX: 0.1,
  TBT_MAX_MS: 200,
  INP_MAX_MS: 200,
  FCP_MAX_MS: 1800,
  TTFB_MAX_MS: 800
}

const PAGES = ['/', '/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']

test.describe('Performance Budget', () => {
  const getMetrics = async page => {
    return page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0]
      const paint = performance.getEntriesByType('paint')
      const cls = performance.getEntriesByType('layout-shift')
      const lcp = performance.getEntriesByType('largest-contentful-paint')
      const fcp = paint.find(e => e.name === 'first-contentful-paint')
      const totalCLS = cls.reduce((sum, e) => (e.hadRecentInput ? sum : sum + e.value), 0)
      return {
        fcp: fcp ? fcp.startTime : 0,
        lcp: lcp && lcp[0] ? lcp[0].startTime : 0,
        cls: totalCLS,
        ttfb: navigation ? navigation.responseStart - navigation.requestStart : 0,
        loadComplete: navigation ? navigation.loadEventEnd - navigation.fetchStart : 0
      }
    })
  }

  const assertMetrics = (metrics, label) => {
    expect(metrics.fcp).toBeLessThanOrEqual(THRESHOLDS.FCP_MAX_MS, `${label}: FCP`)
    expect(metrics.lcp).toBeLessThanOrEqual(THRESHOLDS.LCP_MAX_MS, `${label}: LCP`)
    expect(metrics.cls).toBeLessThanOrEqual(THRESHOLDS.CLS_MAX, `${label}: CLS`)
    expect(metrics.ttfb).toBeLessThanOrEqual(THRESHOLDS.TTFB_MAX_MS, `${label}: TTFB`)
  }

  for (const path of PAGES) {
    test(`${path}: Core Web Vitals dentro del presupuesto`, async ({ page, suiteSite: site }) => {
      await page.goto(site.url + path)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(1000)
      const metrics = await getMetrics(page)
      console.log(`${path} metrics:`, JSON.stringify(metrics))
      assertMetrics(metrics, path)
    })
  }

  test('homepage: métricas en claro y oscuro', async ({ page, suiteSite: site }) => {
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(site.url + '/')
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(1000)
      const metrics = await getMetrics(page)
      assertMetrics(metrics, `homepage ${scheme}`)
    }
  })
})

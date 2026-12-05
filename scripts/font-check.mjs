// Mide la primera visita y la recarga con el mismo perfil y servidor.
import { chromium } from 'playwright'
import { serve } from './serve.mjs'

const site = await serve(process.argv[2] || '.')
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    window.fontCLS = 0
    new PerformanceObserver(list => {
      for (const entry of list.getEntries())
        if (!entry.hadRecentInput) window.fontCLS += entry.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  for (const visit of ['fría', 'recarga']) {
    await page.goto(site.url)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    console.log(
      visit,
      browser.version(),
      await page.evaluate(() => ({
        cls: window.fontCLS,
        fuentes: performance
          .getEntriesByType('resource')
          .filter(r => r.name.endsWith('.woff2'))
          .map(r => ({
            archivo: r.name.split('/').pop(),
            transferidos: r.transferSize,
            ms: Math.round(r.duration)
          }))
      }))
    )
  }
} finally {
  await browser.close()
  await site.close()
}

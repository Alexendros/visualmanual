// Tests de regresión visual con screenshots comparados contra baseline
import { expect, test } from './project-fixtures.mjs'

const VIEWPORTS = [
  { name: 'mobile', width: 320, height: 800 },
  { name: 'tablet', width: 768, height: 800 },
  { name: 'desktop', width: 1280, height: 800 }
]

const THEMES = ['light', 'dark']
const PAGES = ['/', '/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']

// Las baselines se generan en local y se ejecutan en CI (otro entorno de fuentes),
// por lo que se tolera el antialiasing (~1% de píxeles) sin ocultar cambios
// estructurales. Si se generan las baselines en CI, pueden endurecerse.
const SCREENSHOT_OPTIONS = {
  maxDiffPixels: 100000,
  threshold: 0.01,
  fullPage: true,
  timeout: 30000
}

test.describe('Regresión visual', () => {
  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      for (const pagePath of PAGES) {
        const testName = `${pagePath.replace(/\//g, '') || 'home'} · ${vp.name} · ${theme}`
        test(testName, async ({ page }, testInfo) => {
          await page.setViewportSize({ width: vp.width, height: vp.height })
          await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
          await page.goto(pagePath)
          await page.evaluate(() => document.fonts.ready)
          await page.waitForFunction(
            () => document.fonts.ready && document.readyState === 'complete'
          )

          const screenshotName = `${testInfo.title.replace(/[^a-z0-9]/gi, '_')}`
          await expect(page).toHaveScreenshot(screenshotName + '.png', SCREENSHOT_OPTIONS)
        })
      }
    }
  }

  test('componentes: preview boton claro|oscuro', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto('/componentes.html#boton')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => document.fonts.ready && document.readyState === 'complete')

    await expect(page.locator('[data-piece-preview="boton"]')).toHaveScreenshot(
      'boton-preview-light.png',
      SCREENSHOT_OPTIONS
    )

    await page.locator(".segment [data-choice='dark']").click()
    await page.waitForFunction(() => document.fonts.ready && document.readyState === 'complete')
    await expect(page.locator('[data-piece-preview="boton"]')).toHaveScreenshot(
      'boton-preview-dark.png',
      SCREENSHOT_OPTIONS
    )
  })
})

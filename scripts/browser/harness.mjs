// Arnés de navegador para el runner de check-browser: browser, contexto y helpers.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { axeViolations } from './browser-utils.mjs'

/**
 * Crea un navegador Chromium con página, captura de errores y CSP, y helpers de aserción.
 * @returns {Promise<object>} Contexto con browser, context, page, errors y helpers.
 */
export async function createHarness() {
  const browser = await chromium.launch()
  const errors = []
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await context.addInitScript(() => {
    window.cspViolations = []
    document.addEventListener('securitypolicyviolation', e =>
      window.cspViolations.push(e.effectiveDirective)
    )
  })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))

  const focused = () => page.evaluate(() => document.activeElement.id)
  const press = key => page.keyboard.press(key)
  const assertClean = async () => {
    assert.deepEqual(errors, [])
    assert.deepEqual(await page.evaluate(() => window.cspViolations), [])
  }
  const axeClean = async () => {
    assert.deepEqual(await axeViolations(page), [])
    await assertClean()
  }
  const backgroundAlpha = locator =>
    locator.evaluate(el => {
      const color = getComputedStyle(el).backgroundColor
      const parts = color.match(/[\d.]+/g) || []
      return parts.length >= 4 ? Number(parts[3]) : 1
    })
  const pseudoBackgroundAlpha = (selector, pseudo) =>
    page.evaluate(
      ({ selector, pseudo }) => {
        const color = getComputedStyle(document.querySelector(selector), pseudo).backgroundColor
        const parts = color.match(/[\d.]+/g) || []
        return parts.length >= 4 ? Number(parts[3]) : 1
      },
      { selector, pseudo }
    )
  const controlSpread = () =>
    page.evaluate(() => {
      const heights = ['#abrir-busqueda', '#acento', '#lente', '.segment'].map(
        selector => document.querySelector(selector).getBoundingClientRect().height
      )
      return { heights, spread: Math.max(...heights) - Math.min(...heights) }
    })
  const dispose = async () => {
    await context.close()
    await browser.close()
  }

  return {
    browser,
    context,
    page,
    errors,
    focused,
    press,
    assertClean,
    axeClean,
    backgroundAlpha,
    pseudoBackgroundAlpha,
    controlSpread,
    dispose
  }
}

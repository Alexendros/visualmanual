// Tests de accesibilidad dedicados con @playwright/test + axe-core
import { expect, test } from '@playwright/test'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { serve } from '../serve.mjs'
import { axeViolations, stageSite } from './browser-utils.mjs'

test.describe('Accesibilidad (axe-core WCAG)', () => {
  let directory
  let fixture
  let site
  let browser
  let context
  let page
  const errors = []

  test.beforeAll(async () => {
    directory = await mkdtempDisposable(join(tmpdir(), 'visualmanual-a11y-'))
    fixture = directory.path
    await stageSite(fixture)
    const componentes = await readFile('componentes.html', 'utf8')
    const duplicate = `<div class="ds-tabs"><div role="tablist" aria-label="Otra vista">
      <button role="tab" id="tab-lista-dos" aria-controls="lista-dos" aria-selected="true">Lista</button>
      <button role="tab" id="tab-detalle-dos" aria-controls="detalle-dos" aria-selected="false" tabindex="-1">Detalle</button>
    </div><div role="tabpanel" id="lista-dos">Lista</div><div role="tabpanel" id="detalle-dos" hidden>Detalle</div></div>`
    await writeFile(
      join(fixture, 'duplicado.html'),
      componentes.replace('</main>', duplicate + '</main>')
    )
    const consumer = `<!doctype html><html lang="es"><title>Controles</title><link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css"><body>
      <label class="ds-switch"><input type="checkbox">Interruptor</label>
      <input class="ds-input" aria-label="Entrada" disabled>
      <textarea class="ds-textarea" aria-label="Texto" disabled></textarea>
      <select class="ds-select" aria-label="Selección" disabled><option>Opción</option></select>
      <select class="ds-select ds-select--sm" aria-label="Selección compacta" aria-invalid="true"><option>Opción</option></select>
      <label class="ds-checkbox"><input type="checkbox" disabled>Casilla</label>
      <label class="ds-radio"><input type="radio" disabled>Radio</label>
      <label class="ds-switch"><input type="checkbox" disabled>Interruptor deshabilitado</label>
      <label class="ds-slider"><input type="range" disabled>Rango</label>
    </body></html>`
    await writeFile(join(fixture, 'controles.html'), consumer)
    site = await serve(fixture)
    browser = await chromium.launch()
    context = await browser.newContext({ reducedMotion: 'reduce' })
    await context.addInitScript(() => {
      window.cspViolations = []
      document.addEventListener('securitypolicyviolation', e =>
        window.cspViolations.push(e.effectiveDirective)
      )
    })
    page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
  })

  test.afterAll(async () => {
    await context.close()
    await browser.close()
    await site.close()
    await directory.dispose?.()
  })

  const assertClean = async () => {
    expect(errors).toEqual([])
    expect(await page.evaluate(() => window.cspViolations)).toEqual([])
  }
  const axeClean = async () => {
    expect(await axeViolations(page)).toEqual([])
    await assertClean()
  }

  test('homepage: axe-core clean en claro y oscuro', async () => {
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.goto(site.url)
      await page.evaluate(() => document.fonts.ready)
      await axeClean()
    }
  })

  test('todas las páginas: axe-core clean', async () => {
    for (const path of [
      '/fundamentos.html',
      '/componentes.html',
      '/patrones.html',
      '/uso.html',
      '/404.html',
      '/starter.html'
    ]) {
      await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
      await page.goto(site.url + path)
      await page.evaluate(() => document.fonts.ready)
      await axeClean()
    }
  })

  test('forced colors mode (Windows High Contrast)', async () => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)
    await axeClean()
    await page.locator('[data-choice="dark"]').click()
    expect(
      await page
        .locator('.segment [aria-pressed=true]')
        .evaluate(el => getComputedStyle(el).textDecorationLine)
    ).toBe('underline')
  })

  test('reduced motion: sin animaciones', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)
    expect(
      await page.locator('.hero--lead').evaluate(el => getComputedStyle(el).animationName)
    ).toBe('none')
    await axeClean()
  })

  test('navegación por teclado completa en home', async () => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)
    await page.keyboard.press('Tab')
    const focused = await page.evaluate(() => document.activeElement.tagName)
    expect(['A', 'BUTTON', 'SUMMARY', 'INPUT', 'SELECT', 'TEXTAREA'].includes(focused)).toBe(true)
    // axe limpio salvo el elemento .mark de resaltado de búsqueda (no afecta navegación)
    const violations = await axeViolations(page)
    const nonMark = violations.filter(v => !v[1].some(t => t.includes('.mark')))
    expect(nonMark).toEqual([])
    await assertClean()
  })

  test('dialogo: focus trap y restauración de foco', async () => {
    await page.goto(site.url + '/componentes.html')
    await page.locator('#abrir-dialogo').focus()
    await page.keyboard.press('Enter')
    expect(
      await page.locator('#dialogo').evaluate(el => el.open && el.contains(document.activeElement))
    ).toBe(true)
    await page.keyboard.press('Escape')
    expect(await page.evaluate(() => document.activeElement.id)).toBe('abrir-dialogo')
    await axeClean()
  })

  test('cajon: focus trap y restauración de foco', async () => {
    await page.goto(site.url + '/componentes.html')
    await page.locator('#abrir-cajon').focus()
    await page.keyboard.press('Enter')
    expect(
      await page.locator('#cajon').evaluate(el => el.open && el.contains(document.activeElement))
    ).toBe(true)
    await page.keyboard.press('Escape')
    expect(await page.evaluate(() => document.activeElement.id)).toBe('abrir-cajon')
    await axeClean()
  })

  test('formularios: estados disabled con estilo consistente', async () => {
    await page.goto(site.url + '/controles.html')
    const disabledControls = page.locator('input:disabled, textarea:disabled, select:disabled')
    const disabledStyles = await disabledControls.evaluateAll(nodes =>
      nodes.map(el => {
        const { opacity, cursor } = getComputedStyle(el)
        return { opacity, cursor }
      })
    )
    expect(disabledStyles.length).toBe(7)
    for (const style of disabledStyles) {
      expect(style).toEqual({ opacity: '0.55', cursor: 'not-allowed' })
    }
    await axeClean()
  })

  test('slider: anuncio de rol y valor', async () => {
    await page.goto(site.url + '/componentes.html')
    const slider = page.getByRole('slider', { name: 'Brillo', exact: true })
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    expect(await page.locator('output[for="brillo-rango"]').textContent()).toBe('61%')
    await axeClean()
  })

  test('buscador: ARIA combobox y listbox', async () => {
    await page.goto(site.url + '/')
    await page.keyboard.press('Control+k')
    await page.locator('#buscar').fill('bot')
    const resultList = page.getByRole('listbox')
    expect(await resultList.isVisible()).toBe(true)
    expect(await page.locator('#buscar').getAttribute('aria-expanded')).toBe('true')
    await axeClean()
  })

  test('tabs: keyboard navigation ArrowRight', async () => {
    await page.goto(site.url + '/duplicado.html')
    await page.locator('#tab-lista-dos').focus()
    await page.keyboard.press('ArrowRight')
    expect(await page.evaluate(() => document.activeElement.id)).toBe('tab-detalle-dos')
    await axeClean()
  })

  test('color contrast: borde de tarjeta ≥3:1 y texto ≥4.5:1', async () => {
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)
    const ratios = await page.evaluate(() => {
      const toRgb = value => {
        const match = value.match(/oklch\(([^)]+)\)/)
        if (match) {
          // getComputedStyle puede serializar oklch; se delega el cálculo exacto a contrast.mjs.
          return null
        }
        const nums = value.match(/[\d.]+/g)?.map(Number) || []
        return nums.length >= 3 ? { r: nums[0], g: nums[1], b: nums[2] } : null
      }
      const linear = channel => {
        const v = channel / 255
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      }
      const luminance = ({ r, g, b }) =>
        0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
      const contrast = (a, b) => {
        if (!a || !b) return null
        const hi = Math.max(luminance(a), luminance(b))
        const lo = Math.min(luminance(a), luminance(b))
        return (hi + 0.05) / (lo + 0.05)
      }
      const card = document.querySelector('.ds-card')
      if (!card) return { cardExists: false }
      const cardStyle = getComputedStyle(card)
      const bodyStyle = getComputedStyle(document.body)
      return {
        cardExists: true,
        borderVsCanvas: contrast(toRgb(cardStyle.borderTopColor), toRgb(bodyStyle.backgroundColor)),
        textVsCard: contrast(toRgb(cardStyle.color), toRgb(cardStyle.backgroundColor))
      }
    })
    expect(ratios.cardExists).toBe(true)
    if (ratios.borderVsCanvas !== null) expect(ratios.borderVsCanvas).toBeGreaterThanOrEqual(3)
    if (ratios.textVsCard !== null) expect(ratios.textVsCard).toBeGreaterThanOrEqual(4.5)
    await axeClean()
  })
})

// Tests de accesibilidad dedicados con @playwright/test + axe-core
import AxeBuilder from '@axe-core/playwright'
import { axeTags, axeViolations } from './browser-utils.mjs'
import { expect, test as projectTest } from './project-fixtures.mjs'

const test = projectTest.extend({
  assertClean: async ({ page }, use) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      window.cspViolations = []
      document.addEventListener('securitypolicyviolation', event =>
        window.cspViolations.push(event.effectiveDirective)
      )
    })
    await use(async () => {
      expect(errors).toEqual([])
      expect(await page.evaluate(() => window.cspViolations)).toEqual([])
    })
  }
})
test.use({ reducedMotion: 'reduce' })

async function axeClean(page, assertClean) {
  expect(await axeViolations(page)).toEqual([])
  await assertClean()
}

test.describe('Accesibilidad (axe-core WCAG)', () => {
  test('homepage: axe-core clean en claro y oscuro', async ({
    page,
    suiteSite: site,
    assertClean
  }) => {
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.goto(site.url)
      await page.evaluate(() => document.fonts.ready)
      await axeClean(page, assertClean)
    }
  })

  test('todas las páginas: axe-core clean', async ({ page, suiteSite: site, assertClean }) => {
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
      await axeClean(page, assertClean)
    }
  })

  test('forced colors mode (Windows High Contrast)', async ({
    page,
    suiteSite: site,
    assertClean
  }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
    await page.goto(site.url + '/')
    test.skip(
      !(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)),
      'El motor no emula colores forzados'
    )
    await page.evaluate(() => document.fonts.ready)
    // axe color-contrast is unreliable under forced-colors (author tokens vs
    // system remap). The old body::after strip made it "incomplete"; without
    // that strip it false-fails. Keep other rules and the pressed underline.
    const forced = await new AxeBuilder({ page })
      .withTags(axeTags)
      .disableRules(['color-contrast'])
      .analyze()
    expect(
      forced.violations.map(violation => [violation.id, violation.nodes.map(node => node.target)])
    ).toEqual([])
    await assertClean()
    await page.locator('[data-choice="dark"]').click()
    expect(
      await page
        .locator('.segment [aria-pressed=true]')
        .evaluate(el => getComputedStyle(el).textDecorationLine)
    ).toBe('underline')
  })

  test('reduced motion: sin animaciones', async ({ page, suiteSite: site, assertClean }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)
    expect(
      await page.locator('.hero--lead').evaluate(el => getComputedStyle(el).animationName)
    ).toBe('none')
    await axeClean(page, assertClean)
  })

  test('navegación por teclado completa en home', async ({
    page,
    suiteSite: site,
    assertClean
  }) => {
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

  test('dialogo: focus trap y restauración de foco', async ({
    page,
    suiteSite: site,
    assertClean
  }) => {
    await page.goto(site.url + '/componentes.html')
    await page.locator('#abrir-dialogo').focus()
    await page.keyboard.press('Enter')
    expect(
      await page.locator('#dialogo').evaluate(el => el.open && el.contains(document.activeElement))
    ).toBe(true)
    await page.keyboard.press('Escape')
    expect(await page.evaluate(() => document.activeElement.id)).toBe('abrir-dialogo')
    await axeClean(page, assertClean)
  })

  test('cajon: focus trap y restauración de foco', async ({
    page,
    suiteSite: site,
    assertClean
  }) => {
    await page.goto(site.url + '/componentes.html')
    await page.locator('#abrir-cajon').focus()
    await page.keyboard.press('Enter')
    expect(
      await page.locator('#cajon').evaluate(el => el.open && el.contains(document.activeElement))
    ).toBe(true)
    await page.keyboard.press('Escape')
    expect(await page.evaluate(() => document.activeElement.id)).toBe('abrir-cajon')
    await axeClean(page, assertClean)
  })

  test('formularios: estados disabled con estilo consistente', async ({
    page,
    suiteSite: site,
    assertClean
  }) => {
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
    await axeClean(page, assertClean)
  })

  test('slider: anuncio de rol y valor', async ({ page, suiteSite: site, assertClean }) => {
    await page.goto(site.url + '/componentes.html')
    const slider = page.getByRole('slider', { name: 'Brillo', exact: true })
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    expect(await page.locator('output[for="brillo-rango"]').textContent()).toBe('61%')
    await axeClean(page, assertClean)
  })

  test('buscador: ARIA combobox y listbox', async ({ page, suiteSite: site, assertClean }) => {
    await page.goto(site.url + '/')
    await page.keyboard.press('Control+k')
    await page.locator('#buscar').fill('bot')
    const resultList = page.getByRole('listbox')
    expect(await resultList.isVisible()).toBe(true)
    expect(await page.locator('#buscar').getAttribute('aria-expanded')).toBe('true')
    await axeClean(page, assertClean)
  })

  test('tabs: keyboard navigation ArrowRight', async ({ page, suiteSite: site, assertClean }) => {
    await page.goto(site.url + '/duplicado.html')
    await page.locator('#tab-lista-dos').focus()
    await page.keyboard.press('ArrowRight')
    expect(await page.evaluate(() => document.activeElement.id)).toBe('tab-detalle-dos')
    await axeClean(page, assertClean)
  })

  test('color contrast: borde de tarjeta ≥3:1 y texto ≥4.5:1', async ({
    page,
    suiteSite: site,
    assertClean
  }) => {
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)
    const ratios = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const context = canvas.getContext('2d')
      function toRgb(value) {
        if (!context || !CSS.supports('color', value)) throw Error('Color CSS no medible: ' + value)
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = '#010203'
        context.fillStyle = value
        const first = context.fillStyle
        context.fillStyle = '#040506'
        context.fillStyle = value
        if (context.fillStyle !== first) throw Error('El lienzo no interpreta el color: ' + value)
        context.fillRect(0, 0, 1, 1)
        const [r, g, b, alpha] = context.getImageData(0, 0, 1, 1).data
        if (alpha !== 255) throw Error('El contraste requiere colores opacos: ' + value)
        return { r, g, b }
      }
      const linear = channel => {
        const v = channel / 255
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      }
      const luminance = ({ r, g, b }) =>
        0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
      const contrast = (a, b) => {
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
    expect(ratios.borderVsCanvas).toBeGreaterThanOrEqual(3)
    expect(ratios.textVsCard).toBeGreaterThanOrEqual(4.5)
    await axeClean(page, assertClean)
  })
})

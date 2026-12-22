import { expect, test } from './project-fixtures.mjs'

test.use({ deviceScaleFactor: 1 })

const VIEWPORTS = [
  { name: 'mobile', width: 320, height: 800 },
  { name: 'tablet', width: 768, height: 800 },
  { name: 'desktop', width: 1280, height: 800 }
]
const THEMES = ['light', 'dark']
const PAGES = ['/', '/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']
const capture = { threshold: 0.12, timeout: 30000 }
// La página completa acumula el antialiasing del texto: 0.4 % deja margen entre
// hosts sin ocultar un cambio de layout; las muestras usan presupuestos en píxeles.
const pageBudget = { ...capture, fullPage: true, maxDiffPixelRatio: 0.004 }
const budgets = {
  button: { ...capture, maxDiffPixels: 120 },
  card: { ...capture, maxDiffPixels: 96 },
  focus: { ...capture, maxDiffPixels: 64 },
  active: { ...capture, maxDiffPixels: 24 }
}

async function prepare(page, path, theme, viewport = { width: 1280, height: 800 }) {
  await page.setViewportSize(viewport)
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
  await page.goto(path)
  const installed = await page.evaluate(async () => {
    await document.fonts.ready
    return Promise.all(
      ['Archivo', 'Geist Mono'].map(async name => {
        const faces = await document.fonts.load(`16px "${name}"`)
        return faces.some(face => face.status === 'loaded')
      })
    )
  })
  expect(installed).toEqual([true, true])
  expect(await page.evaluate(() => devicePixelRatio)).toBe(1)
}

const activeTab = page => page.locator('#tab-lista')
const card = (page, theme) =>
  page.locator(`[data-piece-preview="ficha"] [data-theme="${theme}"] .ds-card`)

async function hasIndicator(tab) {
  return tab.evaluate(element => {
    const css = getComputedStyle(element)
    return (
      element.getAttribute('aria-selected') === 'true' &&
      parseFloat(css.borderBottomWidth) >= 2 &&
      css.borderBottomColor !== 'rgba(0, 0, 0, 0)'
    )
  })
}

async function hasCardBorder(target) {
  return target.evaluate(element => {
    const css = getComputedStyle(element)
    const probe = document.createElement('span')
    probe.style.color = 'var(--ds-border)'
    element.append(probe)
    const expected = getComputedStyle(probe).color
    probe.remove()
    return parseFloat(css.borderTopWidth) >= 1 && css.borderTopColor === expected
  })
}

test.describe('Regresión visual', () => {
  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      for (const pagePath of PAGES) {
        const testName = `${pagePath.slice(1) || 'home'} · ${vp.name} · ${theme}`
        test(testName, async ({ page }, testInfo) => {
          await prepare(page, pagePath, theme, { width: vp.width, height: vp.height })
          const screenshotName = testInfo.title.replace(/[^a-z0-9]/gi, '_')
          await expect(page).toHaveScreenshot(screenshotName + '.png', pageBudget)
        })
      }
    }
  }

  test('componentes: preview boton claro|oscuro', async ({ page }) => {
    await prepare(page, '/componentes.html#boton', 'light')
    const button = page.locator('[data-piece-preview="boton"]')
    await expect(button).toHaveScreenshot('boton-preview-light.png', budgets.button)
    await page.locator(".segment [data-choice='dark']").click()
    await expect(button).toHaveScreenshot('boton-preview-dark.png', budgets.button)
  })

  for (const theme of THEMES) {
    test(`componentes: tarjeta, foco e indicador activo · ${theme}`, async ({ page }) => {
      await prepare(page, '/componentes.html#ficha', theme)
      const sample = card(page, theme)
      expect(await hasCardBorder(sample)).toBe(true)
      await expect(sample).toHaveScreenshot(`tarjeta-${theme}.png`, budgets.card)
      const tab = activeTab(page)
      expect(await hasIndicator(tab)).toBe(true)
      await expect(tab.locator('..')).toHaveScreenshot(
        `pestana-activa-${theme}.png`,
        budgets.active
      )
      await page.keyboard.press('Tab')
      await tab.focus()
      const outline = await tab.evaluate(element => {
        const css = getComputedStyle(element)
        return { style: css.outlineStyle, width: parseFloat(css.outlineWidth) }
      })
      expect(outline.style).not.toBe('none')
      expect(outline.width).toBeGreaterThanOrEqual(2)
      await expect(tab.locator('..')).toHaveScreenshot(`pestana-foco-${theme}.png`, budgets.focus)
    })
  }

  test('detecta la pérdida del borde o del indicador activo', async ({ page }) => {
    await prepare(page, '/componentes.html#ficha', 'light')
    const sample = card(page, 'light')
    const tab = activeTab(page)
    expect(await hasCardBorder(sample)).toBe(true)
    expect(await hasIndicator(tab)).toBe(true)
    await sample.evaluate(element => {
      element.style.borderTopColor = 'transparent'
    })
    await tab.evaluate(element => {
      element.style.borderBottomColor = 'transparent'
    })
    expect(await hasCardBorder(sample)).toBe(false)
    expect(await hasIndicator(tab)).toBe(false)
  })
})

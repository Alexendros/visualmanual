// Tests de accesibilidad enterprise — jerarquía de encabezados, orden de foco y lentes de daltonismo.
// Complementan scripts/browser/a11y.mjs (axe-core WCAG 2.2 AA).
import { expect, test } from '@playwright/test'
import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { serve } from '../serve.mjs'
import { stageSite } from './browser-utils.mjs'

const PAGES = ['/', '/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']
const LENSES = ['protanopia', 'deuteranopia', 'tritanopia', 'grayscale', 'forced', 'text', 'motion']
const FOCUSABLE_SELECTORS = [
  '[role="tab"]',
  '.ds-pagination a',
  '.ds-breadcrumbs a',
  '.ds-details summary',
  '.ds-button',
  '.ds-input',
  '.ds-select'
]
const MIN_FOCUS_RING_PX = 2
const MAX_TAB_STEPS = 15

test.describe('Accesibilidad enterprise', () => {
  let directory
  let fixture
  let site
  let browser
  let context
  let page

  test.beforeAll(async () => {
    directory = await mkdtempDisposable(join(tmpdir(), 'visualmanual-a11y-ent-'))
    fixture = directory.path
    await stageSite(fixture)
    site = await serve(fixture)
    browser = await chromium.launch()
    context = await browser.newContext({ reducedMotion: 'reduce' })
    page = await context.newPage()
  })

  test.afterAll(async () => {
    await context.close()
    await browser.close()
    await site.close()
    await directory.dispose?.()
  })

  test('jerarquía de encabezados: un solo h1 y saltos de nivel válidos', async () => {
    for (const path of PAGES) {
      await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
      await page.goto(site.url + path)
      await page.evaluate(() => document.fonts.ready)

      const levels = await page.evaluate(() =>
        [...document.querySelectorAll('h1, h2, h3, h4')].map(heading =>
          parseInt(heading.tagName.slice(1), 10)
        )
      )

      expect(levels.filter(level => level === 1).length).toBe(1, `Un solo h1 en ${path}`)
      let previous = 0
      for (const level of levels) {
        expect(level).toBeLessThanOrEqual(
          previous + 1,
          `Salto de nivel de encabezado inválido en ${path}`
        )
        previous = level
      }
    }
  })

  test('orden de foco: el enlace de salto es primero y no se enfocan elementos ocultos', async () => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)

    const focusSequence = []
    for (let step = 0; step < MAX_TAB_STEPS; step++) {
      await page.keyboard.press('Tab')
      const active = await page.evaluate(() => {
        const element = document.activeElement
        if (!element) return null
        return {
          tag: element.tagName,
          text: (element.textContent || '').trim(),
          className: typeof element.className === 'string' ? element.className : ''
        }
      })
      if (!active) break
      focusSequence.push(active)
    }

    expect(focusSequence[0]?.text).toContain('Saltar al contenido')
    expect(focusSequence.some(item => item.className.includes('ds-sr-only'))).toBe(false)
  })

  test('lentes de daltonismo: aplican y se revierten', async () => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)

    const lensSelect = page.locator('#lente')
    const html = page.locator('html')

    await expect(html).not.toHaveAttribute('data-lens')
    for (const lens of LENSES) {
      await lensSelect.selectOption(lens)
      await expect(html).toHaveAttribute('data-lens', lens)
    }
    await lensSelect.selectOption('normal')
    await expect(html).not.toHaveAttribute('data-lens')
  })

  test('foco visible: anillo de 2px en controles interactivos', async () => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(site.url + '/componentes.html')
    await page.evaluate(() => document.fonts.ready)

    for (const selector of FOCUSABLE_SELECTORS) {
      const target = page.locator(selector).first()
      if ((await target.count()) === 0) continue
      await target.focus()
      const style = await target.evaluate(element => {
        const computed = getComputedStyle(element)
        return {
          focusVisible: element.matches(':focus-visible'),
          outlineStyle: computed.outlineStyle,
          outlineWidth: parseFloat(computed.outlineWidth)
        }
      })
      if (!style.focusVisible) continue
      expect(style.outlineStyle).toBe('solid')
      expect(style.outlineWidth).toBeGreaterThanOrEqual(MIN_FOCUS_RING_PX)
    }
  })
})

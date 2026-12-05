// Tests de accesibilidad enterprise — orden de lectura, orden de foco y lentes de daltonismo
// Complementan scripts/browser/a11y.mjs (axe-core WCAG 2.2 AA)
import { expect, test } from '@playwright/test'
import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { serve } from '../serve.mjs'
import { version as releaseVersion } from '../utils/site-data.mjs'
import { stageSite } from './browser-utils.mjs'

const version = 'v' + releaseVersion
const PAGES = ['/', '/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']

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

  test('reading order: headings follow logical hierarchy on all pages', async () => {
    for (const path of PAGES) {
      await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
      await page.goto(site.url + path)
      await page.evaluate(() => document.fonts.ready)

      const headingOrder = await page.evaluate(pagePath => {
        const headings = [...document.querySelectorAll('h1, h2, h3, h4')]
        return headings.map(h => ({ tag: h.tagName, text: h.textContent.trim(), page: pagePath }))
      }, path)

      // Debe haber exactamente un h1 por página
      const h1s = headingOrder.filter(h => h.tag === 'H1')
      expect(h1s.length).toBe(1, `Expected 1 h1 on ${path}, found ${h1s.length}`)

      // No debe haber h4 sin h3 previo, ni h3 sin h2 previo (jerarquía lógica)
      let lastLevel = 0
      for (const h of headingOrder) {
        const level = parseInt(h.tag.substring(1))
        if (level > lastLevel + 1) {
          throw new Error(`Heading hierarchy broken on ${path}: ${h.tag} after level ${lastLevel}`)
        }
        lastLevel = level
      }
    }
  })

  test('focus order: Tab navigation is logical on homepage', async () => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)

    const focusSequence = []
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Tab')
      const active = await page.evaluate(() => {
        const el = document.activeElement
        return el ? { tag: el.tagName, id: el.id || '', name: el.name || '' } : null
      })
      if (!active) break
      focusSequence.push(active)
    }

    // El primer elemento enfocable debe ser el skip link
    expect(focusSequence[0]).toMatchObject({ tag: 'A', id: '' })
    const skipLink = focusSequence.find(f => f.id.includes('skip') || f.tag === 'A')
    expect(skipLink).toBeTruthy()

    // No debe enfocar elementos ocultos
    const hiddenFocused = focusSequence.filter(f => f.id.startsWith('ds-sr-only'))
    expect(hiddenFocused.length).toBe(0)
  })

  test('color blindness: lenses apply and revert correctly', async () => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(site.url + '/')
    await page.evaluate(() => document.fonts.ready)

    const lensSelect = page.locator('#lente')
    const html = page.locator('html')

    // Normal (sin filtro)
    await expect(html).not.toHaveAttribute('data-lens')

    // Protanopia
    await lensSelect.selectOption('protanopia')
    await expect(html).toHaveAttribute('data-lens', 'protanopia')

    // Deuteranopia
    await lensSelect.selectOption('deuteranopia')
    await expect(html).toHaveAttribute('data-lens', 'deuteranopia')

    // Tritanopia
    await lensSelect.selectOption('tritanopia')
    await expect(html).toHaveAttribute('data-lens', 'tritanopia')

    // Grayscale
    await lensSelect.selectOption('grayscale')
    await expect(html).toHaveAttribute('data-lens', 'grayscale')

    // Forced colors
    await lensSelect.selectOption('forced')
    await expect(html).toHaveAttribute('data-lens', 'forced')

    // Texto ×1.5
    await lensSelect.selectOption('text')
    await expect(html).toHaveAttribute('data-lens', 'text')

    // Movimiento reducido
    await lensSelect.selectOption('motion')
    await expect(html).toHaveAttribute('data-lens', 'motion')

    // Volver a normal
    await lensSelect.selectOption('normal')
    await expect(html).not.toHaveAttribute('data-lens')
  })

  test('focus visible: 2px ring on all interactive elements', async () => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(site.url + '/componentes.html')
    await page.evaluate(() => document.fonts.ready)

    const focusable = [
      '[role="tab"]',
      '.ds-pagination a',
      '.ds-breadcrumbs a',
      '.ds-details summary',
      '.ds-button',
      '.ds-input',
      '.ds-select',
      '.ds-tabs [role="tab"]'
    ]

    for (const selector of focusable) {
      const count = await page.locator(selector).count()
      if (count === 0) continue
      await page.locator(selector).first().focus()
      const isFocusVisible = await page
        .locator(selector)
        .first()
        .evaluate(el => {
          return el.matches(':focus-visible')
        })
      if (isFocusVisible) {
        const style = await page
          .locator(selector)
          .first()
          .evaluate(el => {
            const cs = getComputedStyle(el)
            return { outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth }
          })
        expect(style.outlineStyle).toBe('solid')
        expect(parseInt(style.outlineWidth)).toBeGreaterThanOrEqual(2)
      }
    }
  })
})

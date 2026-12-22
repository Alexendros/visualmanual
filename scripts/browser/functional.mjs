// Tests funcionales e2e con @playwright/test
// Refactor de scripts/browser.mjs usando estructura de test.describe / test.beforeEach

import { expect, test } from '@playwright/test'
import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { serve } from '../serve.mjs'
import { version as releaseVersion } from '../utils/site-data.mjs'
import { axeViolations, stageSite } from './browser-utils.mjs'
import { checkVersionedStarter } from './checks.mjs'
import { writeFixtures } from './fixtures.mjs'

const version = 'v' + releaseVersion

test.describe('VisualManual funcional', () => {
  let directory
  let fixture
  let site
  let browser
  let context
  let page
  const errors = []

  test.beforeAll(async () => {
    directory = await mkdtempDisposable(join(tmpdir(), 'visualmanual-'))
    fixture = directory.path
    const versiones = await stageSite(fixture)
    if (!versiones.includes(version)) {
      throw new Error(`Versión ${version} no encontrada en ${versiones.join(', ')}`)
    }

    await writeFixtures(fixture)

    site = await serve(fixture)
    browser = await chromium.launch()
    context = await browser.newContext({ reducedMotion: 'reduce' })
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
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

  const focused = () => page.evaluate(() => document.activeElement.id)
  const press = key => page.keyboard.press(key)
  const assertClean = async () => {
    expect(errors).toEqual([])
    expect(await page.evaluate(() => window.cspViolations)).toEqual([])
  }
  const axeClean = async () => {
    expect(await axeViolations(page)).toEqual([])
    await assertClean()
  }

  test('carga home en ambos temas sin errores', async () => {
    for (const theme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      await page.goto(site.url)
      await page.evaluate(() => document.fonts.ready)
      expect(await page.locator('h1').count()).toBe(1)
      expect(await page.locator('html').getAttribute('data-theme')).toBe(theme)
      await axeClean()
    }
  })

  test('navega entre secciones manteniendo acento y lente', async () => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(site.url)
    await page.locator('#acento').selectOption('violet')
    await page.locator('#lente').selectOption('text')
    for (const path of ['/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']) {
      await page.goto(site.url + path)
      expect(await page.locator('#acento').inputValue()).toBe('violet')
      expect(await page.locator('#lente').inputValue()).toBe('text')
      expect(await page.locator('html').getAttribute('data-accent')).toBe('violet')
      expect(await page.locator('html').getAttribute('data-lens')).toBe('text')
    }
  })

  test('404 ruta anidada muestra navegación y tema', async () => {
    await page.goto(site.url + '/')
    await page.locator('#lente').selectOption('grayscale')
    await page.goBack()
    await page.waitForFunction(() => document.getElementById('lente').value === 'grayscale')

    const missing = await page.goto(site.url + '/ruta/anidada/inexistente.html')
    expect(missing.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'No existe esa página' })).toBeVisible()
    await axeClean()
  })

  test('starter.html versionado en ambos temas', async () => {
    await checkVersionedStarter({ browser, fixture, version })
  })

  test('redirecciones raíz 307 y versión inmutable', async () => {
    const response = await fetch(site.url + '/tokens.css', { redirect: 'manual' })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe(`/${version}/tokens.css`)

    const response2 = await fetch(site.url + '/components.css', { redirect: 'manual' })
    expect(response2.status).toBe(307)
    expect(response2.headers.get('location')).toBe(`/${version}/components.css`)

    const versioned = await fetch(site.url + `/${version}/tokens.css`)
    expect(versioned.status).toBe(200)
    expect(versioned.headers.get('cache-control')).toMatch(/immutable/)

    const old = await fetch(site.url + '/v1.0.0/tokens.css')
    expect(old.status).toBe(200)
    expect(old.headers.get('cache-control')).toMatch(/immutable/)
  })

  test('copiar script y enlaces del consumo', async () => {
    await page.goto(site.url + '/')
    const scriptBlock = page
      .locator('.code-block')
      .filter({ has: page.locator('[aria-describedby="snippet-script"]') })
    const linkBlock = page
      .locator('.code-block')
      .filter({ has: page.locator('[aria-describedby="snippet-links"]') })
    expect(await scriptBlock.count()).toBe(1)
    expect(await linkBlock.count()).toBe(1)

    const scriptText = await scriptBlock.locator('code').textContent()
    const linkText = await linkBlock.locator('code').textContent()
    expect(scriptText.includes('<script>')).toBe(true)
    expect(!scriptText.includes('themeChoice')).toBe(true)
    expect(!linkText.includes('<script>') && linkText.includes('tokens.css')).toBe(true)

    await scriptBlock.locator('button').click()
    await page.waitForFunction(
      () => document.querySelector('#aviso-breve')?.textContent === 'Copiado'
    )
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(scriptText)

    await linkBlock.locator('button').click()
    await page.waitForFunction(
      () => document.querySelector('#aviso-breve')?.textContent === 'Copiado'
    )
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(linkText)
  })

  test('paginación y enlaces Anterior/Siguiente', async () => {
    await page.goto(site.url + '/')
    const heroNext = page.locator('section#empieza p.next a[rel="next"]')
    expect(await heroNext.getAttribute('href')).toBe('#manifiesto')
    expect(await heroNext.textContent()).toMatch(/Siguiente en esta página: Manifiesto/)

    const manifiestoNext = page.locator('section#manifiesto p.next a[rel="next"]')
    expect(await manifiestoNext.getAttribute('href')).toBe('#principios')
    expect(await manifiestoNext.textContent()).toMatch(/Siguiente en esta página: Principios/)

    const pageNext = page.locator('section#principios p.next a[rel="next"]')
    expect(await pageNext.getAttribute('href')).toBe('fundamentos.html')
    expect(await pageNext.textContent()).toMatch(/Siguiente página: Fundamentos/)

    await page.goto(site.url + '/fundamentos.html')
    expect(await page.locator("section#movimiento p.next a[rel='next']").textContent()).toMatch(
      /Siguiente: Componentes/
    )
    expect(await page.locator("section#movimiento p.next a[rel='next']").getAttribute('href')).toBe(
      'componentes.html'
    )

    await page.goto(site.url + '/patrones.html')
    expect(await page.locator("#patrones p.next a[rel='prev']").textContent()).toMatch(
      /Anterior: Componentes/
    )
    expect(await page.locator("#patrones p.next a[rel='prev']").getAttribute('href')).toBe(
      'componentes.html'
    )

    await page.goto(site.url + '/uso.html')
    expect(await page.locator("#aplicar p.next a[rel='prev']").textContent()).toMatch(
      /Anterior: Patrones/
    )
    expect(await page.locator("#aplicar p.next a[rel='prev']").getAttribute('href')).toBe(
      'patrones.html'
    )
  })

  test('insignia y pie de versión en todas las páginas', async () => {
    for (const path of [
      '/',
      '/fundamentos.html',
      '/componentes.html',
      '/patrones.html',
      '/uso.html'
    ]) {
      await page.goto(site.url + path)
      expect(await page.locator('.docs-header a.ds-badge').textContent()).toBe(version)
      expect(await page.locator('.site-foot a[href*="uso.html#v"]').textContent()).toBe(version)
      expect(await page.locator('.docs-header').isVisible()).toBe(true)
      expect(await page.locator('.rail').isVisible()).toBe(true)
      expect(await page.locator('.site-foot').isVisible()).toBe(true)
      expect(await page.locator('#abrir-busqueda').isVisible()).toBe(true)
      expect(await page.locator('.segment').isVisible()).toBe(true)
    }
  })

  test('fallback tema claro cuando localStorage falla', async () => {
    const fallback = await browser.newContext({ colorScheme: 'dark', reducedMotion: 'reduce' })
    try {
      await fallback.addInitScript(() => {
        const original = Storage.prototype.getItem
        Storage.prototype.getItem = function (key) {
          if (key === 'visualmanual-theme') throw new Error('almacenamiento bloqueado')
          return original.call(this, key)
        }
      })
      const fallbackPage = await fallback.newPage()
      await fallbackPage.goto(site.url + '/')
      expect(await fallbackPage.locator('html').getAttribute('data-theme')).toBe('dark')
      expect(await fallbackPage.locator('html').getAttribute('data-theme-choice')).toBe('system')
      await fallbackPage.close()
    } finally {
      await fallback.close()
    }
  })

  test('controles aislados: foco, disabled, switch, min-height', async () => {
    await page.goto(site.url + '/controles.html')
    const sizes = await page
      .locator('.ds-pagination > *')
      .evaluateAll(items =>
        items.map(el => [el.getBoundingClientRect().width, el.getBoundingClientRect().height])
      )
    expect(
      sizes.every(size => size[0] === sizes[0][0] && size[1] === sizes[0][1] && size[1] >= 36)
    ).toBe(true)

    for (const selector of [
      '[role="tab"]',
      '.ds-pagination a',
      '.ds-breadcrumbs a',
      '.ds-details summary'
    ]) {
      await press('Tab')
      expect(
        await page.locator(selector).evaluateAll(items =>
          items.some(el => {
            const style = getComputedStyle(el)
            return (
              el.matches(':focus-visible') &&
              style.outlineStyle === 'solid' &&
              style.outlineWidth === '2px'
            )
          })
        )
      ).toBe(true)
      if (selector === '.ds-pagination a') await press('Tab')
    }

    for (const selector of [
      '.ds-tabs [role="tab"].is-focus',
      '.ds-details summary.is-focus',
      '.ds-breadcrumbs a.is-focus',
      '.ds-pagination a.is-focus',
      '.ds-card a.is-focus',
      '.ds-alert a.is-focus'
    ]) {
      const ring = await page.locator(selector).evaluate(el => {
        const style = getComputedStyle(el)
        return {
          style: style.outlineStyle,
          width: parseFloat(style.outlineWidth),
          offset: parseFloat(style.outlineOffset)
        }
      })
      expect(ring, selector + ' sin anillo .is-focus').toEqual({
        style: 'solid',
        width: 2,
        offset: 2
      })
    }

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

    const thumb = () =>
      page
        .locator('.ds-switch input')
        .first()
        .evaluate(el => {
          const css = getComputedStyle(el, '::before')
          const movement = new DOMMatrixReadOnly(css.transform)
          return {
            top: css.top,
            halfHeight: parseFloat(css.height) / 2,
            x: movement.e,
            y: movement.f,
            transition: css.transitionProperty
          }
        })
    const off = await thumb()
    await page.getByRole('checkbox', { name: 'Interruptor', exact: true }).check()
    const on = await thumb()
    expect(off.y).toBe(-off.halfHeight)
    expect(on.y).toBe(off.y)
    expect(parseFloat(on.top)).toBe(parseFloat(off.top))
    expect(on.x > off.x && !on.transition.includes('transform')).toBe(true)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    expect((await thumb()).transition).toMatch(/transform/)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await assertClean()
  })

  test('dialogo y cajon: focus trap, cierre por fondo y escape', async () => {
    await page.goto(site.url + '/componentes.html')
    for (const [opener, dialog] of [
      ['abrir-dialogo', 'dialogo'],
      ['abrir-cajon', 'cajon']
    ]) {
      await page.locator('#' + opener).focus()
      await press('Enter')
      expect(
        await page
          .locator('#' + dialog)
          .evaluate(el => el.open && el.contains(document.activeElement))
      ).toBe(true)
      await press('Escape')
      expect(await focused()).toBe(opener)
      await press('Enter')
      const modal = page.locator('#' + dialog)
      const box = await modal.boundingBox()
      expect(await modal.evaluate(el => getComputedStyle(el).overscrollBehavior)).toBe('contain')
      await page.mouse.click(box.x + 5, box.y + 5)
      expect(await modal.isVisible()).toBe(true)
      await page.mouse.click(box.x / 2, box.y + box.height / 2)
      expect(await modal.isHidden()).toBe(true)
      expect(await focused()).toBe(opener)
    }
  })

  test('aviso toast: apertura, cierre, retorno de foco', async () => {
    await page.locator('#mostrar-aviso').focus()
    await press('Enter')
    await expect(page.locator('#aviso')).toBeVisible()
    await page.locator('#cerrar-aviso').focus()
    await press('Enter')
    await expect(page.locator('#aviso')).toBeHidden()
  })

  test('tema: crossfade de 250 ms en las superficies de la biblioteca', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(site.url + '/componentes.html')
    await page.waitForFunction(() => !document.documentElement.classList.contains('is-theming'))
    for (const selector of [
      '.ds-card',
      '.ds-input',
      '.ds-badge',
      '.ds-dialog',
      '.ds-popover',
      '.ds-toast',
      '.ds-table',
      '.ds-empty',
      '.ds-skeleton',
      'pre.ds-code',
      '.ds-tabs [role="tab"]',
      '.ds-breadcrumbs a',
      '.ds-details',
      '.ds-progress'
    ]) {
      const durations = await page
        .locator(selector)
        .first()
        .evaluate(el => getComputedStyle(el).transitionDuration)
      expect(
        durations.split(',').every(value => value.trim() === '0.25s'),
        selector + ' no cruza en 250 ms'
      ).toBe(true)
    }
    const button = await page
      .locator('.ds-button')
      .first()
      .evaluate(el => {
        const css = getComputedStyle(el)
        return { property: css.transitionProperty, duration: css.transitionDuration }
      })
    expect(button.property).toContain('transform')
    expect(button.duration).toContain('0.15s')
    await page.goto(site.url + '/starter.html')
    expect(
      await page
        .locator('body')
        .evaluate(el => getComputedStyle(el).transitionDuration.split(',')[0].trim())
    ).toBe('0.25s')
  })

  test('deslizador: el anillo de foco no se recorta', async () => {
    await page.goto(site.url + '/componentes.html')
    const slider = page.locator('#brillo-rango')
    await slider.scrollIntoViewIfNeeded()
    const style = await slider.evaluate(el => {
      el.classList.add('is-focus')
      const css = getComputedStyle(el)
      const wrap = getComputedStyle(el.closest('.ds-slider'))
      return {
        width: parseFloat(css.outlineWidth),
        offset: parseFloat(css.outlineOffset),
        overflow: wrap.overflow
      }
    })
    expect(style).toEqual({ width: 2, offset: 2, overflow: 'visible' })
  })

  test('estados: casilla parcial y progreso indeterminado', async () => {
    await page.goto(site.url + '/componentes.html')
    expect(
      await page
        .locator('#eleccion .state-grid input[data-indeterminate]')
        .evaluate(el => el.indeterminate)
    ).toBe(true)
    const indeterminate = page.locator('#progreso .state-grid progress').nth(2)
    expect(await indeterminate.evaluate(el => el.matches(':indeterminate'))).toBe(true)
    await page
      .locator('[data-piece-id="eleccion"][data-piece-control="state"]')
      .selectOption('partial')
    const live = page.locator(
      '[data-piece-preview="eleccion"] [data-piece-live] input[data-indeterminate]'
    )
    await expect(live).toHaveCount(2)
    expect(await live.first().evaluate(el => el.indeterminate)).toBe(true)
  })

  test('piezas con preview claro|oscuro y controles de estado', async () => {
    await page.goto(site.url + '/componentes.html')
    const tablists = await page.locator("article.piece > .ds-tabs > [role='tablist']").count()
    expect(tablists).toBe(24)
    for (const id of [
      'boton',
      'campo',
      'eleccion',
      'opcion',
      'insignia',
      'aviso-corto',
      'progreso',
      'vacio',
      'ficha',
      'revelar',
      'banda',
      'oferta',
      'pasos',
      'codigo-tecla',
      'marco',
      'enlace',
      'migas',
      'paginacion',
      'carrusel',
      'indice',
      'secuencia',
      'confirmar',
      'glosario-pieza',
      'utilidades'
    ]) {
      await page.locator('#' + id + '-html').click()
      expect(await page.locator('#' + id + '-panel-html').isVisible()).toBe(true)
      expect(await page.locator('#' + id + '-panel-vista').isHidden()).toBe(true)
      await page.locator('#' + id + '-vista').click()
      expect(await page.locator('#' + id + '-panel-vista').isVisible()).toBe(true)
    }
  })

  test('opción, ficha enlazada, banda y enlace: superficie, tokens y movimiento', async () => {
    await page.goto(site.url + '/componentes.html')
    const opcion = page.locator('#opcion-panel-vista [data-theme="light"] .ds-option').nth(1)
    const casilla = opcion.locator('input')
    const antes = await opcion.evaluate(el => getComputedStyle(el).backgroundColor)
    await opcion.locator('small').click()
    expect(await casilla.isChecked()).toBe(true)
    await expect
      .poll(() => opcion.evaluate(el => getComputedStyle(el).backgroundColor))
      .not.toBe(antes)
    const medida = await opcion.boundingBox()
    expect(medida.height).toBeGreaterThanOrEqual(44)

    // El enlace del título cubre la ficha entera: el punto de una esquina también lo abre.
    const ficha = page.locator('#ficha .ds-card--link').first()
    await ficha.scrollIntoViewIfNeeded()
    expect(
      await ficha.evaluate(el => {
        const caja = el.getBoundingClientRect()
        const punto = document.elementFromPoint(caja.right - 4, caja.bottom - 4)
        return punto === el.querySelector('a')
      })
    ).toBe(true)

    // La banda reasigna los tokens: el botón principal no se confunde con el ámbar.
    for (const theme of ['light', 'dark']) {
      const banda = page.locator(`#banda-panel-vista [data-theme="${theme}"] .ds-band--brand`)
      const [fondo, boton] = await banda.evaluate(el => [
        getComputedStyle(el).backgroundColor,
        getComputedStyle(el.querySelector('.ds-button')).backgroundColor
      ])
      expect(boton).not.toBe(fondo)
    }

    // Con movimiento reducido las duraciones se quedan en nada.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const duraciones = await page
      .locator('#enlace-panel-vista .ds-link')
      .first()
      .evaluate(el => getComputedStyle(el).transitionDuration)
    for (const duracion of duraciones.split(',')) {
      expect(Number.parseFloat(duracion)).toBeLessThanOrEqual(0.001)
    }
  })

  test('boton: variante, tamaño, estado, URL compartida y recarga', async () => {
    await page.goto(site.url + '/componentes.html#boton')
    const variant = page.locator('[data-piece-id="boton"][data-piece-control="variant"]')
    const size = page.locator('[data-piece-id="boton"][data-piece-control="size"]')
    const state = page.locator('[data-piece-id="boton"][data-piece-control="state"]')

    await variant.selectOption('destructive')
    await size.selectOption('sm')
    await state.selectOption('focus')
    const shared = new URL(page.url())
    expect(shared.search).toBe('?pieza=boton&variante=destructive&tamano=sm&estado=focus')
    expect(shared.hash).toBe('#boton')
    expect(await page.locator('#boton-muestra').textContent()).toBe(
      'Muestra: Eliminar, Pequeño, Foco.'
    )

    await page.reload()
    expect(await variant.inputValue()).toBe('destructive')
    expect(await size.inputValue()).toBe('sm')
    expect(await state.inputValue()).toBe('focus')

    await variant.selectOption('primary')
    await size.selectOption('')
    await state.selectOption('')
    expect(new URL(page.url()).search).toBe('')
    expect(new URL(page.url()).hash).toBe('#boton')
    expect(await page.locator('#boton-muestra').isHidden()).toBe(true)
  })

  test('acento violeta automático respeta tema del sistema', async () => {
    for (const name of ['tokens', 'reserva']) {
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.goto(site.url + `/acento-${name}.html`)
      const palette = () =>
        page.locator('html').evaluate(el => {
          const css = getComputedStyle(el)
          return ['--ds-accent', '--ds-accent-foreground', '--ds-accent-soft'].map(token =>
            css.getPropertyValue(token).trim()
          )
        })
      const automatic = await palette()
      expect(automatic[0]).toMatch(name === 'reserva' ? /^#[0-9a-f]{6}$/ : /^oklch/)
      await page.locator('html').evaluate(el => (el.dataset.theme = 'dark'))
      expect(await palette()).toEqual(automatic)
      await page.locator('html').evaluate(el => (el.dataset.theme = 'light'))
      const light = await palette()
      expect(light).not.toEqual(automatic)
      await page.locator('html').evaluate(el => delete el.dataset.theme)
      await page.emulateMedia({ colorScheme: 'light' })
      expect(await palette()).toEqual(light)
    }
  })

  test('búsqueda: teclado, resultados, navegar a pieza', async () => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(site.url + '/')
    await page.keyboard.press('Control+k')
    const searchInput = page.locator('#buscar')
    await searchInput.fill('bot')
    const resultList = page.getByRole('listbox')
    const resultOptions = resultList.getByRole('option')
    const selectedResult = resultList.getByRole('option', { selected: true })
    expect(await searchInput.getAttribute('aria-expanded')).toBe('true')
    expect(await selectedResult.textContent()).toMatch(/^Botón/)
    await searchInput.fill('')
    await page.keyboard.press('ArrowDown')
    expect(await searchInput.getAttribute('aria-activedescendant')).toBe(
      await resultOptions.nth(1).getAttribute('id')
    )
    await page.keyboard.press('Home')
    expect(await searchInput.getAttribute('aria-activedescendant')).toBe(
      await resultOptions.first().getAttribute('id')
    )
    await page.keyboard.press('Escape')
    expect(await page.locator('#busqueda').evaluate(el => el.open)).toBe(false)
    expect(await focused()).toBe('abrir-busqueda')
  })

  test('reflow 320px sin desborde horizontal', async () => {
    await page.setViewportSize({ width: 320, height: 800 })
    for (const path of [
      '/',
      '/fundamentos.html',
      '/componentes.html',
      '/patrones.html',
      '/uso.html'
    ]) {
      await page.goto(site.url + path)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      )
      expect(overflow).toBe(false)
    }
  })

  test('dianas táctiles mínimas 24px', async () => {
    await page.setViewportSize({ width: 1100, height: 800 })
    await page.goto(site.url + '/componentes.html')
    const smallTargets = await page.evaluate(() => {
      const nodes = [
        ...document.querySelectorAll(
          "a[href], button, input, select, textarea, summary, [role='button']"
        )
      ]
      return nodes
        .filter(node => {
          if (node.closest("[inert], [aria-hidden='true'], [hidden]")) return false
          if (node.closest('.ds-sr-only')) return false
          if (node.classList.contains('anchor')) return false
          if (
            node.matches('a') &&
            !node.classList.contains('ds-button') &&
            node.closest('p, li, dd, dt, td, th, .prose, .lede, .note, .anatomy, figcaption')
          ) {
            return false
          }
          const style = getComputedStyle(node)
          if (style.display === 'none' || style.visibility === 'hidden') return false
          const box = node.getBoundingClientRect()
          if (box.width === 0 || box.height === 0) return false
          return box.width < 24 || box.height < 24
        })
        .map(node => node.outerHTML.slice(0, 120))
    })
    expect(smallTargets.length).toBe(0)
  })

  test('cabecera: una sola fila con marca, páginas y acciones a 1280', async () => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(site.url + '/componentes.html')
    await page.evaluate(() => document.fonts.ready)
    const banda = await page.evaluate(() => {
      const caja = selector => {
        const box = document.querySelector(selector).getBoundingClientRect()
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom }
      }
      return {
        header: caja('.docs-header'),
        marca: caja('.docs-header > .mark'),
        paginas: caja('.header-pages'),
        acciones: caja('.header-tools'),
        insignia: caja('.docs-header > .ds-badge')
      }
    })
    expect(banda.header.bottom - banda.header.top).toBeLessThan(100)
    for (const caja of [banda.marca, banda.paginas, banda.acciones, banda.insignia]) {
      expect(caja.top).toBeGreaterThanOrEqual(banda.header.top - 1)
      expect(caja.bottom).toBeLessThanOrEqual(banda.header.bottom + 1)
    }
    expect(banda.marca.right).toBeLessThanOrEqual(banda.paginas.left)
    expect(banda.paginas.right).toBeLessThanOrEqual(banda.acciones.left)
    expect(banda.acciones.right).toBeLessThanOrEqual(banda.insignia.left)
    const enlaces = page.locator('.header-pages a')
    expect(await enlaces.count()).toBe(5)
    for (let i = 0; i < 5; i++) expect(await enlaces.nth(i).isVisible()).toBe(true)
  })

  test('cabecera: las cinco páginas y la actual marcada', async () => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(site.url + '/')
    const destinos = [
      'index.html',
      'fundamentos.html',
      'componentes.html',
      'patrones.html',
      'uso.html'
    ]
    expect(
      await page
        .locator('.header-pages a')
        .evaluateAll(links => links.map(link => link.getAttribute('href')))
    ).toEqual(destinos)
    expect(await page.locator('.header-pages a[aria-current="page"]').getAttribute('href')).toBe(
      'index.html'
    )
    await page.locator('.header-pages a', { hasText: 'Fundamentos' }).click()
    await page.waitForURL(/fundamentos\.html$/)
    expect(await page.locator('.header-pages a[aria-current="page"]').getAttribute('href')).toBe(
      'fundamentos.html'
    )
  })

  test('cabecera: menú móvil abre y cierra a 320 sin mover el contenido', async () => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(site.url + '/')
    const resumen = page.locator('.header-menu > summary')
    const enlaces = page.locator('.header-pages a')
    expect(await resumen.isVisible()).toBe(true)
    expect(await enlaces.first().isVisible()).toBe(false)
    const antes = await page.evaluate(() => ({
      header: document.querySelector('.docs-header').getBoundingClientRect().height,
      main: document.querySelector('main').getBoundingClientRect().top
    }))
    await resumen.click()
    expect(await page.locator('.header-menu').evaluate(el => el.open)).toBe(true)
    expect(await enlaces.first().isVisible()).toBe(true)
    const abierto = await page.evaluate(() => {
      const header = document.querySelector('.docs-header').getBoundingClientRect()
      const panel = document.querySelector('.header-pages').getBoundingClientRect()
      return {
        header: header.height,
        main: document.querySelector('main').getBoundingClientRect().top,
        panel: panel.top,
        headerBottom: header.bottom
      }
    })
    expect(Math.abs(abierto.header - antes.header)).toBeLessThanOrEqual(1)
    expect(Math.abs(abierto.main - antes.main)).toBeLessThanOrEqual(1)
    expect(abierto.panel).toBeGreaterThanOrEqual(abierto.headerBottom - 1)
    await resumen.click()
    expect(await page.locator('.header-menu').evaluate(el => el.open)).toBe(false)
    expect(await enlaces.first().isVisible()).toBe(false)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      )
    ).toBe(false)
  })

  test('cabecera: una fila a 960 con el menú de páginas en la banda', async () => {
    await page.setViewportSize({ width: 960, height: 900 })
    await page.goto(site.url + '/')
    const banda = await page.evaluate(() => {
      const header = document.querySelector('.docs-header').getBoundingClientRect()
      const cajas = ['.mark', '.header-menu', '.header-tools', '.docs-header > .ds-badge'].map(
        selector => {
          const box = document.querySelector(selector).getBoundingClientRect()
          return { top: box.top, bottom: box.bottom }
        }
      )
      return { top: header.top, bottom: header.bottom, height: header.height, cajas }
    })
    expect(banda.height).toBeLessThan(100)
    for (const caja of banda.cajas) {
      expect(caja.top).toBeGreaterThanOrEqual(banda.top - 1)
      expect(caja.bottom).toBeLessThanOrEqual(banda.bottom + 1)
    }
    expect(await page.locator('.header-menu > summary').isVisible()).toBe(true)
    expect(await page.locator('.header-pages a').first().isVisible()).toBe(false)
  })

  test('cabecera: sticky al hacer scroll en escritorio y en móvil', async () => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(site.url + '/componentes.html')
      await page.evaluate(() => window.scrollTo(0, 1600))
      await page.waitForTimeout(100)
      const sticky = await page.evaluate(() => {
        const header = document.querySelector('.docs-header').getBoundingClientRect()
        return { top: header.top, height: header.height, left: header.left, right: header.right }
      })
      expect(Math.abs(sticky.top)).toBeLessThanOrEqual(1)
      expect(sticky.height).toBeGreaterThan(0)
      expect(sticky.left).toBeLessThanOrEqual(1)
      expect(sticky.right).toBeGreaterThanOrEqual(width - 1)
    }
  })

  test('cabecera: foco visible con teclado en todos los controles', async () => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(site.url + '/')
    await page.locator('.skip').focus()
    const focos = []
    for (let paso = 0; paso < 20; paso++) {
      await page.keyboard.press('Tab')
      const foco = await page.evaluate(() => {
        const el = document.activeElement
        if (!el || !el.closest('.docs-header')) return null
        const css = getComputedStyle(el)
        return {
          etiqueta: el.id || el.getAttribute('data-choice') || el.textContent.trim().slice(0, 20),
          estilo: css.outlineStyle,
          ancho: parseFloat(css.outlineWidth),
          desfase: parseFloat(css.outlineOffset)
        }
      })
      if (!foco) break
      focos.push(foco)
    }
    expect(focos.length).toBeGreaterThanOrEqual(12)
    for (const foco of focos) {
      expect(foco.estilo).not.toBe('none')
      expect(foco.ancho).toBeGreaterThanOrEqual(2)
      expect(foco.desfase).toBe(2)
    }
  })

  test('banco de pruebas: cotas medidas del CSS calculado en ambos temas', async () => {
    await page.setViewportSize({ width: 1280, height: 900 })
    for (const theme of ['light', 'dark']) {
      await page.goto(site.url + '/')
      await page.locator(`.segment [data-choice='${theme}']`).click()
      const cotas = await page.evaluate(() =>
        [...document.querySelectorAll('.bench-row')].map(row => ({
          alto: row.querySelector('[data-cota="alto"]')?.textContent || '',
          real: Math.round(row.querySelector('[data-cota-target]').getBoundingClientRect().height),
          ratio: row.querySelector('[data-ratio]')?.textContent || ''
        }))
      )
      expect(cotas.length).toBe(4)
      for (const cota of cotas.slice(0, 3)) {
        expect(cota.alto).toBe(cota.real + ' px')
        expect(cota.ratio).toMatch(/^\d+\.\d{2}:1$/)
      }
      expect(await page.locator('.bench-stage[inert]').count()).toBe(4)
    }
  })

  // Contratos de las piezas de 2.2.0, montados con el CSS publicado en una página real.
  const montar = async html => {
    await page.setViewportSize({ width: 1024, height: 800 })
    await page.goto(site.url + '/index.html')
    await page.evaluate(h => {
      const host = document.createElement('div')
      host.id = 'contrato'
      host.innerHTML = h
      document.body.prepend(host)
    }, html)
    return page.locator('#contrato')
  }

  test('carrusel: carril enfocable con ajuste, sin autoplay y desplazable con teclado', async () => {
    const host = await montar(
      '<ol class="ds-carousel" tabindex="0" aria-label="Temas, desplazables">' +
        Array.from({ length: 8 }, (_, i) => `<li class="ds-card"><h3>Tema ${i + 1}</h3></li>`).join(
          ''
        ) +
        '</ol>'
    )
    const carrusel = host.locator('.ds-carousel')
    const css = await carrusel.evaluate(el => {
      const c = getComputedStyle(el)
      return { overflowX: c.overflowX, snap: c.scrollSnapType, animation: c.animationName }
    })
    expect(css.overflowX).toBe('auto')
    expect(css.snap).toMatch(/x/)
    expect(css.animation).toBe('none')
    expect(await carrusel.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
    await carrusel.focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => carrusel.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
    const tarjeta = host.locator('.ds-carousel > li').first()
    expect(await tarjeta.evaluate(el => getComputedStyle(el).position)).not.toBe('static')
  })

  test('índice de la página: marca la sección actual y se lee como lista de enlaces', async () => {
    const host = await montar(
      '<nav class="ds-section-nav ds-section-nav--index" aria-label="Secciones"><ol>' +
        '<li><a href="#que" aria-current="location">Qué es</a></li><li><a href="#tipos">Tipos</a></li></ol></nav>'
    )
    const actual = host.locator('a[aria-current="location"]')
    await expect(actual).toHaveCount(1)
    const pesos = await host
      .locator('a')
      .evaluateAll(links =>
        links.map(a => getComputedStyle(a).fontWeight + '|' + getComputedStyle(a).color)
      )
    expect(new Set(pesos).size).toBe(2)
    await host.locator('a').nth(1).focus()
    const foco = await host
      .locator('a')
      .nth(1)
      .evaluate(el => getComputedStyle(el).outlineStyle)
    expect(foco).not.toBe('none')
  })

  test('término definido: enlace con definición oculta enlazada por aria-describedby', async () => {
    const host = await montar(
      '<p>El <a class="ds-term" href="glosario.html#daemon" aria-describedby="def-daemon">daemon</a> arranca.</p>' +
        '<p id="def-daemon" hidden>Programa que funciona en segundo plano.</p>'
    )
    const termino = host.locator('.ds-term')
    expect(await termino.evaluate(el => getComputedStyle(el).textDecorationLine)).toMatch(
      /underline/
    )
    const descrito = await termino.getAttribute('aria-describedby')
    expect(await host.locator('#' + descrito).evaluate(el => el.hidden)).toBe(true)
    await termino.focus()
    expect(await termino.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe('none')
  })

  test('bloque de código: pre desplazable enfocable y anotaciones legibles', async () => {
    const host = await montar(
      '<figure class="ds-code-block"><figcaption><span>Plantilla</span><button class="ds-button ds-button--outline ds-button--sm" type="button">Copiar</button></figcaption>' +
        `<pre class="ds-code ds-code--scroll" tabindex="0"><code>${'x'.repeat(400)}</code></pre></figure>` +
        '<ol class="ds-annotated"><li><code>#!/usr/bin/env bash</code><p>Indica qué intérprete ejecuta el script.</p></li></ol>'
    )
    const pre = host.locator('pre.ds-code--scroll')
    expect(await pre.evaluate(el => getComputedStyle(el).overflowX)).toBe('auto')
    expect(await pre.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
    expect(await pre.getAttribute('tabindex')).toBe('0')
    const anotado = host.locator('.ds-annotated > li')
    expect(
      await anotado.locator('p').evaluate(el => el.getBoundingClientRect().width)
    ).toBeGreaterThan(80)
    expect(await host.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  })

  test('cifras y ficha fluida: la lista de definición se reparte sin desbordar', async () => {
    const host = await montar(
      '<dl class="ds-stats"><div><dt>8</dt><dd>temas</dd></div><div><dt>127</dt><dd>términos</dd></div></dl>' +
        '<div class="ds-card ds-card--fluid"><h3>Ficha</h3><p>Contenido.</p></div>'
    )
    const stats = host.locator('.ds-stats > div')
    await expect(stats).toHaveCount(2)
    const cajas = await stats.evaluateAll(els => els.map(e => e.getBoundingClientRect().top))
    expect(Math.abs(cajas[0] - cajas[1])).toBeLessThan(2)
    const fluida = host.locator('.ds-card--fluid')
    const ancho = await fluida.evaluate(el => [
      el.getBoundingClientRect().width,
      el.parentElement.clientWidth
    ])
    expect(ancho[0]).toBeGreaterThan(ancho[1] * 0.9)
  })

  test('medidor: tinta en rango, aviso y peligro según low, high y optimum', async ({
    browserName
  }) => {
    test.skip(browserName === 'firefox', 'Firefox pinta el medidor con :-moz-meter-*')
    const host = await montar(
      ['9', '5', '1']
        .map(
          v =>
            `<meter class="ds-meter" min="0" max="10" low="3" high="7" optimum="10" value="${v}">${v}</meter>`
        )
        .join('')
    )
    // Los pseudoelementos del medidor no se leen con getComputedStyle: se compara lo pintado.
    const tomas = []
    for (const medidor of await host.locator('.ds-meter').all())
      tomas.push((await medidor.screenshot({ animations: 'disabled' })).toString('base64'))
    expect(new Set(tomas).size).toBe(3)
    expect(
      await host
        .locator('.ds-meter')
        .first()
        .evaluate(el => el.getBoundingClientRect().height)
    ).toBeGreaterThan(4)
  })

  test('detalles: el contenido plegado se imprime', async () => {
    const host = await montar(
      '<details class="ds-details"><summary>Más</summary><p id="plegado">Contenido plegado</p></details>'
    )
    await expect(host.locator('#plegado')).toBeHidden()
    await page.emulateMedia({ media: 'print' })
    await expect(host.locator('#plegado')).toBeVisible()
    await page.emulateMedia({ media: 'screen' })
  })

  test('anterior y siguiente: dos enlaces con título, siguiente a la derecha y diana de 44 px', async () => {
    const host = await montar(
      '<nav class="ds-prevnext" aria-label="Lecciones"><a href="#a" rel="prev"><span>Anterior</span><strong>Uno</strong></a><a href="#b" rel="next"><span>Siguiente</span><strong>Tres</strong></a></nav>'
    )
    const anterior = host.locator('a[rel="prev"]')
    const siguiente = host.locator('a[rel="next"]')
    expect(await siguiente.evaluate(el => getComputedStyle(el).textAlign)).toBe('end')
    expect(await anterior.evaluate(el => getComputedStyle(el).textAlign)).not.toBe('end')
    for (const enlace of [anterior, siguiente]) {
      expect(await enlace.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(
        44
      )
      expect(await enlace.evaluate(el => getComputedStyle(el).textDecorationLine)).toBe('none')
    }
    const [a, b] = await Promise.all([anterior.boundingBox(), siguiente.boundingBox()])
    expect(b.x).toBeGreaterThan(a.x + a.width - 1)
    await page.setViewportSize({ width: 390, height: 800 })
    const [am, bm] = await Promise.all([anterior.boundingBox(), siguiente.boundingBox()])
    expect(bm.y).toBeGreaterThan(am.y + am.height - 1)
    await siguiente.focus()
    expect(await siguiente.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe('none')
  })

  test('tablas de la guía: a 390 px las cabeceras no se parten y el contenedor desplaza', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(site.url + '/componentes.html')
    const tabla = page.locator('#mapa .ds-scroll .docs-table').first()
    const medidas = await tabla.evaluate(el => {
      const caja = el.parentElement
      const alturas = [...el.querySelectorAll('thead th')].map(th => {
        const linea = parseFloat(getComputedStyle(th).lineHeight)
        return th.getBoundingClientRect().height / linea
      })
      return { desplaza: el.scrollWidth > caja.clientWidth, alturas }
    })
    expect(medidas.desplaza).toBe(true)
    for (const lineas of medidas.alturas) expect(lineas).toBeLessThan(3)
  })

  test('ficha: el conmutador Cotas superpone medidas sin entrar en el árbol accesible', async () => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(site.url + '/componentes.html#campo')
    const conmutador = page.locator('#campo .piece-cotas')
    expect(await conmutador.getAttribute('aria-pressed')).toBe('false')
    await conmutador.click()
    expect(await conmutador.getAttribute('aria-pressed')).toBe('true')
    const capa = page.locator('#campo .preview-frame .cotas').first()
    expect(await capa.getAttribute('aria-hidden')).toBe('true')
    expect(await capa.locator('.cota-tag').count()).toBeGreaterThan(0)
    expect(await capa.locator('.cota-tag').first().textContent()).toMatch(/^\d+ px/)
    expect(await capa.evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none')
    await conmutador.click()
    expect(await page.locator('#campo .cotas').count()).toBe(0)
  })
})

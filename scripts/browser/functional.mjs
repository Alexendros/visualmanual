// Tests funcionales e2e con @playwright/test
// Refactor de scripts/browser.mjs usando estructura de test.describe / test.beforeEach

import { expect, test } from '@playwright/test'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { serve } from '../serve.mjs'
import { version as releaseVersion } from '../utils/site-data.mjs'
import { axeViolations, stageSite } from './browser-utils.mjs'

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

    const componentes = await readFile('componentes.html', 'utf8')
    const fundamentos = await readFile('fundamentos.html', 'utf8')
    const duplicate = `<div class="ds-tabs"><div role="tablist" aria-label="Otra vista">
      <button role="tab" id="tab-lista-dos" aria-controls="lista-dos" aria-selected="true">Lista</button>
      <button role="tab" id="tab-detalle-dos" aria-controls="detalle-dos" aria-selected="false" tabindex="-1">Detalle</button>
    </div><div role="tabpanel" id="lista-dos">Lista</div><div role="tabpanel" id="detalle-dos" hidden>Detalle</div></div>`
    await writeFile(
      join(fixture, 'duplicado.html'),
      componentes
        .replace('</main>', duplicate + '</main>')
        .replace('data-open-dialog="dialogo"', 'data-open-dialog="ausente"')
    )
    const consumer =
      '<!doctype html><html lang="es"><title>Consumo</title><h1>Título</h1><a href="#">Enlace</a><table><tr><td>Dato</td></tr></table><button>Normal</button><button class="ds-button">Guardar</button></html>'
    await writeFile(
      join(fixture, 'consumer.html'),
      consumer.replace(
        '<title>',
        '<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css"><title>'
      )
    )
    await writeFile(join(fixture, 'control.html'), consumer)

    const tokenCSS = await readFile('tokens.css', 'utf8')
    await writeFile(
      join(fixture, 'reserva.css'),
      tokenCSS.replaceAll('@supports not (color: oklch(0 0 0))', '@media all')
    )
    await writeFile(
      join(fixture, 'reserva.html'),
      fundamentos.replace('href="tokens.css"', 'href="reserva.css"')
    )
    /**
     *
     * @param name
     */
    const violet = name =>
      `<!doctype html><html lang="es" data-accent="violet"><meta charset="utf-8"><title>Acento violeta</title><link rel="stylesheet" href="${name}.css"><body>Acento violeta</body></html>`
    for (const name of ['tokens', 'reserva']) {
      await writeFile(join(fixture, `acento-${name}.html`), violet(name))
    }
    await writeFile(
      join(fixture, 'controles.html'),
      `<!doctype html><html lang="es"><meta charset="utf-8"><title>Controles</title><link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css"><body>
      ${duplicate}
      <nav class="ds-pagination" aria-label="Páginas"><a href="#uno">1</a><a href="#dos" aria-current="page">2</a><span aria-current="page">3</span></nav>
      <nav class="ds-breadcrumbs" aria-label="Ruta"><a href="/">Inicio</a></nav>
      <details class="ds-details"><summary>Detalles</summary></details>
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
    )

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

  /**
   *
   */
  const focused = () => page.evaluate(() => document.activeElement.id)
  /**
   *
   * @param key
   */
  const press = key => page.keyboard.press(key)
  /**
   *
   */
  const assertClean = async () => {
    expect(errors).toEqual([])
    expect(await page.evaluate(() => window.cspViolations)).toEqual([])
  }
  /**
   *
   */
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
    for (const colorScheme of ['dark', 'light']) {
      await page.emulateMedia({ colorScheme })
      await page.goto(site.url + `/${version}/starter.html`)
      await page.evaluate(() => localStorage.clear())
      await page.waitForLoadState('networkidle')
      await page.waitForLoadState('networkidle')
      expect(await page.locator('html').getAttribute('data-theme')).toBe(colorScheme)
      expect(await page.locator('body').evaluate(el => el.classList.contains('ds-starter'))).toBe(
        true
      )
      await axeClean()
    }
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
    expect(await heroNext.getAttribute('href')).toBe('#principios')
    expect(await heroNext.textContent()).toMatch(/Siguiente en esta página: Principios/)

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
      expect(await page.locator('.docs-header a.ds-badge').textContent()).toBe('v1.0.2')
      expect(await page.locator('.site-foot').textContent()).toMatch(/v1\.0\.2/)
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

    /**
     *
     */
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

  test('piezas con preview claro|oscuro y controles de estado', async () => {
    await page.goto(site.url + '/componentes.html')
    const tablists = await page.locator("article.piece > .ds-tabs > [role='tablist']").count()
    expect(tablists).toBe(15)
    for (const id of [
      'boton',
      'campo',
      'eleccion',
      'insignia',
      'aviso-corto',
      'progreso',
      'vacio',
      'ficha',
      'revelar',
      'codigo-tecla',
      'migas',
      'paginacion',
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
      /**
       *
       */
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
})

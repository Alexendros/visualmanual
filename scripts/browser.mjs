import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { axeTags, axeViolations, stageSite } from './browser/browser-utils.mjs'
import { serve } from './serve.mjs'
import { version as releaseVersion } from './utils/site-data.mjs'

await using directory = await mkdtempDisposable(join(tmpdir(), 'visualmanual-'))
const fixture = directory.path
const version = 'v' + releaseVersion
const versions = await stageSite(fixture)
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
// Activa la rama sRGB en un motor moderno para probar el archivo distribuido.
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
const violet = name => `<!doctype html><html lang="es" data-accent="violet">
<meta charset="utf-8"><title>Acento violeta</title><link rel="stylesheet" href="${name}.css">
<body>Acento violeta</body></html>`
for (const name of ['tokens', 'reserva']) {
  await writeFile(join(fixture, `acento-${name}.html`), violet(name))
}
await writeFile(
  join(fixture, 'controles.html'),
  `<!doctype html><html lang="es">
<meta charset="utf-8"><title>Controles</title>
<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css">
<body>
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
const site = await serve(fixture)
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
  assert.deepEqual(errors, [])
  assert.deepEqual(await page.evaluate(() => window.cspViolations), [])
}
/**
 *
 */
const axeClean = async () => {
  assert.deepEqual(await axeViolations(page), [])
  await assertClean()
}
/**
 *
 * @param locator
 */
const backgroundAlpha = locator =>
  locator.evaluate(el => {
    const color = getComputedStyle(el).backgroundColor
    const parts = color.match(/[\d.]+/g) || []
    return parts.length >= 4 ? Number(parts[3]) : 1
  })
/**
 *
 * @param selector
 * @param pseudo
 */
const pseudoBackgroundAlpha = (selector, pseudo) =>
  page.evaluate(
    ({ selector, pseudo }) => {
      const color = getComputedStyle(document.querySelector(selector), pseudo).backgroundColor
      const parts = color.match(/[\d.]+/g) || []
      return parts.length >= 4 ? Number(parts[3]) : 1
    },
    { selector, pseudo }
  )
/**
 *
 */
const controlSpread = () =>
  page.evaluate(() => {
    const heights = ['#abrir-busqueda', '#acento', '#lente', '.segment'].map(selector => {
      return document.querySelector(selector).getBoundingClientRect().height
    })
    return { heights, spread: Math.max(...heights) - Math.min(...heights) }
  })
/**
 *
 */
async function checkAutomaticViolet() {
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
    assert.match(automatic[0], name === 'reserva' ? /^#[0-9a-f]{6}$/ : /^oklch/)
    await page.locator('html').evaluate(el => (el.dataset.theme = 'dark'))
    assert.deepEqual(
      await palette(),
      automatic,
      'El violeta automático difiere del oscuro explícito'
    )
    await page.locator('html').evaluate(el => (el.dataset.theme = 'light'))
    const light = await palette()
    assert.notDeepEqual(light, automatic)
    await page.locator('html').evaluate(el => delete el.dataset.theme)
    await page.emulateMedia({ colorScheme: 'light' })
    assert.deepEqual(await palette(), light, 'El violeta automático difiere del claro explícito')
  }
}

/**
 *
 */
async function checkIsolatedControls() {
  await page.goto(site.url + '/controles.html')
  const sizes = await page
    .locator('.ds-pagination > *')
    .evaluateAll(items =>
      items.map(el => [el.getBoundingClientRect().width, el.getBoundingClientRect().height])
    )
  assert(sizes.every(size => size[0] === sizes[0][0] && size[1] === sizes[0][1] && size[1] >= 36))
  for (const selector of [
    '[role="tab"]',
    '.ds-pagination a',
    '.ds-breadcrumbs a',
    '.ds-details summary'
  ]) {
    await press('Tab')
    assert(
      await page.locator(selector).evaluateAll(items =>
        items.some(el => {
          const style = getComputedStyle(el)
          return (
            el.matches(':focus-visible') &&
            style.outlineStyle === 'solid' &&
            style.outlineWidth === '2px'
          )
        })
      ),
      'Falta foco visible por teclado en ' + selector
    )
    if (selector === '.ds-pagination a') await press('Tab')
  }
  assert(
    await page
      .locator('[aria-selected="true"]')
      .evaluate(
        el =>
          Math.abs(
            el.getBoundingClientRect().bottom - el.parentElement.getBoundingClientRect().bottom
          ) <= 1
      )
  )
  const disabledControls = page.locator('input:disabled, textarea:disabled, select:disabled')
  const disabledStyles = await disabledControls.evaluateAll(nodes =>
    nodes.map(el => {
      const { opacity, cursor } = getComputedStyle(el)
      return { opacity, cursor }
    })
  )
  assert.equal(disabledStyles.length, 7)
  for (const style of disabledStyles) {
    assert.deepEqual(
      style,
      { opacity: '0.55', cursor: 'not-allowed' },
      'Estilo de control deshabilitado'
    )
  }
  assert(
    await page.locator('.ds-select--sm').evaluate(el => {
      const css = getComputedStyle(el)
      const probe = document.createElement('span')
      probe.style.color = 'var(--ds-danger)'
      el.after(probe)
      return css.minHeight === '32px' && css.borderTopColor === getComputedStyle(probe).color
    })
  )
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
  assert.equal(off.y, -off.halfHeight)
  assert.equal(on.y, off.y)
  assert.equal(parseFloat(on.top), parseFloat(off.top))
  assert(on.x > off.x && !on.transition.includes('transform'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.match((await thumb()).transition, /transform/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await assertClean()
}

/**
 *
 */
async function checkVersionedStarter() {
  for (const colorScheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme })
    await page.evaluate(() => localStorage.clear())
    await page.goto(site.url + `/${version}/starter.html`)
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('html').getAttribute('data-theme'), colorScheme)
    assert(await page.locator('body').evaluate(el => el.classList.contains('ds-starter')))
    await axeClean()
  }
}

/**
 *
 */
async function checkNested404() {
  await page.goto(site.url + '/')
  await page.locator('#acento').selectOption('violet')
  await page.locator('#lente').selectOption('text')
  for (const path of ['/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']) {
    await page.goto(site.url + path)
    assert.deepEqual(
      await page
        .locator('#acento, #lente')
        .evaluateAll(controls => controls.map(control => control.value)),
      ['violet', 'text']
    )
    assert.equal(await page.locator('html').getAttribute('data-accent'), 'violet')
    assert.equal(await page.locator('html').getAttribute('data-lens'), 'text')
  }
  await page.locator('#lente').selectOption('grayscale')
  await page.goBack()
  await page.waitForFunction(() => document.getElementById('lente').value === 'grayscale')
  assert.equal(await page.locator('html').getAttribute('data-lens'), 'grayscale')
  await page.locator('#lente').selectOption('text')

  const missing = await page.goto(site.url + '/ruta/anidada/inexistente.html')
  assert.equal(missing.status(), 404)
  assert(await page.getByRole('heading', { name: 'No existe esa página' }).isVisible())
  const targets = await page.locator('main li a').evaluateAll(links =>
    links.map(link => {
      const { width, height } = link.getBoundingClientRect()
      return width >= 24 && height >= 24
    })
  )
  assert.equal(targets.length, 5)
  assert(targets.every(Boolean))
  await page.getByRole('button', { name: 'Oscuro' }).click()
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  assert.equal(await page.locator('.site-foot a[download]').getAttribute('href'), '/tokens.json')
  await axeClean()
  await page.getByRole('link', { name: 'VisualManual', exact: true }).click()
  assert.equal(page.url(), site.url + '/')
  assert.equal(await page.locator('#acento').inputValue(), 'violet')
  assert.equal(await page.locator('#lente').inputValue(), 'text')
  await page.locator('#acento').selectOption('')
  await page.locator('#lente').selectOption('normal')
  await page.reload()
  assert.equal(await page.locator('html').getAttribute('data-accent'), null)
  assert.equal(await page.locator('html').getAttribute('data-lens'), null)
  await page.evaluate(() => localStorage.clear())
}

/**
 *
 */
async function checkReleaseContent() {
  await page.goto(site.url + '/')
  await page.evaluate(() => document.fonts.ready)

  const scriptBlock = page
    .locator('.code-block')
    .filter({ has: page.locator('[aria-describedby="snippet-script"]') })
  const linkBlock = page
    .locator('.code-block')
    .filter({ has: page.locator('[aria-describedby="snippet-links"]') })
  assert.equal(await scriptBlock.count(), 1, 'Falta el bloque del script de tema')
  assert.equal(await linkBlock.count(), 1, 'Falta el bloque de enlaces de hojas')
  assert(await scriptBlock.locator('button').isVisible(), 'El botón del script no se ve')
  assert(await linkBlock.locator('button').isVisible(), 'El botón de los enlaces no se ve')

  const scriptText = await scriptBlock.locator('code').textContent()
  const linkText = await linkBlock.locator('code').textContent()
  assert(scriptText.includes('<script>'), 'El bloque del script no contiene el script')
  assert(!scriptText.includes('themeChoice'), 'El snippet de consumo escribe themeChoice')
  assert(
    !linkText.includes('<script>') && linkText.includes('tokens.css'),
    'El bloque de enlaces mezcla el script'
  )

  await scriptBlock.locator('button').click()
  await page.waitForFunction(
    () => document.querySelector('#aviso-breve')?.textContent === 'Copiado'
  )
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    scriptText,
    'El botón del script copia otro texto'
  )
  await linkBlock.locator('button').click()
  await page.waitForFunction(
    () => document.querySelector('#aviso-breve')?.textContent === 'Copiado'
  )
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    linkText,
    'El botón de enlaces copia otro texto'
  )

  const principals = await page.locator('#principios').textContent()
  assert(principals.includes('Solo color para quien ve'), 'Falta la frase corregida de color')
  assert(
    principals.includes('Cualquier variante de tarjeta sin borde'),
    'Falta la cláusula de tarjeta sin borde'
  )
  for (const token of [
    '--ds-shadow',
    '--ds-control-height-sm',
    '--ds-control-height-lg',
    'ds-table--compact'
  ]) {
    assert(principals.includes(token), 'La densidad no documenta ' + token)
  }
  const values = page.locator('#principios .pair details .token-value')
  assert((await values.count()) >= 8, 'Faltan valores de token en los ejemplos')
  assert(
    await values.evaluateAll(nodes => nodes.every(node => node.textContent.trim().length > 0)),
    'Hay un valor de token vacío'
  )
  const colorBad = page.locator('#la-palabra-va-con-el-color + p + .pair figure').nth(1)
  assert.match(
    await colorBad.textContent(),
    /Solo color para quien ve/,
    'La frase corregida no está en el ejemplo'
  )
  assert.match(
    await colorBad.ariaSnapshot(),
    /éxito/,
    'El lector no recibe la palabra éxito del ejemplo sr-only'
  )

  const heroNext = page.locator('section#empieza p.next a[rel="next"]')
  assert.equal(await heroNext.getAttribute('href'), '#principios')
  assert.match(await heroNext.textContent(), /Siguiente en esta página: Principios/)
  const pageNext = page.locator('section#principios p.next a[rel="next"]')
  assert.equal(await pageNext.getAttribute('href'), 'fundamentos.html')
  assert.match(await pageNext.textContent(), /Siguiente página: Fundamentos/)
  assert.equal(
    await page.locator('section#principios p.next a[rel="next"]').textContent(),
    'Siguiente página: Fundamentos'
  )

  await page.goto(site.url + '/fundamentos.html')
  assert.match(
    await page.locator("section#movimiento p.next a[rel='next']").textContent(),
    /Siguiente: Componentes/
  )
  assert.equal(
    await page.locator("section#movimiento p.next a[rel='next']").getAttribute('href'),
    'componentes.html'
  )
  await page.goto(site.url + '/patrones.html')
  assert.match(
    await page.locator("#patrones p.next a[rel='prev']").textContent(),
    /Anterior: Componentes/
  )
  assert.equal(
    await page.locator("#patrones p.next a[rel='prev']").getAttribute('href'),
    'componentes.html'
  )
  await page.goto(site.url + '/uso.html')
  assert.match(
    await page.locator("#aplicar p.next a[rel='prev']").textContent(),
    /Anterior: Patrones/
  )
  assert.equal(
    await page.locator("#aplicar p.next a[rel='prev']").getAttribute('href'),
    'patrones.html'
  )
  assert.match(await page.locator('#aplicar').textContent(), /1\.0\.0 no cumple/)
  await page.goto(site.url + '/componentes.html')
  assert.match(
    await page.locator("article#utilidades + p.next a[rel='next']").textContent(),
    /Siguiente: Patrones/
  )
  assert.equal(
    await page.locator("article#utilidades + p.next a[rel='next']").getAttribute('href'),
    'patrones.html'
  )

  for (const path of [
    '/',
    '/fundamentos.html',
    '/componentes.html',
    '/patrones.html',
    '/uso.html'
  ]) {
    await page.goto(site.url + path)
    assert.equal(
      await page.locator('.docs-header a.ds-badge').textContent(),
      'v1.0.2',
      'Insignia de versión en ' + path
    )
    assert.match(
      await page.locator('.site-foot').textContent(),
      /v1\.0\.2/,
      'Pie de versión en ' + path
    )
    assert(await page.locator('.docs-header').isVisible(), 'Falta cabecera en ' + path)
    assert(await page.locator('.rail').isVisible(), 'Falta menú en ' + path)
    assert(await page.locator('.site-foot').isVisible(), 'Falta pie en ' + path)
    assert(await page.locator('#abrir-busqueda').isVisible(), 'Falta buscador en ' + path)
    assert(await page.locator('.segment').isVisible(), 'Falta conmutador de tema en ' + path)
  }

  await page.goto(site.url + '/')
  const compact = page.locator('.snippet').first()
  await compact.locator('summary').click()
  assert(
    await compact.locator('.ds-table--compact').isVisible(),
    'El ejemplo de tabla compacta no se abre'
  )
  const rowHeight = await compact
    .locator('.ds-table--compact tr')
    .first()
    .evaluate(el => el.getBoundingClientRect().height)
  assert(Math.abs(rowHeight - 32) <= 1, 'La tabla compacta no mide 32 px: ' + rowHeight)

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
    assert.equal(
      await fallbackPage.locator('html').getAttribute('data-theme'),
      'dark',
      'El catch fuerza claro con sistema oscuro'
    )
    assert.equal(await fallbackPage.locator('html').getAttribute('data-theme-choice'), 'system')
    await fallbackPage.close()
  } finally {
    await fallback.close()
  }

  await assertClean()
  console.log(
    'Contenido de lanzamiento OK · fragmentos, copia, tokens, densidad, paginación, versión y fallback.'
  )
}

/**
 *
 */
async function checkRailStability() {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(site.url + '/componentes.html')
  await page.evaluate(() => document.fonts.ready)
  assert.equal(
    Math.round(await page.locator('.docs-header').evaluate(el => el.getBoundingClientRect().top)),
    0,
    'El sprite SVG empuja la cabecera'
  )
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(300)
  const rail = await page.evaluate(() => {
    const el = document.querySelector('.rail')
    const footer = document.querySelector('.site-foot')
    const box = el.getBoundingClientRect()
    const footerBox = footer.getBoundingClientRect()
    const strip = getComputedStyle(document.body, '::after')
    return {
      right: box.right,
      footerLeft: footerBox.left,
      footerBottom: footerBox.bottom,
      bodyBottom: document.body.getBoundingClientRect().bottom,
      stripBorder: strip.borderRightWidth,
      stripBottom: strip.bottom,
      stripTop: strip.top,
      scrollTop: el.scrollTop,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight
    }
  })
  assert(rail.right <= rail.footerLeft + 1, 'El riel se solapa con el pie: ' + JSON.stringify(rail))
  assert.equal(
    rail.stripBorder,
    '1px',
    'La columna no dibuja el borde derecho: ' + JSON.stringify(rail)
  )
  assert.equal(
    rail.stripBottom,
    '0px',
    'La columna no llega al final del sitio: ' + JSON.stringify(rail)
  )
  assert(
    Math.abs(rail.footerBottom - rail.bodyBottom) <= 1,
    'El pie no cierra la página: ' + JSON.stringify(rail)
  )
  assert(rail.scrollHeight > rail.clientHeight, 'El riel no tiene desplazamiento interno')
  assert(rail.scrollTop > 0, 'El riel no acompañó a la sección activa')

  await page.setViewportSize({ width: 700, height: 800 })
  await page.goto(site.url + '/componentes.html')
  await page.locator('.rail-menu > summary').click()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(300)
  const mobile = await page.evaluate(() => {
    const rail = document.querySelector('.rail')
    const summary = rail.querySelector('.rail-menu > summary')
    const footer = document.querySelector('.site-foot')
    const footerStyle = getComputedStyle(footer)
    return {
      railTop: rail.getBoundingClientRect().top,
      railBottom: rail.getBoundingClientRect().bottom,
      summaryTop: summary.getBoundingClientRect().top,
      summaryBottom: summary.getBoundingClientRect().bottom,
      footerOuterTop: footer.getBoundingClientRect().top - (parseFloat(footerStyle.marginTop) || 0)
    }
  })
  assert(
    mobile.summaryTop >= mobile.railTop && mobile.summaryBottom <= mobile.railBottom,
    'El resumen del menú móvil queda fuera del riel'
  )
  assert(mobile.railBottom <= mobile.footerOuterTop + 1, 'El riel móvil invade el pie al final')
  await page.setViewportSize({ width: 1280, height: 800 })
  console.log('Riel estable OK · columna hasta el final del sitio, con borde y sin invadir el pie.')
}

/**
 *
 */
async function checkPrint() {
  await page.setViewportSize({ width: 1280, height: 900 })
  for (const route of [
    '/',
    '/fundamentos.html',
    '/componentes.html',
    '/patrones.html',
    '/uso.html'
  ]) {
    await page.goto(site.url + route)
    await page.emulateMedia({ media: 'print', colorScheme: 'light', reducedMotion: 'reduce' })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    assert(overflow <= 1, 'Impresión desborda ' + overflow + ' px en ' + route)
    for (const selector of ['.docs-header', '.rail', '#busqueda', '.code-block .ds-button']) {
      if (!(await page.locator(selector).count())) continue
      assert.equal(
        await page
          .locator(selector)
          .first()
          .evaluate(el => getComputedStyle(el).display),
        'none',
        'Impresión muestra ' + selector + ' en ' + route
      )
    }
    assert(await page.locator('main').isVisible(), 'Impresión sin contenido en ' + route)
  }
  await page.emulateMedia({ media: 'screen' })
  console.log('Impresión OK · sin desborde y sin cromo en las cinco páginas.')
}

/**
 *
 */
async function checkRedirects() {
  for (const [from, to] of [
    ['/tokens.css', `/${version}/tokens.css`],
    ['/components.css', `/${version}/components.css`]
  ]) {
    const response = await fetch(site.url + from, { redirect: 'manual' })
    assert.equal(response.status, 307, from + ' no responde 307')
    assert.equal(response.headers.get('location'), to, from + ' redirige a otro destino')
  }
  const versioned = await fetch(site.url + `/${version}/tokens.css`)
  assert.equal(versioned.status, 200)
  assert.match(
    versioned.headers.get('cache-control'),
    /immutable/,
    'La versión vigente no es inmutable'
  )
  const old = await fetch(site.url + '/v1.0.0/tokens.css')
  assert.equal(old.status, 200, 'v1.0.0 debe seguir sirviéndose sin redirección')
  assert.match(old.headers.get('cache-control'), /immutable/, 'v1.0.0 no conserva caché inmutable')
  console.log('Redirecciones OK · raíz 307, versión vigente inmutable y v1.0.0 intacta.')
}

try {
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.goto(site.url)
    await page.evaluate(() => document.fonts.ready)
    assert.equal(
      await page.evaluate(
        () => document.fonts.check('16px Geist') && document.fonts.check('16px Geist Mono')
      ),
      true
    )
    assert.match(
      await page.locator('h1').evaluate(el => getComputedStyle(el).fontFamily),
      /Geist.*system-ui/
    )
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
    assert.equal(await page.evaluate(() => localStorage.length), 0)
    assert.equal(
      await backgroundAlpha(page.locator('.docs-header')),
      1,
      theme + ' encabezado translúcido'
    )
    assert.equal(await pseudoBackgroundAlpha('body', '::after'), 1, theme + ' riel translúcido')
    await axeClean()

    await page.goto(site.url + '/fundamentos.html')
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
    assert.equal(
      await backgroundAlpha(page.locator('.chapter-title').first()),
      1,
      theme + ' título translúcido'
    )
    assert.match(await page.locator('[data-hex]').first().textContent(), /^#[a-f0-9]{6}$/)
    await axeClean()

    await page.goto(site.url + '/uso.html')
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
    await axeClean()

    await page.goto(site.url + '/componentes.html')
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
    const slider = page.getByRole('slider', { name: 'Brillo', exact: true })
    await slider.focus()
    await press('ArrowRight')
    assert.equal(await page.locator('output[for="brillo-rango"]').textContent(), '61%')
    assert.equal(
      await page
        .locator('.ds-spinner')
        .first()
        .evaluate(el => getComputedStyle(el).animationName),
      'none'
    )

    await page.locator('#mostrar-aviso').focus()
    await press('Tab')
    const nextAfterOpener = await page.evaluate(() => document.activeElement.outerHTML)
    await page.locator('#mostrar-aviso').focus()
    await press('Enter')
    for (let step = 0; step < 8 && (await focused()) !== 'cerrar-aviso'; step++) await press('Tab')
    assert.equal(await focused(), 'cerrar-aviso')
    const ratio = await page.evaluate(() => {
      const outline = getComputedStyle(document.querySelector('#cerrar-aviso'))
      if (outline.outlineStyle === 'none' || parseFloat(outline.outlineWidth) < 2) return 0
      return VisualManualColor.contrast(
        outline.outlineColor,
        getComputedStyle(document.querySelector('#aviso')).backgroundColor
      )
    })
    console.log(theme, 'foco del aviso', ratio.toFixed(2))
    assert(ratio >= 3, 'Foco del aviso por debajo de 3:1')
    await press('Enter')
    assert.equal(await focused(), 'mostrar-aviso')
    await press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.outerHTML), nextAfterOpener)
    await axeClean()
  }
  await page.goto(site.url + '/componentes.html')
  for (const [opener, dialog] of [
    ['abrir-dialogo', 'dialogo'],
    ['abrir-cajon', 'cajon']
  ]) {
    await page.locator('#' + opener).focus()
    await press('Enter')
    assert(
      await page
        .locator('#' + dialog)
        .evaluate(el => el.open && el.contains(document.activeElement))
    )
    await press('Escape')
    assert.equal(await focused(), opener)
    await press('Enter')
    const modal = page.locator('#' + dialog)
    const box = await modal.boundingBox()
    assert.equal(await modal.evaluate(el => getComputedStyle(el).overscrollBehavior), 'contain')
    await page.mouse.click(box.x + 5, box.y + 5)
    assert(await modal.isVisible(), 'Pulsar dentro del diálogo no lo cierra')
    await page.mouse.click(box.x / 2, box.y + box.height / 2)
    assert(await modal.isHidden(), 'Pulsar el fondo cierra el diálogo')
    assert.equal(await focused(), opener)
  }
  await page.locator('#ejemplo-nombre button').focus()
  await press('Enter')
  assert.equal(await focused(), 'nombre-vacio')
  assert(
    await page
      .locator('#guardando')
      .evaluate(el => !el.dispatchEvent(new MouseEvent('click', { cancelable: true })))
  )
  await page.clock.install()
  await page.locator('#mostrar-aviso').focus()
  await press('Enter')
  await page.locator('#cerrar-aviso').focus()
  await page.clock.fastForward(6100)
  assert(await page.locator('#aviso').isVisible())
  await page.locator('#abrir-cajon').focus()
  await page.clock.fastForward(6100)
  assert(await page.locator('#aviso').isHidden())
  assert.equal(await focused(), 'abrir-cajon')
  await page.emulateMedia({ forcedColors: 'active' })
  await page.locator('[data-choice="dark"]').click()
  assert.equal(
    await page
      .locator('.segment [aria-pressed=true]')
      .evaluate(el => getComputedStyle(el).textDecorationLine),
    'underline'
  )
  assert.equal(await page.evaluate(() => localStorage.getItem('visualmanual-theme')), 'dark')
  assert.equal(
    await page.locator('.ds-switch input:disabled').evaluate(el => getComputedStyle(el).cursor),
    'not-allowed'
  )
  const check = page.locator('.ds-checkbox input').first()
  await check.focus()
  const checked = await check.isChecked()
  await press('Space')
  assert.notEqual(await check.isChecked(), checked)
  await page.goto(site.url + '/fundamentos.html')
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  assert.equal(await page.evaluate(() => localStorage.getItem('visualmanual-theme')), 'dark')
  await page.goto(site.url + '/duplicado.html')
  await page.locator('#tab-lista-dos').focus()
  await press('ArrowRight')
  assert.equal(await focused(), 'tab-detalle-dos')
  assert.equal(await page.locator('#tab-lista').getAttribute('aria-selected'), 'true')
  await assertClean()

  await page.emulateMedia({ forcedColors: 'none' })
  await page.goto(site.url + '/reserva.html')
  for (const theme of ['light', 'dark']) {
    await page.locator(`[data-choice="${theme}"]`).click()
    const palette = await page.locator('html').evaluate(el => {
      const css = getComputedStyle(el)
      return ['--ds-background', '--ds-shadow', '--ds-scrim'].map(name =>
        css.getPropertyValue(name).trim()
      )
    })
    assert.match(palette[0], /^#[0-9a-f]{6}$/)
    assert.match(palette[1], /#[0-9a-f]{8}$/)
    assert.match(palette[2], /^#[0-9a-f]{8}$/)
    assert(
      await page
        .locator('[data-ratio]')
        .evaluateAll(nodes => nodes.every(el => /^\d+\.\d+:1$/.test(el.textContent)))
    )
  }
  await assertClean()

  const fundamentosFile = pathToFileURL(join(fixture, 'fundamentos.html')).href
  await page.goto(fundamentosFile)
  assert.match(await page.locator('[data-hex]').first().textContent(), /^#[a-f0-9]{6}$/)
  const componentesFile = pathToFileURL(join(fixture, 'componentes.html')).href
  await page.goto(componentesFile)
  await page.locator('#abrir-dialogo').click()
  assert(await page.locator('#dialogo').isVisible())

  const passive = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' })
  const local = await passive.newPage()
  await local.goto(pathToFileURL(join(fixture, 'index.html')).href)
  assert.equal(await local.locator('html').evaluate(el => getComputedStyle(el).colorScheme), 'dark')
  await passive.close()

  /**
   *
   * @param name
   */
  const sample = async name => {
    await page.goto(pathToFileURL(join(fixture, name + '.html')).href)
    return page.evaluate(() =>
      [...document.querySelectorAll('h1,a,table,button')].map(el => {
        const css = getComputedStyle(el)
        return [
          css.fontFamily,
          css.fontVariantNumeric,
          css.borderRadius,
          css.padding,
          css.backgroundColor
        ]
      })
    )
  }
  await page.emulateMedia({ forcedColors: 'none', colorScheme: 'light' })
  const plain = await sample('control')
  const styled = await sample('consumer')
  assert.deepEqual(styled.slice(0, 4), plain.slice(0, 4))
  assert.notDeepEqual(styled[4], plain[4])
  await assertClean()

  await checkAutomaticViolet()
  await checkIsolatedControls()
  await checkVersionedStarter()
  await checkNested404()
  await checkReleaseContent()
  await checkRailStability()
  await checkPrint()
  await checkRedirects()

  for (const [path, anchor, title] of [
    ['/', '#principios', 'Principios'],
    ['/fundamentos.html', '#tokens', 'Tokens'],
    ['/componentes.html', '#mapa', 'Mapa de piezas']
  ]) {
    await page.goto(site.url + path)
    const link = page.locator(`a.anchor[href="${anchor}"]`)
    assert.equal(await link.count(), 1)
    const name = await link.getAttribute('aria-label')
    if (typeof title === 'string') assert.equal(name, 'Enlace a ' + title)
    else assert.match(name, title)
  }

  await page.goto(site.url + '/')
  const searchButton = page.locator('#abrir-busqueda')
  /**
   *
   */
  const scrollBehavior = () =>
    page.locator('html').evaluate(el => getComputedStyle(el).scrollBehavior)
  /**
   *
   */
  const pressedTransform = async () => {
    await searchButton.hover()
    await page.mouse.down()
    const transform = await searchButton.evaluate(el => getComputedStyle(el).transform)
    await page.mouse.move(0, 0)
    await page.mouse.up()
    return transform
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.equal(await scrollBehavior(), 'smooth')
  assert.equal(await pressedTransform(), 'matrix(1, 0, 0, 1, 0, 1)')
  await page.locator('#lente').selectOption('motion')
  assert.equal(await scrollBehavior(), 'auto')
  assert.equal(await pressedTransform(), 'none')
  await page.locator('#lente').selectOption('normal')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await scrollBehavior(), 'auto')
  assert.equal(await pressedTransform(), 'none')
  await searchButton.click()
  const searchField = page.locator('#buscar')
  await searchField.fill('menú')
  assert.equal(await page.locator('#buscar-resultados a[href$="componentes.html#menu"]').count(), 0)
  await press('Escape')
  await searchButton.click()
  assert.equal(await searchField.inputValue(), '')
  assert.equal(await focused(), 'buscar')
  assert((await page.locator('#buscar-resultados a').count()) > 0)
  await press('Escape')

  assert.equal(
    await page.locator('meta[property="og:title"]').getAttribute('content'),
    'VisualManual'
  )
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://visualmanual.alexendros.dev/'
  )
  assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'), 'favicon.svg')
  assert.equal(await page.locator('#abrir-busqueda').getAttribute('aria-keyshortcuts'), 'Control+K')
  for (const name of ['Acento', 'Lente']) {
    assert(await page.getByRole('combobox', { name, exact: true }).isVisible())
    assert.equal(
      await page.getByRole('combobox', { name, exact: true }).getAttribute('aria-label'),
      null
    )
  }
  await page.locator('.code-block button').first().focus()
  await press('Enter')
  await page.waitForFunction(
    () => document.querySelector('#aviso-breve')?.textContent === 'Copiado'
  )
  await page.keyboard.press('Control+k')
  assert.equal(await page.locator('#busqueda').evaluate(el => el.open), true)
  assert.equal(await focused(), 'buscar')
  await press('Escape')
  assert.equal(await focused(), 'abrir-busqueda')

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(site.url + '/componentes.html')
  assert.equal(
    await page.locator('.rail-menu > summary').evaluate(el => getComputedStyle(el).display),
    'none'
  )
  assert.equal(
    await page
      .locator('.rail-sub')
      .first()
      .evaluate(el => getComputedStyle(el).display),
    'flex'
  )
  assert.equal(await page.locator('#boton-panel-vista').isVisible(), true)
  const closedOutline = await page.locator('#contenido').ariaSnapshot()
  assert.equal(closedOutline.includes('Eliminar registro'), false)

  await page.setViewportSize({ width: 960, height: 800 })
  await page.goto(site.url + '/')
  assert.equal(
    await page.locator('.rail-menu > summary').evaluate(el => getComputedStyle(el).display),
    'none'
  )

  await page.setViewportSize({ width: 700, height: 800 })
  await page.goto(site.url + '/')
  assert.notEqual(
    await page.locator('.rail-menu > summary').evaluate(el => getComputedStyle(el).display),
    'none'
  )
  assert.equal(await page.locator('.rail-menu').evaluate(el => el.open), false)
  assert.equal(await page.locator('.rail-sub').first().isVisible(), false)
  await page.locator('.rail-menu > summary').click()
  assert.equal(await page.locator('.rail-sub').first().isVisible(), true)
  for (const path of [
    '/',
    '/fundamentos.html',
    '/componentes.html',
    '/patrones.html',
    '/uso.html'
  ]) {
    await page.goto(site.url + path)
    await axeClean()
  }

  await page.setViewportSize({ width: 375, height: 800 })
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
    assert.equal(overflow, false, 'Desborde horizontal en ' + path)
  }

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
    assert.equal(overflow, false, 'Reflow 320 px con desborde en ' + path)
    if (path === '/componentes.html') {
      const scroll = page.locator('.ds-scroll').filter({ has: page.locator('.heat') })
      assert(
        await scroll.evaluate(el => {
          if (el.scrollWidth <= el.clientWidth) return false
          el.scrollLeft = el.scrollWidth
          return el.scrollLeft > 0
        }),
        'La tabla de piezas no se puede desplazar dentro de su contenedor'
      )
    }
  }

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
        // WCAG 2.5.8: inline links constrained by surrounding text are exempt.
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
  assert.equal(smallTargets.length, 0, 'Diana bajo 24 px: ' + smallTargets.slice(0, 5).join(' · '))

  /**
   *
   * @param name
   */
  const cssPx = name =>
    page.evaluate(token => {
      const probe = document.createElement('div')
      probe.style.width = getComputedStyle(document.documentElement).getPropertyValue(token)
      probe.style.position = 'absolute'
      document.body.append(probe)
      const width = probe.getBoundingClientRect().width
      probe.remove()
      return width
    }, name)

  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({
    colorScheme: 'light',
    reducedMotion: 'no-preference',
    forcedColors: 'none'
  })
  await page.goto(site.url + '/')
  const desktopHeader = await page
    .locator('.docs-header')
    .evaluate(el => el.getBoundingClientRect().height)
  const desktopVar = await cssPx('--docs-header-height')
  assert(
    Math.abs(desktopHeader - desktopVar) <= 2,
    'Alto del encabezado de escritorio ' + desktopHeader + ' ≠ ' + desktopVar
  )
  const desktopControls = await controlSpread()
  assert(
    desktopControls.spread <= 1,
    'El cromo mezcla alturas: ' + desktopControls.heights.map(n => n.toFixed(1)).join(', ')
  )
  const heroMotion = await page
    .locator('.hero--lead')
    .evaluate(el => getComputedStyle(el).animationName)
  assert.equal(heroMotion, 'docs-rise')
  /**
   *
   */
  const chromeOf = () =>
    page.evaluate(() => {
      /**
       *
       * @param selector
       * @param pseudo
       */
      const paint = (selector, pseudo = null) => {
        const css = getComputedStyle(document.querySelector(selector), pseudo)
        return [css.color, css.backgroundColor, css.borderBottomColor, css.borderRightColor]
      }
      return {
        header: paint('.docs-header'),
        rail: paint('body', '::after'),
        segment: paint('.segment')
      }
    })
  await page.locator('#acento').selectOption('violet')
  const chromeViolet = await chromeOf()
  await page.locator('#acento').selectOption('')
  const chromePlain = await chromeOf()
  assert.deepEqual(chromeViolet, chromePlain, 'El acento cambia el cromo')

  await page.keyboard.press('Control+k')
  await page.locator('#buscar').fill('bot')
  const resultInput = page.getByRole('combobox', { name: 'Texto' })
  const resultList = page.getByRole('listbox')
  const resultOptions = resultList.getByRole('option')
  const selectedResult = resultList.getByRole('option', { selected: true })
  assert.equal(await resultInput.getAttribute('aria-expanded'), 'true')
  assert.equal(
    await resultInput.getAttribute('aria-activedescendant'),
    await resultOptions.first().getAttribute('id')
  )
  await page.locator('#buscar-resultados a.is-active').waitFor()
  assert.match(await selectedResult.textContent(), /^Botón/)
  assert.equal(await page.locator('#buscar-resultados a.is-active mark').textContent(), 'Bot')
  await axeClean()
  await page.keyboard.press('ArrowDown')
  assert.equal(
    await resultInput.getAttribute('aria-activedescendant'),
    await resultOptions.nth(1).getAttribute('id')
  )
  assert.equal(await focused(), 'buscar')
  await page.keyboard.press('Home')
  assert.equal(
    await resultInput.getAttribute('aria-activedescendant'),
    await resultOptions.first().getAttribute('id')
  )
  await page.locator('#buscar').fill('zzzz-sin-pieza')
  assert.equal(await page.locator('#buscar-estado').textContent(), 'Sin resultados')
  assert.equal(await resultInput.getAttribute('aria-activedescendant'), null)
  assert.equal(await resultInput.getAttribute('aria-expanded'), 'false')
  await axeClean()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#busqueda').evaluate(el => el.open), false)
  assert.equal(await focused(), 'abrir-busqueda')

  await page.keyboard.press('Control+k')
  await page.locator('#buscar').fill('bot')
  await page.getByRole('button', { name: 'Cerrar' }).click()
  await page.waitForFunction(() => {
    const input = document.getElementById('buscar')
    return (
      input.getAttribute('aria-expanded') === 'false' &&
      !input.hasAttribute('aria-activedescendant')
    )
  })
  assert.equal(await focused(), 'abrir-busqueda')

  await page.keyboard.press('Control+k')
  await page.locator('#buscar').fill('--ds-font-sans')
  await page.keyboard.press('Enter')
  await page.waitForURL(/fundamentos\.html#tokens/)
  assert.equal(await page.locator('#busqueda').evaluate(el => el.open), false)

  await page.locator('#filtro-tokens').fill('zzzz-sin-token')
  await page.locator('#tokens-vacios').waitFor()
  assert.equal(await page.locator('#tokens-vacios').isVisible(), true)
  await page.locator('#filtro-tokens').fill('')
  assert.equal(await page.locator('#tokens-vacios').isHidden(), true)
  assert.equal(await page.locator('[data-token="--ds-border"] .token-name .ds-badge').count(), 0)
  assert.equal(
    await page.locator('[data-token="--ds-accent"] .token-name .ds-badge').textContent(),
    'opcional'
  )
  const background = page.locator('[data-token="--ds-background"]')
  const lightValue = await background.locator('td:nth-child(5) code').textContent()
  const darkValue = await background.locator('td:nth-child(6) code').textContent()
  const lightHex = await background.locator('[data-hex][data-theme="light"]').textContent()
  const darkHex = await background.locator('[data-hex][data-theme="dark"]').textContent()
  assert.notEqual(lightValue, darkValue)
  assert.notEqual(lightHex, darkHex)
  await page.locator('#filtro-tema').selectOption('dark')
  for (const [format, expected] of [
    ['oklch', darkValue],
    ['hex', darkHex],
    ['json', JSON.stringify({ background: darkValue }, null, 2)]
  ]) {
    await page.locator('#copiar-formato').selectOption(format)
    await background.getByRole('button').click()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expected)
  }
  assert.equal(await page.locator('#aviso-breve').textContent(), 'Copiado: --ds-background')
  await page.locator('#filtro-tema').selectOption('light')
  await page.locator('#copiar-formato').selectOption('tailwind')
  await page.locator('[data-copy-token="--ds-border"]').click()
  await page.waitForFunction(
    () => document.querySelector('#aviso-breve')?.textContent === 'Copiado: --ds-border'
  )
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'border')
  assert.equal(
    await page
      .locator('[data-copy-token="--ds-border"]')
      .evaluate(el => el.classList.contains('is-copied')),
    true
  )
  assert.equal(await page.locator('[data-copy-token="--ds-border"]').textContent(), 'Copiado')

  await page.locator('#medida-cuerpo').focus()
  await page.keyboard.press('ArrowRight')
  assert.match(await page.locator('output[for="medida-cuerpo"]').textContent(), /^\d+ caracteres$/)
  await page.locator('#escala-tipo').fill('125')
  assert.match(await page.locator('output[for="escala-tipo"]').textContent(), /^125% · \d+ px$/)
  await page.locator('#ancho-rejilla').fill('370')
  assert.equal(await page.locator('#ancho-rejilla-valor').textContent(), '360 px')

  await page.locator('#lente').selectOption('motion')
  assert.equal(await page.locator('html').getAttribute('data-lens'), 'motion')
  assert.equal(
    await page
      .locator('.ds-spinner')
      .first()
      .evaluate(el => getComputedStyle(el).animationName),
    'none'
  )
  assert.equal(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--ds-duration-fast').trim()
    ),
    '0.01ms'
  )
  await page.locator('#reproducir-movimiento').click()
  const motionSeconds = await page.locator('.motion-fast').evaluate(el => {
    const value = getComputedStyle(el).transitionDuration
    return value.endsWith('ms') ? parseFloat(value) / 1000 : parseFloat(value)
  })
  assert(
    motionSeconds > 0 && motionSeconds <= 0.001,
    'La lente de movimiento no acorta la transición: ' + motionSeconds
  )
  await page.locator('#movimiento-reducido').check()
  await page.locator('#reproducir-movimiento').click()
  assert.equal(
    await page.locator('#muestra-movimiento').evaluate(el => el.classList.contains('is-reduced')),
    true
  )
  await page.locator('#lente').selectOption('normal')
  assert.equal(await page.locator('html').getAttribute('data-lens'), null)

  assert.equal(
    await page
      .locator('.ds-spinner')
      .first()
      .evaluate(el => getComputedStyle(el).animationName),
    'ds-spin'
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(site.url + '/')
  assert.equal(
    await page.locator('.hero--lead').evaluate(el => getComputedStyle(el).animationName),
    'none'
  )
  await page.goto(site.url + '/fundamentos.html')
  assert.equal(
    await page
      .locator('.ds-spinner')
      .first()
      .evaluate(el => getComputedStyle(el).animationName),
    'none'
  )
  await page.goto(site.url + '/fundamentos.html#color')
  const landed = await page.locator('#color').evaluate(el => el.getBoundingClientRect().top)
  const stickyTop = await cssPx('--docs-sticky-top')
  assert(
    landed + 1 >= stickyTop - 1,
    'El ancla #color queda bajo el cromo: ' + landed + ' < ' + stickyTop
  )
  assert.equal(await page.evaluate(() => document.activeElement.closest('section')?.id), 'color')
  assert.equal(
    await page.locator('#color h2').evaluate(el => el.classList.contains('is-landed')),
    true
  )

  await page.goto(site.url + '/componentes.html')
  const pieceControls = await page.locator('[data-piece-control]').evaluateAll(nodes =>
    nodes.map(node => ({
      id: node.dataset.pieceId,
      control: node.dataset.pieceControl,
      options: [...node.options].map(option => option.value)
    }))
  )
  for (const control of pieceControls) {
    for (const value of control.options) {
      await page
        .locator(`[data-piece-id="${control.id}"][data-piece-control="${control.control}"]`)
        .selectOption(value)
      const matches = await page.evaluate(id => {
        const values = { variant: '', size: '', state: '' }
        const defaults = { variant: '', size: '', state: '' }
        document.querySelectorAll(`[data-piece-id="${id}"]`).forEach(node => {
          const key = node.dataset.pieceControl
          if (!(key in values)) return
          values[key] = node.value
          defaults[key] = node.options[0]?.value || ''
        })
        const custom = VisualManualCatalog.pieceIsCustom(values, defaults)
        const frame = document.querySelector(
          `[data-piece-preview="${id}"] .preview-frame[data-theme="light"]`
        )
        const host = frame.querySelector('[data-piece-live]')
        const catalog = [...frame.children].filter(
          child => !child.classList.contains('preview-theme') && child !== host
        )
        if (!custom) return catalog.some(child => !child.hidden) && (!host || host.hidden)
        const expected = VisualManualCatalog.pieceHtml(
          id,
          values.variant,
          values.size,
          values.state
        )
        const probe = document.createElement('div')
        probe.innerHTML = expected
        return (
          Boolean(host) &&
          !host.hidden &&
          host.innerHTML === probe.innerHTML &&
          catalog.every(child => child.hidden)
        )
      }, control.id)
      assert.equal(matches, true, control.id + ' ' + control.control + '=' + value)
    }
  }
  /**
   *
   * @param id
   * @param name
   */
  const control = (id, name) =>
    page.locator(`[data-piece-id="${id}"][data-piece-control="${name}"]`)
  await control('eleccion', 'state').selectOption('')
  await control('eleccion', 'variant').selectOption('slider')
  const slider = page.getByRole('slider', { name: 'Brillo', exact: true })
  await slider.focus()
  await press('ArrowRight')
  assert.equal(await slider.inputValue(), '61')
  assert.equal(await page.locator('output[for="brillo-vivo"]').textContent(), '61%')
  await control('eleccion', 'state').selectOption('disabled')
  assert(await slider.isDisabled())
  await control('confirmar', 'variant').selectOption('sheet')
  const sheetOpener = page.getByRole('button', { name: 'Abrir cajón', exact: true })
  await sheetOpener.focus()
  await press('Enter')
  const sheet = page.getByRole('dialog', { name: 'Detalle' })
  assert(await sheet.isVisible())
  assert(
    await sheet.evaluate(el => {
      const bounds = el.getBoundingClientRect()
      return Math.abs(bounds.right - innerWidth) <= 1 && Math.abs(bounds.height - innerHeight) <= 1
    })
  )
  await press('Escape')
  assert(await sheetOpener.evaluate(el => el === document.activeElement))
  const toastOpener = page.getByRole('button', { name: 'Mostrar aviso', exact: true })
  await toastOpener.focus()
  await press('Enter')
  assert(await page.locator('#aviso').isVisible())
  await page.locator('#cerrar-aviso').focus()
  await press('Enter')
  assert(await page.locator('#aviso').isHidden())
  assert(await toastOpener.evaluate(el => el === document.activeElement))

  const tablists = await page.locator("article.piece > .ds-tabs > [role='tablist']").count()
  assert.equal(tablists, 15)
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
    assert.equal(await page.locator('#' + id + '-panel-html').isVisible(), true)
    assert.equal(await page.locator('#' + id + '-panel-vista').isHidden(), true)
    await page.locator('#' + id + '-vista').click()
    assert.equal(await page.locator('#' + id + '-panel-vista').isVisible(), true)
  }
  const closedDetails = page.locator('#revelar-panel-vista .state-grid details').first()
  await closedDetails.locator('summary').focus()
  await page.keyboard.press('Enter')
  assert.equal(await closedDetails.evaluate(el => el.open), true)

  await page.goto(site.url + '/componentes.html')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForFunction(() => !document.querySelector('.rail a[aria-current="location"]'))
  assert.equal(
    await page.locator('.rail a[href="componentes.html"]').getAttribute('aria-current'),
    'page'
  )
  assert.equal(
    await backgroundAlpha(page.locator('.piece-copy h2').first()),
    1,
    'El título de pieza deja ver el texto'
  )
  await page.evaluate(() => document.getElementById('revelar').scrollIntoView())
  await page.waitForFunction(
    () =>
      document.querySelector('.rail a[href="#revelar"]')?.getAttribute('aria-current') ===
      'location'
  )
  assert.equal(await page.locator('.rail a[href="#boton"]').getAttribute('aria-current'), null)
  assert.equal(
    await page.locator('.rail a[href="componentes.html"]').getAttribute('aria-current'),
    'page'
  )
  const railSees = await page.evaluate(() => {
    const rail = document.querySelector('.rail')
    const link = document.querySelector('.rail a[href="#revelar"]')
    const railBox = rail.getBoundingClientRect()
    const box = link.getBoundingClientRect()
    return box.top >= railBox.top - 1 && box.bottom <= railBox.bottom + 1
  })
  assert.equal(railSees, true, 'La sección actual queda fuera del riel')
  const frames = await page
    .locator('[data-piece-preview="boton"] .preview-frame')
    .evaluateAll(nodes =>
      nodes.map(frame => ({
        theme: frame.dataset.theme,
        label: frame.querySelector('.preview-theme')?.textContent || '',
        bg: getComputedStyle(frame).backgroundColor
      }))
    )
  assert.deepEqual(
    frames.map(frame => frame.theme + ':' + frame.label),
    ['light:Claro', 'dark:Oscuro']
  )
  assert.notEqual(frames[0].bg, frames[1].bg, 'La muestra oscura repite el fondo claro')
  await page
    .locator('[data-piece-id="boton"][data-piece-control="variant"]')
    .selectOption('destructive')
  const destructive = await page
    .locator('[data-piece-preview="boton"] [data-piece-live] .ds-button--destructive')
    .evaluateAll(nodes => {
      return nodes.map(node => getComputedStyle(node).backgroundColor)
    })
  assert.equal(destructive.length, 2)
  assert.equal(destructive[0], destructive[1], 'Eliminar cambia entre claro y oscuro')
  assert.equal(await page.locator('[data-piece-preview="boton"] .preview-theme').count(), 2)
  await page.locator('.rail a[href="#campo"]').click()
  await page.waitForFunction(() => document.activeElement?.closest('article')?.id === 'campo')
  const campo = await page.evaluate(() => {
    const el = document.activeElement
    const css = getComputedStyle(el)
    const box = el.getBoundingClientRect()
    return {
      tag: el.tagName,
      piece: el.closest('article')?.id || '',
      landed: el.classList.contains('is-landed'),
      outline: css.outlineStyle,
      width: parseFloat(css.outlineWidth),
      top: box.top,
      anchor: getComputedStyle(el.querySelector('.anchor')).opacity
    }
  })
  assert.equal(campo.tag, 'H2')
  assert.equal(campo.piece, 'campo')
  assert.equal(campo.landed, true)
  assert.notEqual(campo.outline, 'none')
  assert(campo.width >= 2, 'El aterrizaje no muestra anillo')
  assert.equal(campo.anchor, '1')
  const campoSticky = await cssPx('--docs-sticky-top')
  assert(campo.top + 1 >= campoSticky - 1, 'El título Campo queda bajo el cromo: ' + campo.top)
  await page.locator("#campo + p.next a[href='#eleccion']").focus()
  await press('Enter')
  await page.waitForFunction(() => document.activeElement?.closest('article')?.id === 'eleccion')
  assert.equal(await page.evaluate(() => location.hash), '#eleccion')
  await page.keyboard.press('Control+k')
  await page.locator('#buscar').fill('Revelar')
  await page.locator('#buscar-resultados a.is-active').waitFor()
  await press('Enter')
  await page.waitForFunction(() => document.activeElement?.closest('article')?.id === 'revelar')
  assert.equal(await page.locator('#busqueda').evaluate(el => el.open), false)
  assert.equal(await page.evaluate(() => document.activeElement.closest('article')?.id), 'revelar')
  await page.locator('#revelar-html').click()
  const copy = page.locator('#revelar-panel-html .code-block button')
  await copy.click()
  await page.waitForFunction(
    () =>
      document.querySelector('#revelar-panel-html .code-block button')?.textContent === 'Copiado'
  )
  assert.equal(await copy.getAttribute('aria-label'), 'Código copiado')
  assert.equal(await copy.evaluate(el => getComputedStyle(el).fontWeight), '600')

  await page.goto(site.url + '/componentes.html#boton')
  const variant = page.locator('[data-piece-id="boton"][data-piece-control="variant"]')
  const size = page.locator('[data-piece-id="boton"][data-piece-control="size"]')
  const state = page.locator('[data-piece-id="boton"][data-piece-control="state"]')
  const documentedButton = await page.locator('#boton-panel-html code').textContent()
  assert.match(documentedButton, /Cancelar/)
  assert.equal(
    await page.locator('[data-piece-preview="boton"] .preview-frame > .cluster:visible').count(),
    4
  )
  assert.equal(
    await page.locator('#boton-html').evaluate(el => el.classList.contains('is-following')),
    false
  )
  await variant.selectOption('destructive')
  await size.selectOption('sm')
  await state.selectOption('focus')
  const shared = new URL(page.url())
  assert.equal(shared.search, '?pieza=boton&variante=destructive&tamano=sm&estado=focus')
  assert.equal(shared.hash, '#boton')
  assert.equal(
    await page.locator('#boton-muestra').textContent(),
    'Muestra: Eliminar, Pequeño, Foco.'
  )
  assert.equal(await page.locator('#boton-muestra').isVisible(), true)
  assert.equal(await variant.evaluate(el => el.classList.contains('is-custom')), true)
  assert.equal(await size.evaluate(el => el.classList.contains('is-custom')), true)
  assert.equal(
    await state.evaluate(el => getComputedStyle(el).borderTopColor),
    await page.locator('h1').evaluate(el => getComputedStyle(el).color)
  )
  const followedButton = await page.locator('#boton-panel-html code').textContent()
  assert.match(followedButton, /ds-button--destructive/)
  assert.match(followedButton, /ds-button--sm/)
  assert.match(followedButton, /is-focus/)
  assert.equal(followedButton.includes('Cancelar'), false)
  assert.equal(followedButton.includes('\n'), false)
  await page.locator('#boton-html').click()
  const codeFit = await page.locator('#boton-panel-html pre.ds-code').evaluate(el => ({
    client: el.clientWidth,
    scroll: el.scrollWidth
  }))
  assert(
    codeFit.client > 0 && codeFit.scroll <= codeFit.client + 1,
    'El HTML de la muestra se sale del bloque: ' + codeFit.scroll + ' / ' + codeFit.client
  )
  await page.locator('#boton-vista').click()
  assert.equal(
    await page.locator('#boton-html').evaluate(el => el.classList.contains('is-following')),
    true
  )
  assert.match(await page.locator('#boton-html').innerText(), /sigue a la muestra/)
  const followDot = await page.locator('#boton-html').evaluate(el => {
    const mark = getComputedStyle(el, '::after')
    return { content: mark.content, width: parseFloat(mark.width), color: mark.backgroundColor }
  })
  assert.equal(followDot.content, '""')
  assert(followDot.width >= 4, 'La pestaña HTML no marca que sigue a la muestra')
  assert.equal(followDot.color, await page.locator('h1').evaluate(el => getComputedStyle(el).color))
  const liveButtons = await page
    .locator(
      '[data-piece-preview="boton"] [data-piece-live] .ds-button--destructive.ds-button--sm.is-focus'
    )
    .count()
  assert.equal(liveButtons, 2)
  assert.equal(
    await page.locator('[data-piece-preview="boton"] .preview-frame button:visible').count(),
    2
  )
  assert.equal(
    await page
      .locator('[data-piece-preview="boton"] .preview-frame > .cluster')
      .evaluateAll(nodes => {
        return nodes.length === 4 && nodes.every(node => getComputedStyle(node).display === 'none')
      }),
    true
  )
  const specimenAxe = await new AxeBuilder({ page })
    .include('#boton-muestra')
    .include('.piece-toolbar')
    .include('#boton-html')
    .withTags(axeTags)
    .analyze()
  assert.deepEqual(
    specimenAxe.violations.map(item => [item.id, item.nodes.map(node => node.target)]),
    []
  )
  await page.reload()
  assert.equal(await variant.inputValue(), 'destructive')
  assert.equal(await size.inputValue(), 'sm')
  assert.equal(await state.inputValue(), 'focus')
  assert.equal(
    await page
      .locator(
        '[data-piece-preview="boton"] [data-piece-live] .ds-button--destructive.ds-button--sm.is-focus'
      )
      .count(),
    2
  )
  assert.equal(
    await page.locator('#boton-muestra').textContent(),
    'Muestra: Eliminar, Pequeño, Foco.'
  )
  await variant.selectOption('primary')
  await size.selectOption('')
  await state.selectOption('')
  assert.equal(new URL(page.url()).search, '')
  assert.equal(new URL(page.url()).hash, '#boton')
  assert.equal(await page.locator('#boton-muestra').textContent(), '')
  assert.equal(await page.locator('#boton-muestra').isHidden(), true)
  assert.equal(await variant.evaluate(el => el.classList.contains('is-custom')), false)
  assert.equal(
    await page.locator('[data-piece-preview="boton"] .preview-frame > .cluster:visible').count(),
    4
  )
  assert.equal(
    await page.locator('[data-piece-preview="boton"] [data-piece-live]:visible').count(),
    0
  )
  assert.equal(await page.locator('#boton-panel-html code').textContent(), documentedButton)
  assert.equal(
    await page.locator('#boton-html').evaluate(el => el.classList.contains('is-following')),
    false
  )
  assert.equal((await page.locator('#boton-html').innerText()).trim(), 'HTML')

  await page.goto(
    site.url + '/componentes.html?pieza=boton&variante=no-existe&estado=disabled#boton'
  )
  assert.equal(await variant.inputValue(), 'primary')
  assert.equal(await state.inputValue(), 'disabled')
  const cleaned = new URL(page.url())
  assert.equal(cleaned.search, '?pieza=boton&estado=disabled')
  assert.equal(cleaned.hash, '#boton')
  assert.equal(
    await page.locator('#boton-muestra').textContent(),
    'Muestra: Principal, Normal, Desactivado.'
  )
  assert.equal(
    await page.locator('[data-piece-preview="boton"] [data-piece-live] button[disabled]').count(),
    2
  )

  await page.goto(site.url + '/componentes.html#campo')
  await page
    .locator('[data-piece-id="campo"][data-piece-control="variant"]')
    .selectOption('textarea')
  await page.locator('[data-piece-id="campo"][data-piece-control="state"]').selectOption('error')
  assert.equal(new URL(page.url()).search, '?pieza=campo&variante=textarea&estado=error')
  assert.equal(new URL(page.url()).hash, '#campo')
  assert.equal(await page.locator('#campo-muestra').textContent(), 'Muestra: Párrafo, Error.')
  assert.equal(
    await page
      .locator('[data-piece-preview="campo"] [data-piece-live] textarea[aria-invalid="true"]')
      .count(),
    2
  )
  assert.match(
    await page.locator('#campo-panel-html code').textContent(),
    /<label class="ds-field">\n {2}<span>Nota<\/span>/
  )
  assert.equal(
    await page.locator('#campo-html').evaluate(el => el.classList.contains('is-following')),
    true
  )

  console.log('Browser tests OK')
} finally {
  await context.close()
  await browser.close()
  await site.close()
}

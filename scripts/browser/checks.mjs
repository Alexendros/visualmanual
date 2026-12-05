// Comprobaciones nombradas del runner de check-browser.
// Cada función recibe un contexto (ctx) con page, site, version, browser y helpers.
import assert from 'node:assert/strict'

export async function checkAutomaticViolet(ctx) {
  const { page, site } = ctx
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

export async function checkIsolatedControls(ctx) {
  const { page, site, press, assertClean } = ctx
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

export async function checkVersionedStarter(ctx) {
  const { page, site, version, axeClean } = ctx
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

export async function checkNested404(ctx) {
  const { page, site, axeClean } = ctx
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

export async function checkReleaseContent(ctx) {
  const { page, site, browser, assertClean } = ctx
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

export async function checkRailStability(ctx) {
  const { page, site } = ctx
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

export async function checkPrint(ctx) {
  const { page, site } = ctx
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

export async function checkRedirects(ctx) {
  const { site, version } = ctx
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

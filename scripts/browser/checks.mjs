// Comprobaciones nombradas del runner de check-browser.
// Cada función recibe un contexto (ctx) con page, site, version, browser y helpers.
import assert from 'node:assert/strict'
import { cp, mkdtempDisposable, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from '../serve.mjs'
import { axeViolations } from './browser-utils.mjs'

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
  for (const selector of [
    '.ds-tabs [role="tab"].is-focus',
    '.ds-details summary.is-focus',
    '.ds-breadcrumbs a.is-focus',
    '.ds-pagination a.is-focus',
    '.ds-card a.is-focus',
    '.ds-alert a.is-focus'
  ]) {
    assert(
      await page.locator(selector).evaluate(el => {
        const style = getComputedStyle(el)
        return (
          style.outlineStyle === 'solid' &&
          parseFloat(style.outlineWidth) === 2 &&
          parseFloat(style.outlineOffset) === 2
        )
      }),
      'Falta el anillo .is-focus en ' + selector
    )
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

export async function checkComponentContracts({ browser, site }) {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 } })
  try {
    const response = await page.request.get(site.url + '/content/manifest.json')
    assert.equal(response.status(), 200)
    const { piezas, contratos } = await response.json()
    assert.equal(piezas.flatMap(piece => piece.clases).length, 32)
    assert(contratos.some(unit => unit.cssClass === 'ds-starter'))
    assert.equal(new Set(contratos.map(unit => unit.cssClass)).size, contratos.length)
    await page.goto(site.url + '/componentes.html')
    for (const piece of piezas) {
      await page.locator(`article#${piece.id}`).waitFor()
    }
    for (const unit of contratos) {
      const panel = page.locator(`article#${unit.group} details#contrato-${unit.id}`)
      const summary = panel.locator('summary')
      assert.match(await summary.textContent(), new RegExp(unit.cssClass))
      await summary.press('Enter')
      assert.equal(await panel.getAttribute('open'), '')
      assert.equal(
        await panel.locator('[data-contract-maturity]').getAttribute('data-contract-maturity'),
        unit.technicalMaturity
      )
      assert.equal(
        await panel
          .locator('[data-contract-compatibility]')
          .getAttribute('data-contract-compatibility'),
        unit.compatPolicy
      )
      if (unit.evidence) {
        const evidence = panel.locator('[data-contract-evidence]')
        assert.equal(await evidence.locator('time').getAttribute('datetime'), unit.evidence.date)
        assert((await evidence.textContent()).includes(unit.evidence.scope))
        assert.deepEqual(await evidence.locator('code').allTextContents(), unit.tests)
      }
      const adoptions = panel.locator('[data-contract-adoptions]')
      if (unit.adoptions.length) {
        const dates = await adoptions
          .locator('time')
          .evaluateAll(times => times.map(time => time.getAttribute('datetime')))
        assert.deepEqual(
          dates,
          unit.adoptions.map(adoption => adoption.date)
        )
        for (const [position, adoption] of unit.adoptions.entries()) {
          const item = adoptions.locator('li').nth(position)
          assert(
            (await item.textContent()).includes(
              `${adoption.product}, ${adoption.screen}, v${adoption.version}`
            )
          )
          assert((await item.locator('a').getAttribute('href')).endsWith('/' + adoption.evidence))
        }
      } else {
        assert.equal(await adoptions.textContent(), 'Sin adopciones registradas.')
      }
      assert.equal(await panel.locator('pre code').textContent(), unit.example)
      const expectedClass = await panel.locator('pre code').evaluate((code, cssClass) => {
        const example = new DOMParser().parseFromString(code.textContent, 'text/html')
        return Boolean(example.querySelector('.' + cssClass))
      }, unit.cssClass)
      assert(expectedClass, unit.id + ': ejemplo sin elemento para su clase')
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        320,
        unit.id + ': ficha abierta con desborde'
      )
      await summary.press('Enter')
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  } finally {
    await page.close()
  }
}

export async function checkContractSearch({ browser, site }) {
  const page = await browser.newPage()
  const cases = [
    ['.ds-switch', 'switch'],
    ['interruptor', 'switch'],
    ['slider', 'slider'],
    ['boton', 'button'],
    ['información contextual', 'popover'],
    ['pestañas', 'tabs']
  ]
  try {
    for (const route of [
      '/',
      '/fundamentos.html',
      '/componentes.html',
      '/patrones.html',
      '/uso.html'
    ]) {
      await page.goto(site.url + route)
      await page.locator('#abrir-busqueda').click()
      for (const [query, id] of cases) {
        await page.locator('#buscar').fill(query)
        const links = await page
          .locator('#buscar-resultados a')
          .evaluateAll(nodes => nodes.map(node => node.href))
        assert.equal(new Set(links).size, links.length, query + ' duplicado en ' + route)
        assert.equal(
          links[0],
          site.url + '/componentes.html#contrato-' + id,
          query + ' en ' + route
        )
      }
      await page.keyboard.press('Enter')
      await page.waitForURL('**/componentes.html#contrato-tabs')
      await page.locator('#contrato-tabs[open]').waitFor()
    }
    await page.goto(site.url + '/uso.html')
    await page.locator('#abrir-busqueda').click()
    await page.locator('#buscar').fill('--ds-space-4')
    await page.keyboard.press('Enter')
    await page.waitForURL('**/fundamentos.html#token--ds-space-4')
    assert.equal(
      await page.locator('#token--ds-space-4').getAttribute('data-token'),
      '--ds-space-4'
    )
    await page.goto(site.url + '/')
    await page.locator('#abrir-busqueda').click()
    await page.locator('#buscar').fill('Confirmar borrado')
    await page.keyboard.press('Enter')
    await page.waitForURL('**/patrones.html#confirmar-borrado')
    await page.locator('a[href="componentes.html#contrato-dialog"]').click()
    await page.waitForURL('**/componentes.html#contrato-dialog')
    await page.locator('#contrato-dialog[open]').waitFor()
  } finally {
    await page.close()
  }
}

export async function checkCopiedRecipes({ browser, site, fixture, version }) {
  const page = await browser.newPage()
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await using directory = await mkdtempDisposable(join(tmpdir(), 'visualmanual-recipes-'))
  await cp(join(fixture, version), directory.path, { recursive: true })
  const consumer = await serve(directory.path, { config: { headers: [] } })
  try {
    await page.goto(site.url + '/componentes.html')
    const copied = async id => {
      await page.locator('#' + id + '-html').click()
      const panel = page.locator('#' + id + '-panel-html')
      const expected = await panel.locator('code').textContent()
      await panel.getByRole('button', { name: 'Copiar código' }).click()
      const markup = await page.evaluate(() => navigator.clipboard.readText())
      assert.equal(markup, expected)
      return markup
    }
    await page.locator('[data-piece-id="ficha"][data-piece-control="variant"]').selectOption('tabs')
    const tabs = await copied('ficha')
    await page.locator('[data-piece-id="boton"][data-piece-control="state"]').selectOption('busy')
    const busy = await copied('boton')
    const dialog = await copied('confirmar')
    await page.locator('#confirmar-vista').click()
    await page
      .locator('[data-piece-id="confirmar"][data-piece-control="variant"]')
      .selectOption('sheet')
    const drawer = await copied('confirmar')
    const toast = await copied('aviso-corto')
    await writeFile(
      join(directory.path, 'recipes.html'),
      `<!doctype html>
<html lang="es"><meta charset="utf-8"><title>Recetas aisladas</title>
<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css">
<body class="ds-starter"><main><h1>Recetas aisladas</h1>
${tabs}${tabs}${busy}${dialog}${drawer}${toast}</main></body></html>`
    )
    await page.goto(consumer.url + '/recipes.html')
    const groups = page.getByRole('tablist')
    assert.equal(await groups.count(), 2)
    const first = groups.nth(0)
    const second = groups.nth(1)
    await first.getByRole('tab', { name: 'Lista' }).press('ArrowRight')
    assert.equal(
      await first.getByRole('tab', { name: 'Detalle' }).getAttribute('aria-selected'),
      'true'
    )
    assert.equal(
      await second.getByRole('tab', { name: 'Lista' }).getAttribute('aria-selected'),
      'true'
    )
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'tabpanel')
    const ids = await page.locator('[id]').evaluateAll(nodes => nodes.map(node => node.id))
    assert.equal(new Set(ids).size, ids.length)

    const submit = page.getByRole('button', { name: 'Guardando…' })
    assert(await submit.isDisabled())
    assert.equal(await submit.getAttribute('aria-busy'), 'true')
    assert.equal(await submit.locator('.ds-spinner').count(), 1)
    for (const [label, name] of [
      ['diálogo', 'Eliminar registro'],
      ['cajón', 'Detalle']
    ]) {
      const opener = page.getByRole('button', { name: 'Abrir ' + label })
      await opener.press('Enter')
      const modal = page.getByRole('dialog', { name })
      await modal.waitFor()
      assert.equal(await modal.getAttribute('aria-modal'), 'true')
      assert(await modal.evaluate(node => node.contains(document.activeElement)))
      await page.keyboard.press('Escape')
      await modal.waitFor({ state: 'hidden' })
      assert(await opener.evaluate(node => node === document.activeElement))
    }

    await page.getByRole('button', { name: 'Abrir diálogo' }).press('Enter')
    const keepsFocus = await page.evaluate(async () => {
      const dialog = document.querySelector('dialog[open]')
      const other = [...document.querySelectorAll('[data-vm-open]')].find(
        button => button.textContent.trim() === 'Abrir cajón'
      )
      const closed = new Promise(resolve =>
        dialog.addEventListener('close', resolve, { once: true })
      )
      dialog.close()
      other.focus()
      await closed
      return document.activeElement === other
    })
    assert(keepsFocus, 'Cerrar un diálogo no debe recuperar el foco si ya se movió a otro control')

    await page.clock.install()
    const show = page.getByRole('button', { name: 'Mostrar aviso' })
    await show.press('Enter')
    const close = page.getByRole('button', { name: 'Cerrar' })
    await close.focus()
    await page.clock.fastForward(6100)
    assert(await close.isVisible())
    await close.press('Enter')
    assert(await show.evaluate(node => node === document.activeElement))
    assert(await close.isHidden())
  } finally {
    await page.close()
    await consumer.close()
  }
}

export async function checkVersionedStarter(ctx) {
  const { browser, fixture, version } = ctx
  await using directory = await mkdtempDisposable(join(tmpdir(), 'visualmanual-consumer-'))
  await cp(join(fixture, version), directory.path, { recursive: true })
  const consumer = await serve(directory.path, { config: { headers: [] } })
  try {
    for (const javaScriptEnabled of [true, false]) {
      const context = await browser.newContext({ javaScriptEnabled, reducedMotion: 'reduce' })
      try {
        const page = await context.newPage()
        const failures = []
        page.on('pageerror', error => failures.push(error.message))
        page.on('requestfailed', request => failures.push(request.url()))
        page.on('response', response => {
          if (response.status() >= 400) failures.push(response.url())
        })
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme })
          assert.equal((await page.goto(consumer.url + '/starter.html')).status(), 200)
          const lightness = () =>
            page
              .locator('body')
              .evaluate(element =>
                parseFloat(getComputedStyle(element).backgroundColor.match(/^oklch\(([\d.]+)/)[1])
              )
          const systemLightness = await lightness()
          assert.equal(systemLightness > 0.5, colorScheme === 'light')
          const controls = page.getByRole('group', { name: 'Tema', includeHidden: true })
          assert.equal(await controls.isVisible(), javaScriptEnabled)

          if (javaScriptEnabled) {
            for (const [label, expected] of [
              ['Oscuro', false],
              ['Claro', true],
              ['Sistema', colorScheme === 'light']
            ]) {
              const button = controls.getByRole('button', { name: label })
              await button.press('Enter')
              assert.equal(await button.getAttribute('aria-pressed'), 'true')
              assert.equal(await controls.locator('[aria-pressed="true"]').count(), 1)
              assert.equal((await lightness()) > 0.5, expected)
            }
            assert.deepEqual(await axeViolations(page), [])
          }

          await page.getByRole('textbox', { name: 'Origen' }).fill('Ejemplo')
          assert.equal(await page.getByRole('textbox', { name: 'Origen' }).inputValue(), 'Ejemplo')
          assert(
            await page
              .getByRole('region', { name: 'Datos de ejemplo' })
              .evaluate(element => parseFloat(getComputedStyle(element).borderTopWidth) > 0)
          )
          const icon = page.locator('svg use')
          assert(await icon.evaluate(element => element.getBBox().width > 0))
          const links = await page
            .locator('a[href], link[href], script[src], use[href]')
            .evaluateAll(nodes =>
              nodes.map(
                node =>
                  new URL(node.getAttribute('href') || node.getAttribute('src'), document.baseURI)
                    .href
              )
            )
          for (const link of links) {
            assert.equal(new URL(link).origin, consumer.url)
            assert.equal((await context.request.get(link)).status(), 200, link)
          }
          assert.deepEqual(failures, [])
        }
      } finally {
        await context.close()
      }
    }
  } finally {
    await consumer.close()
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
  const { page, site, version, browser, assertClean } = ctx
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
  assert.equal(await heroNext.getAttribute('href'), '#manifiesto')
  assert.match(await heroNext.textContent(), /Siguiente en esta página: Manifiesto/)
  const manifiestoNext = page.locator('section#manifiesto p.next a[rel="next"]')
  assert.equal(await manifiestoNext.getAttribute('href'), '#principios')
  assert.match(await manifiestoNext.textContent(), /Siguiente en esta página: Principios/)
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
      version,
      'Insignia de versión en ' + path
    )
    assert.equal(
      await page.locator('.site-foot a[href*="uso.html#v"]').textContent(),
      version,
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
  const inputHeight = await compact
    .getByRole('textbox', { name: 'Origen del formulario' })
    .evaluate(element => element.getBoundingClientRect().height)
  assert(
    Math.abs(inputHeight - 36) <= 1,
    'La tabla compacta altera el tamaño del campo: ' + inputHeight
  )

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

async function measureRailInPage(page, includeScroll = false) {
  return page.evaluate(scrollChecks => {
    const rail = document.querySelector('.rail')
    const menu = document.querySelector('.rail-menu')
    const header = document.querySelector('.docs-header')
    const footer = document.querySelector('.site-foot')
    const main = document.querySelector('.column') || document.querySelector('main')
    const railBox = rail.getBoundingClientRect()
    const menuBox = menu.getBoundingClientRect()
    const headerBox = header.getBoundingClientRect()
    const footerBox = footer.getBoundingClientRect()
    const mainBox = main.getBoundingClientRect()
    const headerVar = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--docs-header-height')
    )
    const x = railBox.left + Math.min(24, Math.max(8, railBox.width / 2))
    const nearHeaderY = Math.min(Math.max(0, headerBox.bottom + 2), window.innerHeight - 1)
    const nearFooterY = Math.min(Math.max(0, footerBox.bottom - 2), window.innerHeight - 1)
    const nearHeader = document.elementFromPoint(x, nearHeaderY)
    const nearFooter = document.elementFromPoint(x, nearFooterY)
    const inRail = node => !!(node && (node.closest?.('.rail') || node.classList?.contains('rail')))
    const out = {
      railTop: railBox.top,
      railBottom: railBox.bottom,
      railRight: railBox.right,
      railBorder: getComputedStyle(rail).borderRightWidth,
      menuTop: menuBox.top,
      menuBottom: menuBox.bottom,
      headerBottom: headerBox.bottom,
      headerHeight: headerBox.height,
      headerVar,
      footerTop: footerBox.top,
      footerBottom: footerBox.bottom,
      footerLeft: footerBox.left,
      mainLeft: mainBox.left,
      bodyBottom: document.body.getBoundingClientRect().bottom,
      paint: {
        nearHeader: inRail(nearHeader),
        nearFooter: inRail(nearFooter),
        nearHeaderTag: nearHeader?.tagName || null,
        nearFooterTag: nearFooter?.tagName || null
      },
      menuScrollHeight: menu.scrollHeight,
      menuClientHeight: menu.clientHeight,
      menuScrollTop: menu.scrollTop,
      viewportHeight: window.innerHeight
    }
    if (scrollChecks) {
      const active = menu.querySelector('a[aria-current="location"]')
      const last =
        menu.querySelector('.rail-links a:last-of-type') || menu.querySelector('a:last-of-type')
      out.activeVisible = false
      if (active) {
        const box = active.getBoundingClientRect()
        out.activeVisible = box.top >= menuBox.top - 1 && box.bottom <= menuBox.bottom + 1
      }
      if (last) {
        menu.scrollTop = menu.scrollHeight
        const lastBox = last.getBoundingClientRect()
        const midX = lastBox.left + lastBox.width / 2
        const midY = lastBox.top + lastBox.height / 2
        const hit = document.elementFromPoint(midX, midY)
        out.lastReachable = !!(
          hit &&
          (hit === last || last.contains(hit) || hit.closest?.('a') === last)
        )
        out.lastBox = { top: lastBox.top, bottom: lastBox.bottom }
      }
    }
    return out
  }, includeScroll)
}

export async function checkRailStability(ctx) {
  const { page, site, browser } = ctx
  const pages = ['/', '/fundamentos.html', '/componentes.html', '/patrones.html', '/uso.html']
  const widths = [960, 1280, 1440]

  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 })
    for (const path of pages) {
      await page.goto(site.url + path)
      await page.evaluate(() => document.fonts.ready)

      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(100)
      const atTop = await measureRailInPage(page, false)
      assert(
        Math.abs(atTop.railBottom - atTop.footerBottom) <= 1,
        `Columna no llega al pie (scroll 0, ${width}px, ${path}): ` + JSON.stringify(atTop)
      )
      assert(
        Math.abs(atTop.railTop - atTop.headerBottom) <= 1,
        `Hueco bajo cabecera (scroll 0, ${width}px, ${path}): ` + JSON.stringify(atTop)
      )
      assert.equal(
        atTop.railBorder,
        '1px',
        `Falta borde derecho (${width}px, ${path}): ` + JSON.stringify(atTop)
      )
      assert(
        atTop.railRight <= atTop.mainLeft + 1,
        `Columna solapa main (${width}px, ${path}): ` + JSON.stringify(atTop)
      )
      assert(
        atTop.railRight <= atTop.footerLeft + 1,
        `Columna solapa pie (${width}px, ${path}): ` + JSON.stringify(atTop)
      )
      assert(
        Math.abs(atTop.headerHeight - atTop.headerVar) <= 1,
        `Cabecera desincronizada (${width}px, ${path}): ` + JSON.stringify(atTop)
      )
      assert(
        atTop.paint.nearHeader && atTop.paint.nearFooter,
        `Hueco de pintura (${width}px, ${path}): ` + JSON.stringify(atTop.paint)
      )

      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await page.waitForTimeout(200)
      if (path === '/componentes.html') {
        await page.waitForFunction(
          () => !!document.querySelector('.rail-menu a[aria-current="location"]')
        )
      }
      const atEnd = await measureRailInPage(page, path === '/componentes.html')
      assert(
        Math.abs(atEnd.railBottom - atEnd.footerBottom) <= 1,
        `Columna no cierra con el pie (final, ${width}px, ${path}): ` + JSON.stringify(atEnd)
      )
      assert(
        atEnd.menuTop >= atEnd.headerBottom - 1,
        `Menú bajo cabecera (final, ${width}px, ${path}): ` + JSON.stringify(atEnd)
      )
      assert(
        atEnd.menuBottom <= atEnd.viewportHeight + 1,
        `Menú sale del viewport (final, ${width}px, ${path}): ` + JSON.stringify(atEnd)
      )
      assert(
        atEnd.railRight <= atEnd.mainLeft + 1 && atEnd.railRight <= atEnd.footerLeft + 1,
        `Solape al final (${width}px, ${path}): ` + JSON.stringify(atEnd)
      )
      assert(
        atEnd.paint.nearHeader && atEnd.paint.nearFooter,
        `Hueco de pintura al final (${width}px, ${path}): ` + JSON.stringify(atEnd.paint)
      )
      assert(
        Math.abs(atEnd.footerBottom - atEnd.bodyBottom) <= 1,
        `Pie no cierra la página (${width}px, ${path}): ` + JSON.stringify(atEnd)
      )

      if (path === '/componentes.html') {
        assert(
          atEnd.menuScrollHeight > atEnd.menuClientHeight,
          `Sin scroll interno en .rail-menu (${width}px): ` + JSON.stringify(atEnd)
        )
        assert(atEnd.menuScrollTop > 0, `El menú no acompañó la sección (${width}px)`)
        assert(atEnd.activeVisible, `Enlace activo fuera de .rail-menu (${width}px)`)
        assert(
          atEnd.lastReachable,
          `Último enlace inalcanzable (${width}px): ` + JSON.stringify(atEnd)
        )
        const groupIssues = await page.evaluate(() =>
          [...document.querySelectorAll('.rail-group')].flatMap(el => {
            const issues = []
            const text = el.textContent.trim()
            if (el.scrollWidth > el.clientWidth + 1) issues.push('clip:' + text)
            if (getComputedStyle(el).textTransform !== 'none') issues.push('upper:' + text)
            const range = document.createRange()
            range.selectNodeContents(el)
            if (range.getClientRects().length > 1) issues.push('wrap:' + text)
            return issues
          })
        )
        assert.deepEqual(
          groupIssues,
          [],
          `Etiquetas .rail-group ilegibles (${width}px): ` + groupIssues.join(', ')
        )
      }
    }
  }

  for (const width of [390, 768]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(site.url + '/componentes.html')
    await page.evaluate(() => document.fonts.ready)
    assert.equal(
      await page.locator('.rail-menu').evaluate(el => el.open),
      false,
      `Menú móvil abierto al cargar (${width}px)`
    )
    assert.equal(await page.locator('.rail-sub').first().isVisible(), false)
    await page.locator('.rail-menu > summary').click()
    assert.equal(await page.locator('.rail-sub').first().isVisible(), true)
    await page.locator('.rail-menu > summary').click()
    assert.equal(await page.locator('.rail-menu').evaluate(el => el.open), false)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    )
    assert.equal(overflow, false, `Desborde horizontal en ${width}px`)
  }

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

  const noJs = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' })
  try {
    const noJsPage = await noJs.newPage()
    await noJsPage.setViewportSize({ width: 1280, height: 800 })
    await noJsPage.goto(site.url + '/componentes.html')
    assert.equal(
      await noJsPage.locator('.rail a').first().isVisible(),
      true,
      'Sin JS el índice de escritorio queda oculto'
    )
    await noJsPage.close()
  } finally {
    await noJs.close()
  }

  await page.setViewportSize({ width: 1280, height: 800 })
  console.log(
    'Riel estable OK · continuidad vertical, sticky del menú, último enlace, móvil y sin JS.'
  )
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

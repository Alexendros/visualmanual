// Fixtures sintéticas compartidas por las suites de browser.
// Se escriben sobre un directorio ya preparado con stageSite() de browser-utils.mjs.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export const DUPLICATE_TABS = `<div class="ds-tabs"><div role="tablist" aria-label="Otra vista">
  <button role="tab" class="is-focus" id="tab-lista-dos" aria-controls="lista-dos" aria-selected="true">Lista</button>
  <button role="tab" id="tab-detalle-dos" aria-controls="detalle-dos" aria-selected="false" tabindex="-1">Detalle</button>
</div><div role="tabpanel" id="lista-dos">Lista</div><div role="tabpanel" id="detalle-dos" hidden>Detalle</div></div>`

const STYLESHEETS =
  '<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css">'

const CONSUMER =
  '<!doctype html><html lang="es"><title>Consumo</title><h1>Título</h1><a href="#">Enlace</a><table><tr><td>Dato</td></tr></table><button>Normal</button><button class="ds-button">Guardar</button></html>'

const violet = name => `<!doctype html><html lang="es" data-accent="violet">
<meta charset="utf-8"><title>Acento violeta</title><link rel="stylesheet" href="${name}.css">
<body>Acento violeta</body></html>`

const controles = () => `<!doctype html><html lang="es">
<meta charset="utf-8"><title>Controles</title>
${STYLESHEETS}
<body>
  ${DUPLICATE_TABS}
  <nav class="ds-pagination" aria-label="Páginas"><a class="is-focus" href="#uno">1</a><a href="#dos" aria-current="page">2</a><span aria-current="page">3</span></nav>
  <nav class="ds-breadcrumbs" aria-label="Ruta"><a class="ds-button ds-button--link is-focus" href="/">Inicio</a></nav>
  <details class="ds-details"><summary class="is-focus">Detalles</summary></details>
  <article class="ds-card"><a class="is-focus" href="#muestra">Enlace en tarjeta</a></article>
  <div class="ds-alert"><a class="is-focus" href="#muestra">Enlace en aviso</a></div>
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

/**
 * Escribe las páginas sintéticas de prueba en el directorio indicado.
 * @param {string} fixture - Directorio ya preparado con stageSite()
 */
export async function writeFixtures(fixture) {
  const componentes = await readFile('componentes.html', 'utf8')
  const fundamentos = await readFile('fundamentos.html', 'utf8')
  const tokenCSS = await readFile('tokens.css', 'utf8')

  await writeFile(
    join(fixture, 'duplicado.html'),
    componentes
      .replace('</main>', DUPLICATE_TABS + '</main>')
      .replace('data-open-dialog="dialogo"', 'data-open-dialog="ausente"')
  )
  await writeFile(
    join(fixture, 'consumer.html'),
    CONSUMER.replace('<title>', STYLESHEETS + '<title>')
  )
  await writeFile(join(fixture, 'control.html'), CONSUMER)
  // Activa la rama sRGB en un motor moderno para probar el archivo distribuido.
  await writeFile(
    join(fixture, 'reserva.css'),
    tokenCSS.replaceAll('@supports not (color: oklch(0 0 0))', '@media all')
  )
  await writeFile(
    join(fixture, 'reserva.html'),
    fundamentos.replace(/href="v\d+\.\d+\.\d+\/tokens\.css"/, 'href="reserva.css"')
  )
  for (const name of ['tokens', 'reserva']) {
    await writeFile(join(fixture, `acento-${name}.html`), violet(name))
  }
  await writeFile(join(fixture, 'controles.html'), controles())
}

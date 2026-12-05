// Genera desde sitio.json y piezas.json la navegación lateral de las cinco páginas
// y los enlaces Anterior/Siguiente de las fichas. Una sola fuente, cero copias a mano.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { catalogo, origen, secciones, sitio, version } from './utils/site-data.mjs'

const root = new URL('../', import.meta.url)
/**
 *
 * @param name
 */
const read = name => readFileSync(new URL(name, root), 'utf8')
const { familias, piezas } = catalogo
const sprite = read('icons.svg')
  .trim()
  .replace(
    'style="display:none"',
    'class="icon-sprite" aria-hidden="true" focusable="false" width="0" height="0"'
  )
assert(
  sprite.startsWith('<svg xmlns=') && !sprite.includes('style="display:none"'),
  'Sprite SVG inesperado'
)

/**
 *
 * @param actual
 */
function rail(actual) {
  const enlaces = sitio.paginas.flatMap(pagina => {
    const aqui = pagina.href === actual
    const cabecera = `        <a href="${pagina.href}"${aqui ? ' aria-current="page"' : ''}>${pagina.nombre}</a>`
    const salida = [cabecera]
    let grupo = ''
    for (const s of secciones(pagina)) {
      if (s.grupo && s.grupo !== grupo) {
        salida.push(`        <span class="rail-group">${s.grupo}</span>`)
        grupo = s.grupo
      }
      salida.push(
        `        <a class="rail-sub" href="${aqui ? '' : pagina.href}#${s.id}">${s.nombre}</a>`
      )
    }
    return salida
  })
  return `<nav class="rail" aria-label="Secciones">
      <details class="rail-menu">
        <summary>Secciones</summary>
        <div class="rail-links">
${enlaces.join('\n')}
        </div>
      </details>
    </nav>`
}

// Cadena lineal de lectura: todas las secciones, página tras página.
const cadena = sitio.paginas.flatMap(pagina =>
  secciones(pagina).map(s => ({ ...s, pagina: pagina.href }))
)
/**
 *
 * @param de
 * @param a
 */
const destino = (de, a) => (a.pagina === de ? '' : a.pagina) + '#' + a.id
/**
 *
 * @param href
 */
const paginaDe = href => sitio.paginas.find(pagina => pagina.href === href)
/**
 *
 * @param destino
 */
const primeraSeccion = destino => secciones(paginaDe(destino.pagina))[0]?.id === destino.id
/**
 *
 * @param destino
 */
const ultimaSeccion = destino => {
  const lista = secciones(paginaDe(destino.pagina))
  return lista[lista.length - 1]?.id === destino.id
}
/**
 *
 * @param de
 * @param a
 * @param dir
 */
function destinoVisible(de, a, dir) {
  if (a.pagina !== de && ((dir > 0 && primeraSeccion(a)) || (dir < 0 && ultimaSeccion(a)))) {
    const pagina = paginaDe(a.pagina)
    return { href: pagina.href, nombre: pagina.nombre }
  }
  return { href: destino(de, a), nombre: a.nombre }
}

/**
 *
 * @param texto
 * @param inicio
 * @param fin
 * @param cuerpo
 * @param sangria
 */
function sustituir(texto, inicio, fin, cuerpo, sangria = '    ') {
  /**
   *
   * @param v
   */
  const e = v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const patron = new RegExp(e(inicio) + '[\\s\\S]*?' + e(fin))
  assert(patron.test(texto), 'Falta la marca ' + inicio)
  return texto.replace(patron, () => inicio + '\n' + sangria + cuerpo + '\n' + sangria + fin)
}

const cambios = {}
for (const pagina of sitio.paginas) {
  let html = read(pagina.href)
  html = sustituir(html, '<!-- icons-sprite -->', '<!-- /icons-sprite -->', sprite + '\n', '  ')
  html = sustituir(html, '<!-- rail:start -->', '<!-- rail:end -->', rail(pagina.href))
  if (pagina.href === 'componentes.html') {
    // Enlaces tras cada ficha: se quitan y se regeneran desde la cadena.
    html = html.replace(/(<\/article>)\s*<p class="next">.*?<\/p>/gs, '$1')
    for (const pieza of piezas) {
      const i = cadena.findIndex(c => c.pagina === 'componentes.html' && c.id === pieza.id)
      const antes = cadena[i - 1]
      const despues = cadena[i + 1]
      const antesVisible = destinoVisible('componentes.html', antes, -1)
      const despuesVisible = despues ? destinoVisible('componentes.html', despues, 1) : null
      const par = `<p class="next"><a href="${antesVisible.href}" rel="prev" aria-label="Anterior: ${antesVisible.nombre}">Anterior: ${antesVisible.nombre}</a>${despuesVisible ? ` <span aria-hidden="true">·</span> <a href="${despuesVisible.href}" rel="next" aria-label="Siguiente: ${despuesVisible.nombre}">Siguiente: ${despuesVisible.nombre}</a>` : ''}</p>`
      const abre = html.indexOf(`<article class="piece" id="${pieza.id}"`)
      const cierre = html.indexOf('</article>', abre)
      assert(abre >= 0 && cierre >= 0, `Falta la ficha de ${pieza.id}`)
      const cierra = cierre + '</article>'.length
      html = html.slice(0, cierra) + '\n        ' + par + html.slice(cierra)
    }
  }
  cambios[pagina.href] = html
}

// Enlaces que cruzan páginas.
/**
 *
 * @param pagina
 * @param id
 * @param dir
 */
const vecino = (pagina, id, dir) => {
  const i = cadena.findIndex(c => c.pagina === pagina && c.id === id)
  return cadena[i + dir]
}
/**
 *
 * @param pagina
 * @param id
 * @param dir
 */
function reenlazar(pagina, id, dir) {
  const otro = vecino(pagina, id, dir)
  const etiqueta = dir < 0 ? 'Anterior' : 'Siguiente'
  const patron = new RegExp(`<a href="[^"]*"[^>]*>${etiqueta}: [^<]*</a>`)
  const html = cambios[pagina]
  const abre = html.search(new RegExp(`<(?:section|article)[^>]*id="${id}"`))
  assert(abre >= 0, `No hay sección ${id} en ${pagina}`)
  const resto = html.slice(abre)
  const rel = dir < 0 ? 'rel="prev"' : 'rel="next"'
  const visible = destinoVisible(pagina, otro, dir)
  const aria = `aria-label="${etiqueta}: ${visible.nombre}"`
  const nuevo = resto.replace(
    patron,
    `<a href="${visible.href}" ${rel} ${aria}>${etiqueta}: ${visible.nombre}</a>`
  )
  cambios[pagina] = html.slice(0, abre) + nuevo
}
reenlazar('fundamentos.html', 'movimiento', 1)
reenlazar('patrones.html', 'patrones', -1)
reenlazar('uso.html', 'aplicar', -1)

// Mantiene el formato de datos publicado, derivado del mismo catálogo y menú.
const manifiesto = {
  version,
  sitio: {
    nombre: 'VisualManual',
    descripcion: 'Manual de diseño de la flota de Alexendros',
    url: origen
  },
  familias,
  piezas: piezas.map(pieza => ({
    id: pieza.id,
    nombre: pieza.nombre,
    familia: pieza.familia,
    estado: pieza.estado,
    desde: pieza.desde,
    until: pieza.until ?? null,
    clases: pieza.clases,
    compose: pieza.compose ?? null,
    corto: pieza.corto ?? null
  })),
  nav: sitio.paginas.map(pagina => ({
    page: pagina.href,
    label: pagina.nombre,
    sub: secciones(pagina).map(seccion => ({
      pagina: pagina.href,
      ancla: seccion.id,
      label: seccion.nombre
    }))
  }))
}
/**
 *
 * @param datos
 */
const linea = datos =>
  '{ ' +
  Object.entries(datos)
    .map(
      ([clave, valor]) =>
        JSON.stringify(clave) +
        ': ' +
        (Array.isArray(valor)
          ? '[' + valor.map(elemento => JSON.stringify(elemento)).join(', ') + ']'
          : JSON.stringify(valor))
    )
    .join(', ') +
  ' }'
/**
 *
 * @param entradas
 * @param sangria
 */
const lista = (entradas, sangria) => entradas.map(entrada => sangria + linea(entrada)).join(',\n')
const nav = manifiesto.nav
  .map(
    ({ page, label, sub }) =>
      `    { "page": ${JSON.stringify(page)}, "label": ${JSON.stringify(label)}, "sub": [
${lista(sub, '      ')}
    ]}`
  )
  .join(',\n')
cambios['content/manifest.json'] = `{
  "version": ${JSON.stringify(manifiesto.version)},
  "sitio": ${JSON.stringify(manifiesto.sitio, null, 2).replaceAll('\n', '\n  ')},
  "familias": [
${lista(manifiesto.familias, '    ')}
  ],
  "piezas": [
${lista(manifiesto.piezas, '    ')}
  ],
  "nav": [
${nav}
  ]
}
`

const escribir = process.argv.includes('--write')
for (const [archivo, contenido] of Object.entries(cambios)) {
  if (contenido === read(archivo)) continue
  assert(escribir, `${archivo} desactualizado. Ejecuta make build.`)
  writeFileSync(new URL(archivo, root), contenido)
}

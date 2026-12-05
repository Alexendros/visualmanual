// Genera lo que depende de VERSION y CHANGELOG.md: la sección Cambios, la insignia
// de versión, el pie, theme-color, sitemap.xml, robots.txt y 404.html.
// También comprueba que la versión sea coherente en todo el repositorio.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import color from '../color.js'
import { themes } from './tokens.mjs'
import { origen, sitio, version } from './utils/site-data.mjs'

const root = new URL('../', import.meta.url)
/**
 *
 * @param name
 */
const read = name => readFileSync(new URL(name, root), 'utf8')
const repo = 'https://github.com/Alexendros/visualmanual'
/**
 *
 * @param v
 */
const esc = v => v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
/**
 *
 * @param v
 */
const inline = v => esc(v).replace(/`([^`]+)`/g, '<code>$1</code>')

// 1. CHANGELOG.md → entradas.
const meses = {
  ene: 1,
  feb: 2,
  mar: 3,
  abr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dic: 12
}
const entradas = []
for (const bloque of read('CHANGELOG.md').split(/^## /m).slice(1)) {
  const [titulo, ...resto] = bloque.trim().split('\n')
  const m = titulo.match(/^(\d+\.\d+\.\d+) · (\d{1,2}) (\w{3}) (\d{4})$/)
  const id = m ? 'v' + m[1].replaceAll('.', '-') : titulo.toLowerCase().replaceAll(' ', '-')
  assert(m || titulo === 'Sin publicar', 'Título de CHANGELOG no reconocido: ' + titulo)
  entradas.push({
    titulo,
    id,
    version: m?.[1],
    fecha: m ? `${m[4]}-${String(meses[m[3]]).padStart(2, '0')}-${m[2].padStart(2, '0')}` : null,
    lineas: resto
  })
}
const publicadas = entradas.filter(e => e.version)
assert.equal(
  publicadas[0].version,
  version,
  'VERSION y la primera entrada de CHANGELOG.md difieren'
)
const fechaVigente = publicadas[0].fecha

/**
 *
 * @param entrada
 */
function entradaHtml(entrada) {
  const salida = [
    `          <h3 id="${entrada.id}">${esc(entrada.titulo)}<a class="anchor" href="#${entrada.id}" aria-label="Enlace a ${entrada.titulo}">#</a></h3>`
  ]
  let lista = false
  /**
   *
   */
  const cierra = () => {
    if (lista) {
      salida.push('          </ul>')
      lista = false
    }
  }
  for (const linea of entrada.lineas.map(l => l.trimEnd()).filter(Boolean)) {
    if (linea.startsWith('- ')) {
      if (!lista) {
        salida.push('          <ul>')
        lista = true
      }
      salida.push(`            <li>${inline(linea.slice(2))}</li>`)
    } else {
      cierra()
      const etiqueta = linea.match(/^Etiqueta: (https:\/\/\S+)$/)
      salida.push(
        etiqueta
          ? `          <p><a href="${etiqueta[1]}">Etiqueta v${entrada.version}</a></p>`
          : `          <p>${inline(linea)}</p>`
      )
    }
  }
  cierra()
  return salida.join('\n')
}

// 2. Piezas sueltas.
/**
 *
 * @param tema
 */
const rgb = tema => color.hex(themes[tema]['--ds-background'])
const themeColor = `<meta name="theme-color" content="${rgb('light')}" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="${rgb('dark')}" media="(prefers-color-scheme: dark)">`
/**
 *
 * @param prefijo
 */
const pie = (prefijo = '') => `<footer class="site-foot">
    <div class="footer-grid">
      <section class="footer-brand" aria-label="Marca">
        <h2>Marca</h2>
        <p><strong>VisualManual</strong> <a href="${prefijo}uso.html#${entradas.find(e => e.version === version).id}">v${version}</a> · ${fechaVigente}</p>
        <p>Manual de diseño de la flota de Alexendros.</p>
      </section>
      <nav class="footer-nav" aria-label="Manual">
        <h2>Manual</h2>
        <ul>
          <li><a href="${prefijo}index.html">Empieza</a></li>
          <li><a href="${prefijo}index.html#principios">Principios</a></li>
          <li><a href="${prefijo}fundamentos.html">Fundamentos</a></li>
          <li><a href="${prefijo}componentes.html">Componentes</a></li>
          <li><a href="${prefijo}patrones.html">Patrones</a></li>
          <li><a href="${prefijo}uso.html">Uso</a></li>
        </ul>
      </nav>
      <nav class="footer-nav" aria-label="Recursos">
        <h2>Recursos</h2>
        <ul>
          <li><a href="${repo}">Repositorio</a></li>
          <li><a href="${prefijo}uso.html#cambios">Cambios</a></li>
          <li><a href="${prefijo}tokens.json" download>tokens.json</a></li>
          <li><a href="${prefijo}lista-comprobacion.md">Lista de comprobación</a></li>
        </ul>
      </nav>
      <nav class="footer-nav" aria-label="Legal">
        <h2>Legal</h2>
        <ul>
          <li><a href="${repo}/security/policy">Seguridad</a></li>
          <li><a href="${repo}/blob/main/LICENSE">Licencia MIT</a></li>
          <li><a href="${prefijo}fonts/OFL.txt">Geist, SIL OFL</a></li>
        </ul>
      </nav>
    </div>
  </footer>`

/**
 *
 * @param texto
 * @param inicio
 * @param fin
 * @param cuerpo
 * @param sangria
 */
function sustituir(texto, inicio, fin, cuerpo, sangria = '  ') {
  /**
   *
   * @param v
   */
  const e = v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const patron = new RegExp(e(inicio) + '[\\s\\S]*?' + e(fin))
  assert(patron.test(texto), 'Falta la marca ' + inicio)
  return texto.replace(patron, () => `${inicio}\n${sangria}${cuerpo}\n${sangria}${fin}`)
}

const archivos = {}
for (const pagina of sitio.paginas) {
  let html = read(pagina.href)
  html = sustituir(html, '<!-- tema-color:start -->', '<!-- tema-color:end -->', themeColor)
  html = sustituir(html, '<!-- pie:start -->', '<!-- pie:end -->', pie())
  html = html.replace(
    /(<a class="ds-badge" href="uso\.html#)v[\d-]+(">)v[\d.]+(<\/a>)/,
    `$1v${version.replaceAll('.', '-')}$2v${version}$3`
  )
  if (pagina.href === 'uso.html') {
    html = sustituir(
      html,
      '<!-- cambios:start -->',
      '<!-- cambios:end -->',
      entradas.map(entradaHtml).join('\n').trimStart(),
      '          '
    )
  }
  archivos[pagina.href] = html
}

// 3. Archivos de publicación.
const urls = sitio.paginas.map(
  p =>
    `  <url><loc>${origen}/${p.href === 'index.html' ? '' : p.href}</loc><lastmod>${fechaVigente}</lastmod></url>`
)
archivos['sitemap.xml'] =
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
archivos['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${origen}/sitemap.xml\n`
const caduca = sitio.seguridad.caduca
assert(/^\d{4}-\d{2}-\d{2}T00:00:00Z$/.test(caduca), 'seguridad.caduca debe ser una fecha ISO UTC')

const inicio = read('index.html')
/**
 *
 * @param patron
 * @param nombre
 */
function fragmentoDeInicio(patron, nombre) {
  const fragmento = inicio.match(patron)
  assert(fragmento, `Falta ${nombre} en index.html`)
  return fragmento[0]
}
const script = fragmentoDeInicio(/<script>[\s\S]*?<\/script>/, 'el script de tema')
const selectorTema = fragmentoDeInicio(
  /<div class="segment" role="group" aria-label="Tema">[\s\S]*?<\/div>/,
  'el selector de tema'
)
const avisoTema = fragmentoDeInicio(/<p id="tema-aviso"[^>]*><\/p>/, 'el anuncio de tema')
const scriptsCatalogo = [...inicio.matchAll(/<script src="([^"]+)"><\/script>/g)]
  .map(([, src]) => `  <script src="/${src}"></script>`)
  .join('\n')
archivos['404.html'] = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Página no encontrada · VisualManual</title>
  <meta name="robots" content="noindex">
  <meta name="color-scheme" content="light dark">
  ${themeColor}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  ${script}
  <link rel="stylesheet" href="/tokens.css">
  <link rel="stylesheet" href="/components.css">
  <link rel="stylesheet" href="/docs.css">
</head>
<body>
  <a class="skip" href="#contenido">Saltar al contenido</a>
  <header class="docs-header docs-header--error">
    <a class="mark" href="/">VisualManual</a>
    ${selectorTema.replace(/^ {2}/gm, '')}
  </header>
  ${avisoTema}
  <main class="column" id="contenido">
    <header class="page-lead">
      <h1>No existe esa página</h1>
      <p class="lede">La dirección no lleva a ninguna página de VisualManual. Puede que la sección haya cambiado de sitio.</p>
    </header>
    <ul class="error-links">
${sitio.paginas.map(p => `      <li><a href="/${p.href}">${p.nombre}</a></li>`).join('\n')}
    </ul>
  </main>
  ${pie('/')}
${scriptsCatalogo}
</body>
</html>
`

// 4. Coherencia de versión.
assert(existsSync(new URL(`v${version}/tokens.css`, root)), `Falta la copia inmutable v${version}/`)
const vercel = JSON.parse(read('vercel.json'))
assert(
  vercel.headers.some(h => h.source === `/v${version}/(.*)`),
  `vercel.json no declara caché inmutable para /v${version}/`
)
const readme = read('README.md')
for (const [, otra] of readme.matchAll(/\bv(\d+\.\d+\.\d+)\b/g)) {
  assert.equal(otra, version, `README.md menciona v${otra}, y la versión vigente es v${version}`)
}

if (process.argv.includes('--write')) {
  for (const [nombre, contenido] of Object.entries(archivos))
    writeFileSync(new URL(nombre, root), contenido)
} else {
  for (const [nombre, contenido] of Object.entries(archivos)) {
    const actual = existsSync(new URL(nombre, root)) ? read(nombre) : null
    if (actual !== contenido)
      throw Error(`${nombre} desactualizado. Ejecuta node scripts/render-publicacion.mjs --write`)
  }
}

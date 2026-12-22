import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import parseSelectors from 'postcss-selector-parser'
import { contracts, indexAdoptions, validateContractMaturity } from './component-registry.mjs'
import { accentPairs, pairs } from './pairs.mjs'
import { designPalette } from './render-docs.mjs'
import { serve } from './serve.mjs'
import { roles } from './token-roles.mjs'
import { themes } from './tokens.mjs'
import { piezasDeToken, usoGuia } from './uso-tokens.mjs'
import { PATHS, REGEX, THRESHOLDS } from './utils/constants.mjs'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const pages = PATHS.PAGES
const html = pages.map(read).join('\n')

const stableContract = contracts.find(unit => unit.technicalMaturity === 'stable')
assert(stableContract, 'Falta un contrato estable para verificar la madurez')
const rejectsMaturity = (changes, pattern, register) =>
  assert.throws(
    () => validateContractMaturity({ ...stableContract, ...changes }, register),
    pattern
  )
for (const [changes, pattern] of [
  [{ technicalMaturity: 'publicado' }, /madurez técnica/],
  [{ compatPolicy: 'latest' }, /política de compatibilidad/],
  [{ evidence: undefined }, /fecha de evidencia/],
  [{ evidence: { ...stableContract.evidence, date: '2026-02-29' } }, /fecha de evidencia/],
  [{ evidence: { ...stableContract.evidence, version: 'latest' } }, /versión de evidencia/],
  [{ evidence: { ...stableContract.evidence, version: ['2.0.0'] } }, /versión de evidencia/],
  [{ evidence: { ...stableContract.evidence, scope: ' ' } }, /alcance de evidencia/],
  [{ tests: [] }, /prueba independiente/],
  [{ adoptions: undefined }, /lista de adopciones/]
]) {
  rejectsMaturity(changes, pattern)
}
validateContractMaturity({
  ...stableContract,
  technicalMaturity: 'experimental',
  evidence: undefined
})
rejectsMaturity({ technicalMaturity: 'frozen', evidence: undefined }, /fecha de evidencia/)
const testAdoption = {
  product: 'Consumidor de prueba',
  screen: '/ejecuciones',
  version: '2.0.0',
  date: '2024-02-29',
  exceptions: [],
  evidence: 'ADOPTIONS.md#consumidor-de-prueba'
}
const testRecord = { ...testAdoption, status: 'integrated', contracts: [stableContract.id] }
const testEvidence = '## Consumidor de prueba\n\n<!-- adoption: integrated -->\n'
const contractIds = contracts.map(unit => unit.id)
const testRegister = indexAdoptions([testRecord], contractIds, testEvidence)
const rejectsAdoption = (changes, pattern) =>
  rejectsMaturity({ adoptions: [{ ...testAdoption, ...changes }] }, pattern, testRegister)
validateContractMaturity({ ...stableContract, adoptions: [testAdoption] }, testRegister)
assert.throws(
  () => indexAdoptions([testRecord], contractIds, '## Consumidor de prueba\n\nPiloto local.'),
  /evidencia de adopción integrada/
)
assert.throws(
  () => indexAdoptions([{ ...testRecord, status: 'pilot' }], contractIds, testEvidence),
  /se requiere una adopción integrada/
)
assert.throws(
  () =>
    indexAdoptions(
      [{ ...testRecord, contracts: ['contrato-inexistente'] }],
      contractIds,
      testEvidence
    ),
  /contrato desconocido/
)
const otherContract = contracts.find(unit => unit.id !== stableContract.id)
assert.throws(
  () => validateContractMaturity({ ...otherContract, adoptions: [testAdoption] }, testRegister),
  /distintas del registro integrado/
)
rejectsMaturity({ adoptions: [] }, /distintas del registro integrado/, testRegister)
for (const [changes, pattern] of [
  [{ screen: '' }, /producto o pantalla/],
  [{ version: 'latest' }, /versión de adopción/],
  [{ date: '2026-11-31' }, /fecha de adopción/],
  [{ exceptions: 'Ninguna' }, /excepciones de adopción/],
  [{ product: 'Consumidor inventado' }, /distintas del registro integrado/],
  [{ screen: '/pantalla-inventada' }, /distintas del registro integrado/],
  [{ version: '2.0.1' }, /distintas del registro integrado/],
  [{ date: '2024-03-01' }, /distintas del registro integrado/],
  [{ exceptions: ['Excepción inventada'] }, /distintas del registro integrado/],
  [{ evidence: 'ADOPTIONS.md#sin-registro' }, /distintas del registro integrado/]
]) {
  rejectsAdoption(changes, pattern)
}
assert.throws(
  () =>
    validateContractMaturity(
      { ...stableContract, adoptions: [testAdoption, testAdoption] },
      testRegister
    ),
  /adopción duplicada/
)

const csp = JSON.parse(read('vercel.json')).headers[0].headers.find(
  h => h.key === 'Content-Security-Policy'
).value

function assertThemeScript(name) {
  const page = read(name)
  const scripts = [...page.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
  assert.equal(scripts.length, 1, name + ' debe tener un solo script en línea')
  for (const [, script] of scripts) {
    const hash = createHash('sha256').update(script).digest('base64')
    assert(
      csp
        .split(';')
        .find(d => d.trim().startsWith('script-src '))
        .split(' ')
        .includes("'sha256-" + hash + "'"),
      'Hash CSP desactualizado en ' + name
    )
  }
}
for (const name of pages) {
  assertThemeScript(name)
  const page = read(name)
  for (const href of pages) assert(page.includes(`href="${href}"`), name + ' sin enlace a ' + href)
}
assert.match(read('starter.html'), /<script src="starter-theme\.js" defer><\/script>/)
assertThemeScript('404.html')
assert.match(csp, /(?:^|;)\s*style-src 'self'\s*(?:;|$)/)

const documented = new Set(html.match(REGEX.TOKEN))
const defined = new Set(read('tokens.css').match(REGEX.TOKEN))
for (const name of defined) assert(documented.has(name), 'Token sin documentar: ' + name)

const expected = designPalette()
const frontmatter = read('DESIGN.md').split('\ncolors:\n')[1].split('\ntypography:')[0]
const actual = Object.fromEntries(
  [...frontmatter.matchAll(/^ {2}([\w-]+): ['"]([^'"]+)['"]$/gm)].map(m => m.slice(1))
)
assert.deepEqual(actual, expected, 'La paleta de DESIGN.md difiere de tokens.css')

// Cada rama empieza en una pieza. Un combinador de hermanos necesita otra raíz.
function isScoped(selector) {
  let scoped = false
  for (const node of selector.nodes) {
    if (node.type === 'class' && node.value.startsWith('ds-')) scoped = true
    if (
      node.type === 'pseudo' &&
      [':where', ':is'].includes(node.value) &&
      node.nodes.every(isScoped)
    )
      scoped = true
    if (node.type === 'combinator') {
      if (!scoped) return false
      if (node.value.trim() === '+' || node.value.trim() === '~') scoped = false
    }
  }
  return scoped
}

const textPairs = new Set(
  [...pairs, ...accentPairs]
    .filter(([, , min]) => min >= THRESHOLDS.CONTRAST_TEXT)
    .map(([fg, bg]) => fg + '/' + bg)
)
// Reglas globales deliberadas: la selección de texto es del documento, no de una pieza.
const globalSelectors = new Set(['::selection'])
for (const file of ['components.css', 'docs.css']) {
  const sheet = postcss.parse(read(file))
  sheet.walkRules(rule => {
    if (rule.parent.name === 'keyframes') return
    if (file === 'components.css') {
      const selectors = parseSelectors().astSync(rule.selector)
      selectors.walkIds(id => assert.fail('ID en la biblioteca: ' + id))
      selectors.each(selector =>
        assert(
          globalSelectors.has(selector.toString().trim()) || isScoped(selector),
          'Selector público sin ámbito: ' + selector
        )
      )
    }
    const props = {}
    rule.walkDecls(d => {
      assert(!d.value.includes('oklch('), 'Color literal en ' + rule.selector)
      if (/^(?:(?:padding|margin)(?:-[\w-]+)?|(?:row-|column-)?gap)$/.test(d.prop)) {
        for (const unit of d.value.split(/\s+/)) {
          if (rule.selector === '.ds-sr-only' && d.prop === 'margin' && unit === '-1px') continue
          assert(
            /^(?:0|auto|var\(--ds-space-\d+\))$/.test(unit),
            d.prop + ' fuera de escala en ' + rule.selector
          )
        }
      }
      props[d.prop] = d.value.match(/^var\((--ds-[\w-]+)\)$/)?.[1]
    })
    const bg = props.background || props['background-color']
    if (props.color && bg)
      assert(textPairs.has(props.color + '/' + bg), 'Par de texto sin prueba: ' + rule.selector)
  })
}
// La tarjeta se distingue por su borde: la regla pública debe usarlo, no el filete sutil.
let cardBorder = null
postcss.parse(read('components.css')).walkRules(rule => {
  if (rule.selector !== '.ds-card') return
  rule.walkDecls('border', decl => {
    cardBorder = decl.value
  })
})
assert(
  cardBorder && cardBorder.includes('var(--ds-border)'),
  '.ds-card debe usar var(--ds-border) como borde'
)

// El acento tiene un solo consumidor firma: el botón de acento.
const accentConsumer = /^\.ds-button--accent(?![\w-])/
postcss.parse(read('components.css')).walkDecls(decl => {
  if (!decl.value.includes('var(--ds-accent')) return
  const rule = decl.parent
  assert(
    rule.type === 'rule' && rule.selectors.every(selector => accentConsumer.test(selector.trim())),
    'El acento solo lo consume .ds-button--accent: ' + (rule.selector ?? rule.name)
  )
})
assert(
  read('components.css').includes('.ds-button--accent'),
  'Falta .ds-button--accent, el consumidor firma del acento'
)

// El filete sutil solo separa regiones dentro de una superficie. Cualquier otro
// borde de biblioteca es el borde de control, con ≥3:1 contra su fondo.
const separatorEdge =
  /^(?:pre\.ds-code|\.ds-header|\.ds-details--flat|\.ds-table|\.ds-table th|\.ds-table td|\.ds-tabs \[role="tablist"\])$/
postcss.parse(read('components.css')).walkRules(rule => {
  rule.walkDecls(
    /^border(?:-(?:top|right|bottom|left|block|inline))?(?:-(?:start|end))?(?:-color)?$/,
    decl => {
      if (!decl.value.includes('var(--ds-separator)')) return
      assert(
        rule.selectors.every(selector => separatorEdge.test(selector.replace(/\s+/g, ' ').trim())),
        'El separador no puede ser el único borde de ' + rule.selector
      )
    }
  )
})

// El borde y el foco son las firmas de la hoja: la regla nombrada existe y la guía la enuncia.
const design = read('DESIGN.md')
assert.match(
  design,
  /\*\*The Three-to-One Edge Rule\.\*\*[\s\S]*edges you can see, with no soft shadow and no ghost card/,
  'DESIGN.md no enuncia el borde visible como firma'
)
assert.match(design, /\*\*The Focus Rule\.\*\*/, 'DESIGN.md sin la regla nombrada de foco')
assert.match(
  design,
  /2px ring, offset 2px[\s\S]*no exception/,
  'La regla de foco no enuncia el anillo de 2 px con offset 2 px sin excepciones'
)
assert.match(
  design,
  /forced-colors mode[\s\S]*Highlight/,
  'La regla de foco no documenta el contraste forzado'
)
assert.match(design, /Selection is amber/, 'La regla de foco no incluye la selección ámbar')
assert.match(
  design,
  /\*\*The One Curve Rule\.\*\*/,
  'DESIGN.md sin la regla nombrada de movimiento'
)
assert.match(html, /anillo de foco de 2 px con offset 2 px/, 'La guía no enuncia el anillo de foco')
assert.match(html, /DESIGN\.md#the-focus-rule/, 'La guía no enlaza la regla de foco')
assert.match(html, /DESIGN\.md#the-one-curve-rule/, 'La guía no enlaza la regla de movimiento')

// La clase pública que no aparece en la guía es una clase sin ficha ni muestra.
const publicClasses = new Set()
postcss.parse(read('components.css')).walkRules(rule => {
  if (rule.parent.name === 'keyframes') return
  parseSelectors()
    .astSync(rule.selector)
    .walkClasses(({ value }) => {
      if (value.startsWith('ds-')) publicClasses.add(value)
    })
})
for (const name of publicClasses)
  assert(html.includes(name), 'Clase pública sin ficha ni muestra: ' + name)

// La reserva de --ds-text-xs no puede colarse en una pieza ni en la biblioteca.
for (const [name, rol] of Object.entries(roles)) {
  if (rol.estado !== 'reservado') continue
  assert.equal(piezasDeToken(name).length, 0, 'Token reservado usado por una pieza: ' + name)
  assert(
    !read('components.css').includes('var(' + name + ')'),
    'Token reservado usado por la biblioteca: ' + name
  )
}

assert(!html.includes('Consecuencia:'), 'Queda una frase «Consecuencia:»')
assert(!html.includes('en esta máquina'), 'Queda «en esta máquina»')
assert(!html.includes('sin papel'), 'Queda un token sin papel')
assert(
  html.includes('Reservado. Revisión 2027-05-30.'),
  'Falta la fecha de revisión de --ds-text-xs'
)
assert(html.includes('Alias de --ds-border'), 'Falta el alias documentado de --ds-input')

const manifest = JSON.parse(read('content/manifest.json'))

const piezas = [
  ...read('componentes.html').matchAll(/<article class="piece" id="([^"]+)">([\s\S]*?)<\/article>/g)
]
assert.equal(
  piezas.length,
  manifest.piezas.length,
  'El catálogo debe tener ' + manifest.piezas.length + ' piezas'
)
const huecos = [
  'Por qué',
  'class="decide"',
  'Cuándo',
  'Cuándo no',
  'Alternativa',
  '<h3>Estados</h3>',
  '-panel-html',
  '<h3>Anatomía</h3>',
  '<h3>Tokens</h3>',
  '<h3>Teclado</h3>',
  '<h3>Accesibilidad</h3>'
]
for (const [, id, body] of piezas) {
  assert(body.includes('class="decide"'), id + ' sin .decide')
  let at = -1
  for (const slot of huecos) {
    const next = body.indexOf(slot, at + 1)
    assert(next > at, id + ' no trae ' + slot + ' en orden')
    at = next
  }
  assert(
    /<span class="ds-badge(?: ds-badge--(?:info|warning))?">(estable|beta|retirada)<\/span>/.test(
      body
    ),
    id + ' sin estado de madurez'
  )
  assert(body.includes('aria-label="Copiar código"'), id + ' sin botón de copiar')
  assert(
    body.includes('href="https://github.com/Alexendros/visualmanual/blob/main/DESIGN.md') &&
      body.includes('href="https://github.com/Alexendros/visualmanual/blob/main/PRODUCT.md"'),
    id + ' sin enlace a DESIGN.md o PRODUCT.md'
  )
  assert(/Alternativa[\s\S]*href="#[^"]+"/.test(body), id + ' sin alternativa enlazada')
}
assert(
  !read('patrones.html').includes('No las vuelve a dibujar aquí'),
  'Patrones sigue sin dibujar las piezas'
)
assert(read('patrones.html').includes('id="patron-borrar"'), 'Falta el patrón de confirmar borrado')

// Estados del botón: el contrato y su rejilla comparten el mismo conjunto.
const pieceHtml = read('componentes.html')
// Todo contrato que declara conducta propia entrega el párrafo «Conducta» en su ficha.
for (const unit of contracts.filter(unit => unit.js)) {
  const bloque =
    pieceHtml.match(new RegExp(`<details id="contrato-${unit.id}"[\\s\\S]*?</details>`))?.[0] ?? ''
  assert(bloque, 'Falta el contrato ' + unit.id)
  assert(bloque.includes('data-contract-behavior'), unit.id + ' sin párrafo de conducta')
  assert(bloque.includes('Receta del consumidor'), unit.id + ' no nombra la receta del consumidor')
  assert(bloque.includes('catalog-logic.js'), unit.id + ' no señala catalog-logic.js')
}
const buttonBody =
  pieceHtml.match(/<article class="piece" id="boton">([\s\S]*?)<\/article>/)?.[1] ?? ''
const buttonGrid = buttonBody.match(/<div class="state-grid">([\s\S]*?)<\/div>/)?.[1] ?? ''
const stateAlias = {
  Reposo: 'reposo',
  Puntero: 'puntero',
  Foco: 'foco',
  Desactivado: 'desactivado',
  Guardando: 'ocupado',
  Pulsado: 'pulsado'
}
const gridStates = [...buttonGrid.matchAll(/<figcaption>([^<]+)<\/figcaption>/g)].map(
  ([, label]) => stateAlias[label.trim()] ?? label.trim()
)
const buttonUnit = contracts.find(unit => unit.cssClass === 'ds-button')
assert.deepEqual(
  gridStates.sort(),
  [...buttonUnit.states].sort(),
  'Los estados del botón no coinciden entre registro y rejilla'
)

// Migas: vista previa, pestaña de código y contrato muestran el mismo marcado.
const migasBody =
  pieceHtml.match(/<article class="piece" id="migas">([\s\S]*?)<\/article>/)?.[1] ?? ''
const migasPreview =
  migasBody.match(
    /<div class="preview-frame" data-theme="light">[\s\S]*?(<nav class="ds-breadcrumbs"[\s\S]*?<\/nav>)/
  )?.[1] ?? ''
const migasCode =
  migasBody.match(/id="migas-panel-html"[\s\S]*?<code>([\s\S]*?)<\/code>/)?.[1] ?? ''
const decodeEntities = text =>
  text
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&')
const normalizeMarkup = text => text.replace(/\s+/g, ' ').trim()
assert(migasPreview && migasCode, 'Faltan las migas en la vista previa o en el código')
assert.equal(
  normalizeMarkup(decodeEntities(migasCode)),
  normalizeMarkup(migasPreview),
  'La pestaña de código de migas difiere de la vista previa'
)
const migasUnit = contracts.find(unit => unit.cssClass === 'ds-breadcrumbs')
assert.equal(
  normalizeMarkup(migasUnit.example),
  normalizeMarkup(migasPreview),
  'El contrato de migas difiere de la vista previa'
)

const pres = [...html.matchAll(/<pre class="ds-code" tabindex="0">[\s\S]*?<\/pre>/g)]
assert(pres.length >= 12, 'Faltan bloques de código')
for (const match of pres) {
  const after = html.slice(match.index + match[0].length, match.index + match[0].length + 180)
  assert(after.includes('aria-label="Copiar código"'), 'Bloque sin botón de copiar')
}

const tableNames = new Set(
  [...read('fundamentos.html').matchAll(/data-token="(--ds-[\w-]+)"/g)].map(m => m[1])
)
assert.deepEqual(
  [...tableNames].sort(),
  [...defined].sort(),
  'La tabla de tokens no coincide con tokens.css'
)

const tokenTable =
  read('fundamentos.html').match(/<!-- tokens:start -->([\s\S]*?)<!-- tokens:end -->/)?.[1] || ''
assert(tokenTable.includes('>Relación</th>'), 'Falta la columna Relación')
assert(
  !tokenTable.includes('se calculan al vuelo'),
  'La leyenda de cálculo al vuelo sigue en la tabla'
)
for (const name of defined) {
  const light = themes.light[name]
  if (!light || !(light.startsWith('oklch(') || light.startsWith('var(--ds-'))) continue
  if (!/^oklch\([^/]+\)$/.test(light.trim()) && !/^var\(--ds-[\w-]+\)$/.test(light.trim())) continue
  const row = tokenTable.match(new RegExp(`data-token="${name}"[\\s\\S]*?</tr>`))?.[0]
  assert(row, 'Falta la fila de ' + name)
  const hexes = [...row.matchAll(/data-hex="[^"]+" data-theme="(light|dark)">(#[0-9a-fA-F]+)</g)]
  assert.equal(hexes.length, 2, name + ' sin hex estático de claro y oscuro')
  const alias = light.match(/^var\((--ds-[\w-]+)\)$/)
  if (alias) {
    assert(row.includes('Alias de'), name + ' alias sin columna Relación')
    assert(row.includes(alias[1]), name + ' alias sin destino en Relación')
  }
}

const tokenIndex = JSON.parse(read('tokens.index.json'))
assert.deepEqual(
  Object.keys(tokenIndex.byCssVar).sort(),
  [...defined].sort(),
  'El índice de la exportación no coincide con tokens.css'
)
for (const [cssVar, { semanticPath }] of Object.entries(tokenIndex.byCssVar)) {
  assert.equal(tokenIndex.bySemanticPath[semanticPath], cssVar)
}

const dialogs = [...html.matchAll(/<dialog\b([^>]*)>([\s\S]*?)<\/dialog>/g)]
assert(dialogs.length >= 1, 'No hay diálogos')
for (const [, attrs, body] of dialogs) {
  const id = attrs.match(/\sid="([^"]+)"/)?.[1]
  const label = attrs.match(/aria-labelledby="([^"]+)"/)?.[1]
  assert(id && label, 'Diálogo sin id o sin aria-labelledby')
  assert(body.includes(`id="${label}"`), id + ' no contiene su título')
  assert(html.includes(`data-open-dialog="${id}"`), id + ' no tiene disparador')
}
for (const [, tag] of html.matchAll(/<img\b[^>]*>/g)) assert(/\balt=/.test(tag), 'Imagen sin alt')

function railOf(name) {
  const nav = read(name).match(/<nav class="rail"[\s\S]*?<\/nav>/)[0]
  return nav.replaceAll(' aria-current="page"', '').replaceAll('href="#', `href="${name}#`)
}
const rails = pages.map(railOf)
for (const rail of rails) assert.equal(rail, rails[0], 'Las barras de secciones no coinciden')

const cifras = read('index.html').match(/id="cifras" data-tokens="(\d+)" data-piezas="(\d+)"/)
assert.equal(Number(cifras[1]), defined.size, 'La cifra de tokens no coincide')
assert.equal(Number(cifras[2]), piezas.length, 'La cifra de piezas no coincide')
assert(
  read('index.html').includes(`Incluye ${cifras[1]} tokens, ${cifras[2]} piezas`),
  'El texto de cifras no coincide'
)

const version = read('VERSION').trim()
const versionPath = `/v${version}/`
const stylesheetNames = ['tokens.css', 'components.css']
const sri = JSON.parse(read(`v${version}/sri.json`))
assert.deepEqual(
  Object.keys(sri).sort(),
  [...stylesheetNames].sort(),
  'SRI de las hojas incompleto'
)
const fontNames = readdirSync(new URL('../fonts', import.meta.url)).filter(name =>
  name.endsWith('.woff2')
)
const site = await serve(fileURLToPath(new URL('..', import.meta.url)))
try {
  const paths = [
    ...[...stylesheetNames, 'starter.html', 'sri.json'].map(file => versionPath + file),
    '/starter.html',
    '/ACCESSIBILITY.md',
    '/ADOPTIONS.md',
    '/lista-comprobacion.md',
    '/tokens.json',
    '/tailwind.snippet.js',
    '/og.png',
    '/fonts/OFL.txt',
    '/robots.txt',
    '/sitemap.xml',
    ...fontNames.map(name => versionPath + 'fonts/' + name)
  ]
  assert(read('components.css').includes('.ds-icon'), 'Falta la clase pública .ds-icon')
  assert(html.includes('palabra + icono + color'), 'Falta la regla palabra + icono + color')
  for (const word of ['éxito', 'aviso', 'peligro', 'info']) {
    assert(
      new RegExp(`ds-(?:status|badge|alert)[\\s\\S]{0,120}${word}`, 'i').test(html),
      'Estado sin palabra visible: ' + word
    )
  }
  for (const path of paths) {
    const response = await fetch(site.url + path)
    assert.equal(response.status, 200, path + ' no responde 200')
    const body = await response.arrayBuffer()
    if (path.startsWith(versionPath)) {
      assert.match(response.headers.get('cache-control'), /immutable/)
      assert.equal(response.headers.get('access-control-allow-origin'), '*')
      const file = path.slice(versionPath.length)
      if (stylesheetNames.includes(file)) {
        const hash = createHash('sha384').update(new Uint8Array(body)).digest('base64')
        assert.equal(sri[file], 'sha384-' + hash, path + ' no coincide con su SRI')
      }
    }
  }
} finally {
  await site.close()
}

assert.equal(manifest.version, version, 'manifest.version difiere de VERSION')
// Nav cubre todas las páginas del sitio.
const paginasSitio = [
  'index.html',
  'fundamentos.html',
  'componentes.html',
  'patrones.html',
  'uso.html'
]
for (const pagina of paginasSitio) {
  assert(
    manifest.nav.some(s => s.page === pagina),
    'manifest.nav sin la página ' + pagina
  )
}
// Piezas del manifest coinciden con las del catálogo.
const idsManifest = new Set(manifest.piezas.map(p => p.id))
const idsHtml = new Set(piezas.map(([, id]) => id))
assert.deepEqual(
  [...idsManifest].sort(),
  [...idsHtml].sort(),
  'manifest.piezas difiere de componentes.html'
)

// Cada token estable tiene uso en su ámbito documentado.
for (const [name, rol] of Object.entries(roles)) {
  if (rol.estado !== 'estable') continue
  if (rol.alcance === 'guía') {
    assert(usoGuia.has(name), 'Token de guía huérfano: ' + name)
    continue
  }
  const usadas = piezasDeToken(name)
  assert(usadas.length > 0, 'Token estable huérfano: ' + name + ' (no lo usa ninguna pieza)')
}

console.log(
  'Catálogo OK · ' +
    defined.size +
    ' tokens documentados, paridad de color, CSP, componentes y espaciado.'
)

// Genera desde piezas.json y components.css: el mapa de piezas, el estado y los
// tokens de cada ficha, y las cifras de la portada. También valida el manifiesto.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { contracts, syncLegacyCatalog } from './component-registry.mjs'
import { groupOrder, roles } from './token-roles.mjs'
import { manifiesto, tokenUsage, usoComponentes } from './uso-tokens.mjs'
import { sustituir } from './utils/replace.mjs'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')
const { familias, piezas } = manifiesto
const esc = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const maturityLabel = { experimental: 'experimental', stable: 'estable', frozen: 'congelada' }
const compatibilityLabel = {
  patch: 'Correcciones compatibles en parches',
  minor: 'Ampliaciones compatibles en versiones menores',
  major: 'Cambios incompatibles solo en versiones mayores'
}

// La conducta no viaja en el paquete: el contrato nombra la receta del consumidor
// y la implementación de referencia que la guía conserva.
function renderContractBehavior(js) {
  return `<p data-contract-behavior>Conducta. El paquete distribuye CSS, no JavaScript: esta conducta la implementa el consumidor. ${js.map(esc).join(' ')} La receta vive en <code>catalog-logic.js</code> (<code>setupRecipes</code> y las funciones <code>recipeTabs</code>, <code>recipeDialog</code> y <code>recipeToast</code>) y en esta ficha.</p>`
}

function renderContractMaturity(unit) {
  const { technicalMaturity, compatPolicy, evidence, adoptions, tests, js } = unit
  const result = [
    ...(js ? [renderContractBehavior(js)] : []),
    `<p data-contract-maturity="${technicalMaturity}">Madurez técnica. ${maturityLabel[technicalMaturity]}.</p>`,
    `<p data-contract-compatibility="${compatPolicy}">Compatibilidad. ${compatibilityLabel[compatPolicy]}.</p>`
  ]
  if (evidence) {
    const { date, version, scope } = evidence
    result.push(
      `<p data-contract-evidence>Pruebas ${tests.map(test => `<code>${esc(test)}</code>`).join(', ')}. Versión ${version}, <time datetime="${date}">${date}</time>. ${esc(scope)}</p>`
    )
  }
  const adoptionItems = adoptions.map(
    ({ product, screen, version, date, exceptions, evidence }) => {
      const details = exceptions.length ? ` Excepciones. ${exceptions.map(esc).join(' · ')}.` : ''
      return `<li>${esc(product)}, ${esc(screen)}, v${version}, <time datetime="${date}">${date}</time>.${details} <a href="https://github.com/Alexendros/visualmanual/blob/main/${evidence}">Registro de adopción</a>.</li>`
    }
  )
  result.push(
    adoptionItems.length
      ? `<ul data-contract-adoptions>${adoptionItems.join('')}</ul>`
      : '<p data-contract-adoptions>Sin adopciones registradas.</p>'
  )
  return result.join('\n                ')
}

// 1. Validación del manifiesto contra el CSS y la página.
const escribir = process.argv.includes('--write')
syncLegacyCatalog(escribir)
const componentes = read('componentes.html')
const reclamadas = new Map()
for (const pieza of piezas) {
  assert(
    familias.some(f => f.id === pieza.familia),
    `Familia desconocida en ${pieza.id}`
  )
  assert(['estable', 'beta', 'reservado'].includes(pieza.estado), `Estado inválido en ${pieza.id}`)
  assert(/^\d+\.\d+\.\d+$/.test(pieza.desde), `Versión «desde» inválida en ${pieza.id}`)
  assert(
    componentes.includes(`<article class="piece" id="${pieza.id}"`),
    `Falta la ficha de ${pieza.id}`
  )
  for (const clase of pieza.clases) {
    assert(usoComponentes[clase], `components.css no define .ds-${clase} (pieza ${pieza.id})`)
    assert(!reclamadas.has(clase), `.ds-${clase} está en ${reclamadas.get(clase)} y en ${pieza.id}`)
    reclamadas.set(clase, pieza.id)
  }
  for (const clase of pieza.compose ?? []) {
    assert(
      reclamadas.has(clase) || piezas.some(p => p.clases.includes(clase)),
      `${pieza.id} compone .ds-${clase}, que ninguna pieza declara`
    )
  }
}
const huerfanas = Object.keys(usoComponentes).filter(
  raiz => !contracts.some(unit => unit.cssClass === `ds-${raiz}`)
)
assert.deepEqual(huerfanas, [], 'Clases .ds-* sin pieza en piezas.json: ' + huerfanas.join(', '))

// 2. Tokens de una ficha, agrupados por la taxonomía de token-roles.mjs.
const usageOf = new Map(piezas.map(piece => [piece.id, tokenUsage(piece)]))
const categories = { direct: 'Directos', composed: 'Compuestos', inherited: 'Heredados' }
const listTokens = tokens =>
  [...tokens]
    .sort()
    .map(token => `<code>${token}</code>`)
    .join(', ') || 'ninguno'
function tokensHtml(piece) {
  return Object.entries(usageOf.get(piece.id))
    .map(
      ([key, tokens]) =>
        `<strong>${categories[key]} (${tokens.size}).</strong> ${listTokens(tokens)}.`
    )
    .join('<br>')
}

const nTokens = piece =>
  Object.values(usageOf.get(piece.id))
    .map(tokens => tokens.size)
    .join(' / ')
const clases = pieza =>
  pieza.clases.length
    ? pieza.clases.map(c => `<code>.ds-${c}</code>`).join(' ')
    : `Compone ${pieza.compose.map(c => `<code>.ds-${c}</code>`).join(' y ')}`
const filas = familia =>
  piezas
    .filter(p => p.familia === familia.id)
    .map(
      pieza => `            <tr>
              <th scope="row"><a href="#${pieza.id}">${esc(pieza.nombre)}</a></th>
              <td>${clases(pieza)}</td>
              <td><span class="ds-badge">${pieza.estado}</span></td>
              <td>${pieza.desde}</td>
              <td>${nTokens(pieza)}</td>
            </tr>`
    )
    .join('\n')
// La ficha, la tabla y la matriz usan los mismos conjuntos disjuntos.
const columnas = groupOrder.filter(group => group !== 'Acento')
const cuenta = (piece, group) =>
  Object.values(usageOf.get(piece.id)).map(
    tokens => [...tokens].filter(token => roles[token]?.group === group).length
  )
const intensidad = n => (n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : 3)
const matriz = `          <h3 id="matriz">Qué toma cada pieza del sistema</h3>
          <p>En cada celda, directos / compuestos / heredados. La herencia corresponde a un consumidor con <code>body.ds-starter</code>.</p>
          <div class="ds-scroll" tabindex="0" aria-label="Matriz de piezas por grupo de tokens, se desplaza de lado">
          <table class="docs-table heat">
            <thead><tr><th scope="col">Pieza</th>${columnas.map(g => `<th scope="col">${g}</th>`).join('')}</tr></thead>
            <tbody>
${piezas
  .map(
    piece =>
      `            <tr data-usage-piece="${piece.id}"><th scope="row"><a href="#${piece.id}">${esc(piece.corto ?? piece.nombre)}</a></th>${columnas
        .map(group => {
          const counts = cuenta(piece, group)
          const total = counts.reduce((sum, count) => sum + count, 0)
          return `<td class="heat-${intensidad(total)}">${counts.join(' / ')}</td>`
        })
        .join('')}</tr>`
  )
  .join('\n')}
            </tbody>
          </table>
          </div>`

const total = piezas.reduce((n, p) => n + p.clases.length, 0)
const mapa = `<section class="piece-map" id="mapa" aria-labelledby="mapa-titulo">
          <h2 id="mapa-titulo">Mapa de piezas<a class="anchor" href="#mapa" aria-label="Enlace a Mapa de piezas">#</a></h2>
          <p>${piezas.length} fichas, ${total} clases raíz <code>.ds-*</code> y ${familias.length} familias. Cada clase pertenece a una sola ficha. Las cifras indican directos / compuestos / heredados. Las referencias directas viven en la regla CSS, las compuestas llegan por alias o por otra pieza y las heredadas dependen del contexto descrito en la matriz.</p>
${familias
  .map(
    familia => `          <h3>${esc(familia.nombre)}</h3>
          <p>${esc(familia.papel)}</p>
          <div class="ds-scroll" tabindex="0" aria-label="Piezas de ${esc(familia.nombre)}, se desplaza de lado">
          <table class="docs-table">
            <thead><tr><th scope="col">Pieza</th><th scope="col">Clases</th><th scope="col">Estado de la ficha</th><th scope="col">Desde</th><th scope="col">Tokens</th></tr></thead>
            <tbody>
${filas(familia)}
            </tbody>
          </table>
          </div>`
  )
  .join('\n')}
${matriz}
        </section>`

let siguiente = sustituir(
  componentes,
  '<!-- piezas:start -->',
  '<!-- piezas:end -->',
  mapa,
  '        '
)

// 3b. Índice de búsqueda de piezas para las páginas sin fichas.
const indicePiezas = contracts
  .map(unit => {
    const { id, name, group, cssClass, aliases = [], taskTerms = [] } = unit
    const tokens = [...(usoComponentes[unit.of ?? cssClass.slice(3)] ?? [])].sort()
    return (
      '    ' +
      JSON.stringify({
        title: name,
        href: 'componentes.html#contrato-' + id,
        section: group,
        terms: ['.' + cssClass, ...aliases, ...taskTerms, ...tokens]
      }) +
      ','
    )
  })
  .join('\n')
const catalogoJs = read('catalog.js')
const patronIndice = /\/\* pieces-index:start \*\/[\s\S]*?\/\* pieces-index:end \*\//
assert(patronIndice.test(catalogoJs), 'Falta la marca pieces-index en catalog.js')
const nuevoCatalogoJs = catalogoJs.replace(
  patronIndice,
  () =>
    '/* pieces-index:start */\n  const pieceCatalog = [\n' +
    indicePiezas +
    '\n  ];\n  /* pieces-index:end */'
)

// 4. Estado, familia y versión, y tokens de cada ficha.
for (const pieza of piezas) {
  const familia = familias.find(f => f.id === pieza.familia).nombre
  const abre = `<article class="piece" id="${pieza.id}"`
  const inicio = siguiente.indexOf(abre)
  const fin = siguiente.indexOf('</article>', inicio)
  let ficha = siguiente.slice(inicio, fin)
  ficha = ficha.replace(
    /<p><span class="ds-badge[^"]*">[^<]*<\/span>(?: <span class="piece-meta">[^<]*<\/span>)?<\/p>/,
    `<p><span class="ds-badge">${pieza.estado}</span> <span class="piece-meta">Ficha · ${esc(familia)} · desde ${pieza.desde}</span></p>`
  )
  ficha = ficha.replace(
    /(<h3>Tokens<\/h3>\s*<p>)[\s\S]*?(<\/p>)/,
    (_, a, b) => a + tokensHtml(pieza) + b
  )
  const tarjetas = contracts
    .filter(unit => unit.group === pieza.id)
    .map(
      unit => `              <details id="contrato-${unit.id}" class="ds-details">
                <summary>${esc(unit.name)} <code>.${unit.cssClass}</code></summary>
                <p>Estados. ${unit.states.map(esc).join(', ')}.</p>
                <p>Teclado. ${esc(unit.keyboard)}</p>
                <p>Semántica. ${esc(unit.aria)}</p>
                ${renderContractMaturity(unit)}
                <pre><code>${esc(unit.example)}</code></pre>
              </details>`
    )
    .join('\n')
  ficha = sustituir(
    ficha,
    '<!-- contratos:start -->',
    '<!-- contratos:end -->',
    tarjetas.trimStart(),
    '              '
  )
  siguiente = siguiente.slice(0, inicio) + ficha + siguiente.slice(fin)
}

// 5. Cifras de la portada.
const indice = read('index.html')
const definidos = new Set(read('tokens.css').match(/--ds-[\w-]+/g)).size
const nuevaPortada = indice.replace(
  /<p id="cifras"[^>]*>[^<]*<\/p>/,
  `<p id="cifras" data-tokens="${definidos}" data-piezas="${piezas.length}" data-clases="${total}">Incluye ${definidos} tokens, ${piezas.length} piezas con ${total} clases, 2 temas y comprobaciones de contraste.</p>`
)

if (escribir) {
  writeFileSync(new URL('componentes.html', root), siguiente)
  writeFileSync(new URL('index.html', root), nuevaPortada)
  writeFileSync(new URL('catalog.js', root), nuevoCatalogoJs)
} else if (siguiente !== componentes || nuevaPortada !== indice || nuevoCatalogoJs !== catalogoJs) {
  throw Error(
    'Mapa de piezas, fichas o índice de búsqueda desactualizados. Ejecuta node scripts/render-piezas.mjs --write'
  )
}

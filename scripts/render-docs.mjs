import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import postcss from 'postcss'
import { contracts } from './component-registry.mjs'
import { aliasOf, cssTokenValue, tokenRegistry } from './token-data.mjs'
import { themes } from './tokens.mjs'
import { sustituir } from './utils/replace.mjs'
import { catalogo, sitio, version } from './utils/site-data.mjs'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const repository = 'https://github.com/Alexendros/visualmanual'
const editionAnchor = release => 'v' + release.replaceAll('.', '-')
const editionMarkup = (release, catalog, pages) =>
  `Edición [v${release}](${repository}/releases/tag/v${release}). ${pages.length} páginas, ${catalog.piezas.length} fichas y ${catalog.familias.length} familias. [Cambios de esta edición](uso.html#${editionAnchor(release)}).`

export function renderEdition(source, release, catalog, pages) {
  return sustituir(
    source,
    '<!-- edicion:start -->',
    '<!-- edicion:end -->',
    '\n' + editionMarkup(release, catalog, pages),
    ''
  )
}

export function designPalette(valueFor = cssTokenValue) {
  const palette = {}
  for (const mode of ['dark', 'light']) {
    for (const key of Object.keys(themes[mode])) {
      if (!tokenRegistry[key]) continue
      const value = valueFor(key, mode)
      if (!value.startsWith('oklch(') || key === '--ds-scrim') continue
      if (mode === 'light' && key.startsWith('--ds-destructive') && value === valueFor(key, 'dark'))
        continue
      palette[(mode === 'light' ? 'light-' : '') + key.slice(5)] = value
    }
  }
  return palette
}

function colorRoles(css, name) {
  const hover = name.endsWith('-hover')
  const slug = hover ? name.slice(0, -6) : name
  const base = slug.split('-')[0]
  const mode = slug.slice(base.length + 1)
  const rootSelector = '.ds-' + base
  const selector = !mode || mode === 'primary' ? rootSelector : rootSelector + '--' + mode
  const selectors = [rootSelector, selector]
  if (hover) selectors.push(selector + ':hover')

  const values = {}
  // El bloque base y su variante son reglas de clase simples. El hover se
  // aplica al final por su especificidad, aunque se declare antes en la hoja.
  for (const layer of new Set(selectors)) {
    for (const rule of css.nodes.filter(node => node.selectors?.includes(layer))) {
      for (const declaration of rule.nodes) {
        if (declaration.prop === 'color') values.textColor = declaration.value
        if (declaration.prop === 'background' || declaration.prop === 'background-color')
          values.backgroundColor = declaration.value
      }
    }
  }
  return values
}

export function renderDesign(source, stylesheet, valueFor = cssTokenValue) {
  const palette = designPalette(valueFor)
  const css = postcss.parse(stylesheet)
  const paletteBlock = Object.entries(palette)
    .map(([name, value]) => `  ${name}: '${value}'`)
    .join('\n')
  assert.match(source, /^colors:\n[\s\S]*?^typography:/m, 'Falta la paleta de DESIGN.md')
  assert.match(source, /^components:\n[\s\S]*?^---$/m, 'Faltan los contratos de DESIGN.md')
  return source
    .replace(
      /^colors:\n[\s\S]*?^typography:/m,
      () =>
        `colors:\n  # Sin prefijo para oscuro. light-* para claro.\n${paletteBlock}\ntypography:`
    )
    .replace(/^components:\n[\s\S]*?^---$/m, section =>
      section.replace(/^ {2}([\w-]+):\n((?: {4}[^\n]+\n)+)/gm, (_, name, spec) => {
        const values = colorRoles(css, name)
        const roles = [
          ['backgroundColor', 'fill'],
          ['textColor', 'text']
        ]
        for (const [field, purpose] of roles) {
          const value = values[field]
          const token = aliasOf(value)
          assert(
            (purpose === 'fill' && value === 'transparent') ||
              (tokenRegistry[token]?.purpose === purpose && Object.hasOwn(palette, token.slice(5))),
            `${name} utiliza un rol de color incompatible para ${field}: ${value}`
          )
          const marker = new RegExp(`^ {4}${field}: .+$`, 'm')
          assert.match(spec, marker, `${name} carece de ${field} en DESIGN.md`)
          spec = spec.replace(
            marker,
            `    ${field}: '${token ? `{colors.${token.slice(5)}}` : value}'`
          )
        }
        return `  ${name}:\n${spec}`
      })
    )
}

const block = (source, name, content, indent) =>
  sustituir(source, `<!-- ${name}:start -->`, `<!-- ${name}:end -->`, content, indent)

function renderPatterns(source, patterns, units, componentsSource) {
  const unitsById = new Map(units.map(unit => [unit.id, unit]))
  const identifiers = new Set()
  let html = source

  for (const pattern of patterns) {
    const { id, title, task, context, components, outcomes, recovery } = pattern
    assert.match(id, /^[a-z][a-z0-9-]*$/)
    assert(!identifiers.has(id) && html.includes(`id="${id}"`), 'Ancla de patrón inválida: ' + id)
    identifiers.add(id)
    assert(
      [title, task, context, outcomes, recovery].every(
        text => typeof text === 'string' && text.trim()
      ),
      'Datos incompletos: ' + id
    )
    assert(
      Array.isArray(components) &&
        components.length > 0 &&
        components.length === new Set(components).size,
      'Componentes inválidos: ' + id
    )
    const componentLinks = components.map(component => {
      const unit = unitsById.get(component)
      const anchor = 'contrato-' + component
      assert(
        unit && componentsSource.includes(`id="${anchor}"`),
        `${id} enlaza un contrato inexistente: ${component}`
      )
      return `<a href="componentes.html#${anchor}">${escape(unit.name)}</a>`
    })
    const summary = [
      `<p><strong>Tarea.</strong> ${escape(task)}. ${escape(context)} ${componentLinks.join(', ')}.</p>`,
      `<p><strong>Salida.</strong> ${escape(outcomes)} <strong>Recuperación.</strong> ${escape(recovery)}</p>`
    ].join('\n          ')
    html = block(html, 'patron-' + id, summary, '          ')
  }
  const indexItems = patterns.map(
    pattern => `<li><a href="#${pattern.id}">${escape(pattern.title)}</a></li>`
  )
  return block(
    html,
    'patrones-indice',
    `<ul>\n${indexItems.map(link => '            ' + link).join('\n')}\n          </ul>`,
    '          '
  )
}

function renderSearch(source, patterns) {
  const items = patterns.map(({ id, title, task }) =>
    JSON.stringify({ title, href: 'patrones.html#' + id, terms: [task] })
  )
  const marker = /\/\* patterns-index:start \*\/[\s\S]*?\/\* patterns-index:end \*\//
  assert.match(source, marker, 'No se encontró el índice de patrones en catalog.js')
  return source.replace(
    marker,
    () =>
      `/* patterns-index:start */\n  const patternCatalog = [\n${items.map(item => '    ' + item + ',').join('\n')}\n  ]\n  /* patterns-index:end */`
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.match(version, /^\d+\.\d+\.\d+$/)
  const patterns = JSON.parse(read('content/patrones.json'))
  const pages = sitio.paginas
  const reports = {
    'DESIGN.md': renderDesign(read('DESIGN.md'), read('components.css')),
    ...Object.fromEntries(
      ['PRODUCT.md', 'ROADMAP.md'].map(name => [
        name,
        renderEdition(read(name), version, catalogo, pages)
      ])
    ),
    'index.html': block(
      read('index.html'),
      'edicion',
      `<p class="hero-kicker">Manual de la flota · <a href="uso.html#${editionAnchor(version)}">v${version}</a></p>`,
      '            '
    ),
    'patrones.html': renderPatterns(
      read('patrones.html'),
      patterns,
      contracts,
      read('componentes.html')
    ),
    'catalog.js': renderSearch(read('catalog.js'), patterns)
  }
  const write = process.argv.includes('--write')
  for (const [name, content] of Object.entries(reports)) {
    if (content === read(name)) continue
    assert(write, `${name} desactualizado. Ejecuta make build.`)
    writeFileSync(new URL(name, root), content)
  }
}

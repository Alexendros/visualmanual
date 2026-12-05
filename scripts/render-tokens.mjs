import { readFileSync, writeFileSync } from 'node:fs'
import color from '../color.js'
import { groupOrder, ratios, roles } from './token-roles.mjs'
import { themes } from './tokens.mjs'
import { manifiesto, piezasDeToken, usoGuia } from './uso-tokens.mjs'

const root = new URL('../', import.meta.url)
/**
 *
 * @param name
 */
const read = name => readFileSync(new URL(name, root), 'utf8')
const defined = [...new Set(read('tokens.css').match(/--ds-[\w-]+/g))]
const missing = defined.filter(name => !roles[name])
const extra = Object.keys(roles).filter(name => !defined.includes(name))
if (missing.length || extra.length) {
  throw Error(
    'Papeles de token desfasados. Faltan: ' + missing.join(', ') + '. Sobran: ' + extra.join(', ')
  )
}

/**
 *
 * @param value
 */
const esc = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/**
 *
 * @param name
 */
const chipName = name => name.slice(5)
/**
 *
 * @param value
 */
const isColor = value => value.startsWith('oklch(') || value.startsWith('var(--ds-')
/**
 *
 * @param value
 */
const opaque = value =>
  /^oklch\([^/]+\)$/.test(value.trim()) || /^var\(--ds-[\w-]+\)$/.test(value.trim())

/**
 *
 * @param theme
 * @param name
 * @param seen
 */
function resolve(theme, name, seen = new Set()) {
  if (seen.has(name)) throw Error('Ciclo de alias: ' + name)
  seen.add(name)
  const raw = theme[name]
  if (!raw) throw Error('Token ausente: ' + name)
  const alias = raw.match(/^var\((--ds-[\w-]+)\)$/)
  return alias ? resolve(theme, alias[1], seen) : raw
}

const preferredEquals = {
  '--ds-muted': '--ds-secondary',
  '--ds-card-foreground': '--ds-foreground',
  '--ds-popover-foreground': '--ds-foreground',
  '--ds-secondary-foreground': '--ds-foreground',
  '--ds-primary': '--ds-foreground',
  '--ds-ring': '--ds-foreground'
}

/**
 *
 * @param name
 */
function relation(name) {
  const light = themes.light[name]
  const dark = themes.dark[name]
  const aliasLight = light.match(/^var\((--ds-[\w-]+)\)$/)
  const aliasDark = dark.match(/^var\((--ds-[\w-]+)\)$/)
  if (aliasLight && aliasDark && aliasLight[1] === aliasDark[1]) {
    return `Alias de <code>${aliasLight[1]}</code>`
  }
  if (!isColor(light) || !opaque(light)) return '—'
  const preferred = preferredEquals[name]
  if (preferred) {
    const same =
      resolve(themes.light, name) === resolve(themes.light, preferred) &&
      resolve(themes.dark, name) === resolve(themes.dark, preferred)
    if (same) return `igual a <code>${preferred}</code>`
  }
  const lightValue = resolve(themes.light, name)
  const darkValue = resolve(themes.dark, name)
  if (!lightValue.startsWith('oklch(')) return '—'
  const candidates = defined.filter(other => {
    if (other === name || !isColor(themes.light[other])) return false
    return resolve(themes.light, other) === lightValue && resolve(themes.dark, other) === darkValue
  })
  if (!candidates.length) return '—'
  candidates.sort((a, b) => a.length - b.length || a.localeCompare(b))
  const best = candidates[0]
  if (name.length < best.length || (name.length === best.length && name < best)) return '—'
  return `igual a <code>${best}</code>`
}

/**
 *
 * @param estado
 */
function maturity(estado) {
  if (estado === 'estable') return ''
  const badge = {
    opcional: 'ds-badge ds-badge--info',
    reservado: 'ds-badge ds-badge--warning',
    obsoleto: 'ds-badge ds-badge--warning'
  }[estado]
  return ` <span class="${badge}">${estado}</span>`
}

/**
 *
 * @param name
 */
function usadoPor(name) {
  if (roles[name].group === 'Acento') return 'Capa opcional. Ninguna pieza la usa.'
  const piezas = piezasDeToken(name)
  if (piezas.length > 5) return `Usan ${piezas.length} de ${manifiesto.piezas.length} piezas.`
  if (piezas.length) return 'Usan: ' + piezas.join(', ') + '.'
  return usoGuia.has(name) ? 'Solo la guía. Sin pieza que lo use.' : 'Sin uso.'
}

/**
 *
 * @param name
 * @param light
 */
function hexCell(name, light) {
  if (!(isColor(light) && opaque(light))) return '—'
  const lightHex = color.hex(resolve(themes.light, name))
  const darkHex = color.hex(resolve(themes.dark, name))
  return `<span data-hex="${name}" data-theme="light">${lightHex}</span><br><span data-hex="${name}" data-theme="dark">${darkHex}</span>`
}

/**
 *
 * @param name
 */
function ratioCell(name) {
  const pair = ratios[name]
  if (!pair) return '—'
  const [fg, bg, min] = pair
  return ['light', 'dark']
    .map(themeName => {
      const theme = themes[themeName]
      const value = color.contrast(resolve(theme, fg), resolve(theme, bg))
      const label = value.toFixed(2) + ':1'
      const mark = min ? (color.passes(value, Number(min)) ? 'pasa' : 'no llega') : ''
      const minAttr = min ? ` data-min="${min}"` : ''
      const pass = mark
        ? ` <span data-pass data-theme="${themeName}">${mark}</span>`
        : ` <span data-pass data-theme="${themeName}"></span>`
      return `<span data-ratio data-fg="${fg}" data-bg="${bg}"${minAttr} data-theme="${themeName}">${label}</span>${pass}`
    })
    .join('<br>')
}

/**
 *
 * @param name
 */
function row(name) {
  const { papel, group, estado } = roles[name]
  const light = themes.light[name]
  const dark = themes.dark[name]
  const sample = isColor(light) ? `<span class="chip chip-${chipName(name)}"></span>` : '—'
  return `          <tr data-token="${name}" data-role="${esc(papel)}" data-group="${esc(group)}">
            <td>${sample}</td>
            <td><div class="token-name"><span><code>${name}</code>${maturity(estado)}</span><button type="button" class="ds-button ds-button--ghost ds-button--sm" data-copy-token="${name}">Copiar</button></div></td>
            <td class="prose">${esc(papel)}<br><span class="usedby">${esc(usadoPor(name))}</span></td>
            <td class="prose">${relation(name)}</td>
            <td><code>${esc(light)}</code></td>
            <td><code>${esc(dark)}</code></td>
            <td class="mono">${hexCell(name, light)}</td>
            <td class="mono">${ratioCell(name)}</td>
          </tr>`
}

const body = groupOrder
  .map(group => {
    const names = defined.filter(name => roles[name].group === group)
    if (!names.length) return ''
    return (
      `          <tr class="token-group"><th colspan="8" scope="col">${group}</th></tr>\n` +
      names.map(row).join('\n')
    )
  })
  .filter(Boolean)
  .join('\n')

const table = `<table class="docs-table">
        <caption>Tokens de VisualManual. Hex, ratio y relación van horneados.</caption>
        <thead>
          <tr>
            <th scope="col">Muestra</th>
            <th scope="col">Nombre</th>
            <th scope="col">Papel</th>
            <th scope="col">Relación</th>
            <th scope="col">Claro</th>
            <th scope="col">Oscuro</th>
            <th scope="col">Hex</th>
            <th scope="col">Ratio</th>
          </tr>
        </thead>
        <tbody>
${body}
        </tbody>
      </table>`

const chips = defined
  .filter(name => isColor(themes.light[name]))
  .map(name => {
    const klass = `.chip-${chipName(name)}`
    if (name.startsWith('--ds-accent')) {
      const lightHex = color.hex(themes.light[name])
      const darkHex = color.hex(themes.dark[name])
      return [
        `${klass} { background: ${lightHex}; }`,
        `[data-theme="dark"] ${klass} { background: ${darkHex}; }`,
        `[data-accent="violet"] ${klass} { background: var(${name}); }`
      ].join('\n')
    }
    return `${klass} { background: var(${name}); }`
  })
  .join('\n')

const index = defined
  .map(
    name =>
      `    { title: ${JSON.stringify(name)}, href: "fundamentos.html#tokens", kind: ${JSON.stringify(roles[name].papel)} },`
  )
  .join('\n')

/**
 *
 * @param file
 * @param start
 * @param end
 * @param body
 */
function replace(file, start, end, body) {
  const full = read(file)
  /**
   *
   * @param value
   */
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(escape(start) + '[\\s\\S]*?' + escape(end))
  if (!pattern.test(full)) throw Error('Falta la marca ' + start + ' en ' + file)
  return full.replace(pattern, start + '\n' + body + '\n' + end)
}

const options = groupOrder.map(group => `                <option>${group}</option>`).join('\n')
const withTable = replace('fundamentos.html', '<!-- tokens:start -->', '<!-- tokens:end -->', table)
const nextHtml = withTable.replace(
  /<!-- grupos:start -->[\s\S]*?<!-- grupos:end -->/,
  '<!-- grupos:start -->\n' + options + '\n                <!-- grupos:end -->'
)
const nextCss = replace('docs.css', '/* chips:start */', '/* chips:end */', chips)
const nextJs = replace('catalog.js', '/* tokens-index:start */', '/* tokens-index:end */', index)

if (process.argv.includes('--write')) {
  writeFileSync(new URL('fundamentos.html', root), nextHtml)
  writeFileSync(new URL('docs.css', root), nextCss)
  writeFileSync(new URL('catalog.js', root), nextJs)
} else if (
  nextHtml !== read('fundamentos.html') ||
  nextCss !== read('docs.css') ||
  nextJs !== read('catalog.js')
) {
  throw Error('Tabla de tokens desactualizada. Ejecuta node scripts/render-tokens.mjs --write')
}

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { renderDesign, renderEdition } from './render-docs.mjs'
import { cssTokenValue } from './token-data.mjs'
import { catalogo, sitio, version } from './utils/site-data.mjs'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const roadmap = read('ROADMAP.md')
const next = '91.42.7'
const expanded = { ...catalogo, piezas: [...catalogo.piezas, { id: 'muestra' }] }
const update = renderEdition(roadmap, next, expanded, sitio.paginas)
assert(update.includes('/releases/tag/v' + next))
assert(update.includes('uso.html#v91-42-7'))
assert(update.includes(`${expanded.piezas.length} fichas`))
assert(!update.includes('/releases/tag/v' + version))
const history = text => text.slice(text.indexOf('## Decisiones de v0.2.0'))
assert.equal(history(update), history(roadmap), 'El historial debe conservarse byte a byte')

const design = read('DESIGN.md')
const stylesheet = read('components.css')
const ink = 'oklch(0.956 0 0)'
const changeInk = (token, theme) =>
  token === '--ds-card-foreground' && theme === 'dark' ? ink : cssTokenValue(token, theme)
const updatedInk = renderDesign(design, stylesheet, changeInk)
assert(updatedInk.includes(`\n  card-foreground: '${ink}'`))
assert(updatedInk.includes(`\n  foreground: '${cssTokenValue('--ds-foreground', 'dark')}'`))
assert.match(
  updatedInk,
  /^ {2}card:\n {4}backgroundColor: '\{colors.card\}'\n {4}textColor: '\{colors.card-foreground\}'/m
)

const updateRole = value =>
  stylesheet.replace(/(\.ds-card \{\n\s*color: )[^;]+;/, `$1var(${value});`)
assert.match(
  renderDesign(design, updateRole('--ds-muted-foreground')),
  /^ {2}card:\n {4}backgroundColor: '\{colors.card\}'\n {4}textColor: '\{colors.muted-foreground\}'/m
)
assert.throws(() => renderDesign(design, updateRole('--ds-card')), /rol de color incompatible/)

import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { dtcgValue, tailwindSlot, tokenRegistry } from './token-data.mjs'
import { tokenUsageIndex } from './uso-tokens.mjs'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')
const version = read('VERSION').trim()
const tokens = Object.values(tokenRegistry)
const isV2 = Number(version.split('.')[0]) >= 2
assert(isV2, 'El formato DTCG requiere preparar v2.0.0 con make release-major')

const schema = 'https://www.designtokens.org/schemas/2025.10/'
const plainToken = (type, value) => ({ $type: type, $value: value })
const sets = { light: {}, dark: {}, violet: {} }
const usage = tokenUsageIndex()
const byCssVar = {}
const bySemanticPath = {}
const web = {}

function put(target, path, data) {
  const segments = path.split('.')
  const last = segments.pop()
  const group = segments.reduce((parent, segment) => (parent[segment] ??= {}), target)
  assert(!Object.hasOwn(group, last), 'Ruta duplicada: ' + path)
  group[last] = data
}

for (const token of tokens) {
  const { cssVar, semanticPath, type, purpose, property, scope, optional, modes, status } = token
  const metadata = { cssVar, semanticPath, type, purpose, property, scope, optional, modes, status }
  bySemanticPath[semanticPath] = cssVar
  const sourcePath = optional ? 'internal.accent.' + cssVar.slice(5) : undefined
  byCssVar[cssVar] = {
    ...metadata,
    ...(sourcePath ? { sourcePath } : {}),
    components: usage[cssVar] ?? {}
  }
  if (type === 'web') {
    web[semanticPath] = { ...metadata, value: token.values.light }
    continue
  }
  const describe = value => ({
    ...plainToken(type, value),
    $description: token.description,
    $extensions: { 'com.visualmanual': metadata }
  })
  const light = dtcgValue(token, 'light')
  const dark = dtcgValue(token, 'dark')
  if (optional) {
    // Solo el modificador violeta añade el nombre público. El tema cambia su fuente.
    const source = value => ({
      ...plainToken(type, value),
      $description: 'Fuente interna del modificador violeta: ' + token.description
    })
    put(sets.light, sourcePath, source(light))
    put(sets.dark, sourcePath, source(dark))
    put(sets.violet, semanticPath, describe('{' + sourcePath + '}'))
  } else {
    put(sets.light, semanticPath, describe(light))
    if (JSON.stringify(light) !== JSON.stringify(dark)) put(sets.dark, semanticPath, describe(dark))
  }
}

const exports = {
  'tokens.json': {
    $schema: schema + 'format.json',
    $description: 'VisualManual ' + version + ' · tema claro sin acento.',
    ...sets.light,
    $extensions: { 'com.visualmanual.web': web }
  },
  'tokens.resolver.json': {
    $schema: schema + 'resolver.json',
    name: 'VisualManual',
    version: '2025.10',
    sets: { base: { sources: [{ $ref: 'tokens.json' }] } },
    modifiers: {
      theme: { default: 'light', contexts: { light: [], dark: [sets.dark] } },
      accent: { default: 'none', contexts: { none: [], violet: [sets.violet] } }
    },
    resolutionOrder: [
      { $ref: '#/sets/base' },
      { $ref: '#/modifiers/theme' },
      { $ref: '#/modifiers/accent' }
    ]
  },
  'tokens.index.json': { version, byCssVar, bySemanticPath }
}

// El paso de cuerpo a título usa solo tokens existentes: interlineado y peso
// del sistema, sin valores literales inventados.
const fontSizeOptions = {
  xs: ['body', 'regular'],
  sm: ['body', 'regular'],
  base: ['body', 'regular'],
  md: ['heading', 'bold'],
  lg: ['heading', 'bold'],
  xl: ['heading', 'bold'],
  '2xl': ['heading', 'bold'],
  '3xl': ['heading', 'bold'],
  '4xl': ['display', 'bold'],
  '5xl': ['display', 'bold'],
  display: ['display', 'heavy']
}
const tailwind = {
  colors: [],
  fontFamily: [],
  borderRadius: [],
  spacing: [],
  fontSize: [],
  fontWeight: [],
  height: [],
  boxShadow: [],
  transitionDuration: [],
  transitionTimingFunction: [],
  letterSpacing: []
}
for (const token of tokens) {
  const slot = tailwindSlot(token)
  if (!slot) continue
  assert(
    !tailwind[slot.group].some(([key]) => key === slot.key),
    'Clave Tailwind duplicada en ' + slot.group + ': ' + slot.key
  )
  const value = 'var(' + token.cssVar + ')'
  if (slot.group !== 'fontSize') {
    tailwind[slot.group].push([slot.key, JSON.stringify(value)])
    continue
  }
  const options = fontSizeOptions[slot.key]
  assert(options, 'Falta interlineado y peso para --ds-text-' + slot.key)
  const [leading, weight] = options
  assert(tokenRegistry['--ds-leading-' + leading], 'Interlineado inexistente: ' + leading)
  assert(tokenRegistry['--ds-weight-' + weight], 'Peso inexistente: ' + weight)
  tailwind.fontSize.push([
    slot.key,
    `[${JSON.stringify(value)}, { lineHeight: ${JSON.stringify('var(--ds-leading-' + leading + ')')}, fontWeight: ${JSON.stringify('var(--ds-weight-' + weight + ')')} }]`
  ])
}
const groups = Object.entries(tailwind)
  .filter(([, entries]) => entries.length)
  .map(
    ([name, entries]) =>
      `  ${name}: {\n${entries
        .map(([key, value]) => `    ${JSON.stringify(key)}: ${value},`)
        .join('\n')}\n  },`
  )
const snippet = `/** VisualManual ${version}. Generado desde tokens.css. No editar. */
export const theme = {
${groups.join('\n')}
};
`

const outputs = { 'tailwind.snippet.js': snippet }
for (const [file, contents] of Object.entries(exports))
  outputs[file] = JSON.stringify(contents, null, 2) + '\n'
for (const [file, content] of Object.entries(outputs)) {
  if (process.argv.includes('--write')) writeFileSync(new URL(file, root), content)
  else assert.equal(read(file), content, file + ' desactualizado. Ejecuta make build.')
}

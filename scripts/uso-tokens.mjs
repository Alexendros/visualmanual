// Uso real de tokens por pieza, derivado de components.css y docs.css con postcss.
// Fuente de verdad: el CSS. Las fichas y la tabla de tokens se generan desde aquí.
import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import { aliasOf, tokenRegistry } from './token-data.mjs'
import { catalogo } from './utils/site-data.mjs'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')

export const manifiesto = catalogo

const variables = value => [...value.matchAll(/var\((--ds-[\w-]+)/g)].map(match => match[1])
const inheritedProperties = new Set([
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'color'
])

function usageByRoot(css) {
  const usage = new Map()
  postcss.parse(css).walkRules(rule => {
    const roots = new Set(
      [...rule.selector.matchAll(/\.ds-([a-z0-9-]+)/g)]
        .map(match => match[1].split('--')[0])
        .filter(root => !root.startsWith('is'))
    )
    for (const root of roots) {
      if (!usage.has(root)) usage.set(root, { tokens: new Set(), properties: new Map() })
      const entry = usage.get(root)
      for (const declaration of rule.nodes) {
        if (declaration.type !== 'decl') continue
        variables(declaration.value).forEach(token => entry.tokens.add(token))
        if (inheritedProperties.has(declaration.prop))
          entry.properties.set(declaration.prop, variables(declaration.value))
      }
    }
  })
  return usage
}

const usageByClass = usageByRoot(read('components.css'))
export const usoComponentes = Object.fromEntries(
  [...usageByClass].map(([root, data]) => [root, data.tokens])
)

export const usoGuia = new Set(read('docs.css').match(/--ds-[\w-]+/g))

const referencedBy = roots => new Set(roots.flatMap(root => [...(usoComponentes[root] ?? [])]))
const allThemes = ['light', 'dark']

export function tokenUsage(piece) {
  const direct = referencedBy(piece.clases)
  const composed = referencedBy(piece.compose ?? [])
  for (const used of new Set([...direct, ...composed])) {
    for (const mode of allThemes) {
      const visited = new Set([used])
      let target = aliasOf(tokenRegistry[used]?.values[mode])
      while (target && !visited.has(target)) {
        composed.add(target)
        visited.add(target)
        target = aliasOf(tokenRegistry[target]?.values[mode])
      }
    }
  }
  for (const token of direct) composed.delete(token)

  // Herencia en un consumidor con body.ds-starter. Solo propiedades heredables
  // que alguna raíz de la pieza deja al contexto, sin duplicar referencias propias.
  const inherited = new Set()
  const starter = usageByClass.get('starter').properties
  for (const [property, tokens] of starter) {
    if (piece.clases.some(root => !usageByClass.get(root)?.properties.has(property))) {
      for (const token of tokens)
        if (!direct.has(token) && !composed.has(token)) inherited.add(token)
    }
  }
  return { direct, composed, inherited }
}

export function tokensDePieza(piece) {
  const { direct, composed, inherited } = tokenUsage(piece)
  return new Set([...direct, ...composed, ...inherited])
}

function buildUsageIndex() {
  const result = {}
  for (const piece of manifiesto.piezas) {
    for (const [kind, tokens] of Object.entries(tokenUsage(piece))) {
      for (const token of tokens) {
        result[token] ??= {}
        result[token][piece.id] = kind
      }
    }
  }
  return result
}

const inverse = buildUsageIndex()
export const tokenUsageIndex = () => inverse

export function piezasDeToken(token) {
  const usedBy = inverse[token] ?? {}
  return manifiesto.piezas
    .filter(piece => Object.hasOwn(usedBy, piece.id))
    .map(piece => piece.nombre)
}

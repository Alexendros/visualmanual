// Uso real de tokens por pieza, derivado de components.css y docs.css con postcss.
// Fuente de verdad: el CSS. Las fichas y la tabla de tokens se generan desde aquí.
import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import { catalogo } from './utils/site-data.mjs'

const root = new URL('../', import.meta.url)
/**
 *
 * @param name
 */
const read = name => readFileSync(new URL(name, root), 'utf8')

export const manifiesto = catalogo

/**
 *
 * @param css
 */
function usoPorRaiz(css) {
  const uso = {}
  postcss.parse(css).walkRules(rule => {
    const raices = [
      ...new Set([...rule.selector.matchAll(/\.ds-([a-z0-9-]+)/g)].map(m => m[1]))
    ].filter(raiz => !raiz.startsWith('is') && !raiz.includes('--') && !raiz.includes('__')) // raíces de estado y modificadores/elementos BEM no son clases de pieza
    const tokens = []
    rule.walkDecls(decl => {
      for (const m of decl.value.matchAll(/var\((--ds-[\w-]+)/g)) tokens.push(m[1])
    })
    for (const raiz of raices) {
      uso[raiz] ??= new Set()
      tokens.forEach(token => uso[raiz].add(token))
    }
    // Propagar tokens de variantes BEM (.ds-button--sm -> button) a su clase base.
    const variantes = [
      ...new Set([...rule.selector.matchAll(/\.ds-([a-z0-9]+)--[a-z0-9-]+/g)].map(m => m[1]))
    ]
    for (const base of variantes) {
      uso[base] ??= new Set()
      tokens.forEach(token => uso[base].add(token))
    }
  })
  return uso
}

export const usoComponentes = usoPorRaiz(read('components.css'))

export const usoGuia = new Set(read('docs.css').match(/--ds-[\w-]+/g))

/**
 * Tokens que usan las clases de una pieza (más las que compone).
 * @param pieza
 */
export function tokensDePieza(pieza) {
  const raices = [...pieza.clases, ...(pieza.compose ?? [])]
  return new Set(raices.flatMap(raiz => [...(usoComponentes[raiz] ?? [])]))
}

/**
 * Nombres de las piezas que usan un token.
 * @param token
 */
export function piezasDeToken(token) {
  return manifiesto.piezas
    .filter(pieza => tokensDePieza(pieza).has(token))
    .map(pieza => pieza.nombre)
}

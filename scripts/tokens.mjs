import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import postcss from 'postcss'
import color from '../color.js'
import { accent } from './accent.mjs'

const file = new URL('../tokens.css', import.meta.url)
const marker = '/* Reserva generada por make tokens. */'
const full = readFileSync(file, 'utf8')
const source = full.split(marker)[0].trimEnd()
const css = postcss.parse(source)
/**
 *
 * @param selector
 */
const palette = selector => {
  const rule = css.nodes.find(node => node.selectors?.includes(selector))
  if (!rule) throw Error('Falta ' + selector)
  return Object.fromEntries(rule.nodes.filter(n => n.type === 'decl').map(n => [n.prop, n.value]))
}
const shared = palette(':root')
const light = palette('[data-theme="light"]')
const dark = palette('[data-theme="dark"]')
export const themes = {
  light: { ...shared, ...light, ...accent.light },
  dark: { ...shared, ...dark, ...accent.dark }
}

/**
 *
 * @param selector
 * @param props
 * @param hex
 */
function block(selector, props, hex) {
  const lines = Object.entries(props).map(
    ([key, value]) =>
      '  ' + key + ': ' + (hex ? value.replace(/oklch\([^)]+\)/g, color.hex) : value) + ';'
  )
  return selector + ' {\n' + lines.join('\n') + '\n}'
}
/**
 *
 * @param text
 */
const indent = text => text.replace(/^./gm, '  $&')
/**
 *
 * @param values
 */
const system = values => '@media (prefers-color-scheme: dark) {\n' + indent(values) + '\n}'
const systemRoot = ':root:not([data-theme])'
const violet = '[data-accent="violet"]'
const systemViolet = systemRoot + violet
/**
 *
 * @param hex
 */
const accentBlocks = hex => [
  block(`[data-theme="light"]${violet},\n${systemViolet}`, accent.light, hex),
  block(`[data-theme="dark"]${violet}`, accent.dark, hex)
]
/**
 *
 * @param hex
 */
const systemBlocks = hex =>
  system([block(systemRoot, dark, hex), block(systemViolet, accent.dark, hex)].join('\n\n'))
const fallback = [
  block(':root', { '--ds-scrim': shared['--ds-scrim'] }, true),
  block(':root, [data-theme="light"]', light, true),
  block('[data-theme="dark"]', dark, true),
  ...accentBlocks(true),
  systemBlocks(true)
].join('\n\n')
const generated = [
  source,
  marker + '\n' + accentBlocks(false).join('\n\n'),
  systemBlocks(false),
  '@supports not (color: oklch(0 0 0)) {\n' + indent(fallback) + '\n}\n'
].join('\n\n')
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain && process.argv.includes('--write')) writeFileSync(file, generated)
else if (isMain && full !== generated)
  throw Error('Reserva sRGB o tema del sistema desactualizado. Ejecuta make tokens.')

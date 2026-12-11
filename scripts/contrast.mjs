import color from '../color.js'
import { accentPairs, pairs } from './pairs.mjs'
import { themes } from './tokens.mjs'

const { light, dark } = themes
let failed = 0

// Resuelve alias var(--ds-X) recursivamente contra el tema actual.
function resolve(value, props) {
  const alias = String(value).match(/^var\((--ds-[\w-]+)\)$/)
  if (!alias) return value
  return resolve(props[alias[1]], props)
}

for (const theme of [
  ['claro', light],
  ['oscuro', dark]
]) {
  const [name, props] = theme
  console.log(`\n${name}`)
  for (const [fg, bg, min, label, gate, isFuture = false] of [...pairs, ...accentPairs]) {
    const fgResolved = resolve(props[fg], props)
    const bgResolved = resolve(props[bg], props)
    const ratio = color.contrast(fgResolved, bgResolved)
    const ok = color.passes(ratio, min)
    if (gate && !ok && !isFuture) failed += 1
    const mark = !gate ? 'nota' : isFuture && !ok ? 'AVISO' : ok ? 'ok' : 'NO'
    console.log(
      `${mark}  ${ratio.toFixed(2)}  (mín ${min})  ${label}  ${color.hex(fgResolved)} sobre ${color.hex(bgResolved)}${
        isFuture && !ok ? '  ← requisito en v1.0.1' : ''
      }`
    )
  }
}

if (failed) {
  console.error(`\n${failed} pares no llegan.`)
  process.exit(1)
}
console.log('\ncontraste OK')

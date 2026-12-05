import { readFileSync, writeFileSync } from 'node:fs'
import { roles } from './token-roles.mjs'
import { themes } from './tokens.mjs'

const root = new URL('../', import.meta.url)
/**
 *
 * @param name
 */
const read = name => readFileSync(new URL(name, root), 'utf8')
const version = read('VERSION').trim()

/**
 *
 * @param name
 * @param value
 */
const typeOf = (name, value) => {
  if (name.startsWith('--ds-font-')) return 'fontFamily'
  if (name.startsWith('--ds-duration-')) return 'duration'
  if (name === '--ds-ease-out') return 'cubicBezier'
  if (name === '--ds-shadow') return 'shadow'
  if (name.startsWith('--ds-weight-') || name.startsWith('--ds-leading-')) return 'number'
  if (value.startsWith('oklch(') || value.startsWith('var(--ds-')) return 'color'
  return 'dimension'
}

const tokenSet = {}
for (const name of Object.keys(roles)) {
  const light = themes.light[name]
  const dark = themes.dark[name]
  const key = name.slice(5)
  tokenSet[key] = {
    $type: typeOf(name, light),
    $value: light,
    $description: roles[name].papel,
    $extensions: {
      'com.visualmanual.token': name,
      'com.visualmanual.group': roles[name].group,
      'com.visualmanual.dark': dark
    }
  }
}

const json =
  JSON.stringify(
    {
      $schema: 'https://www.designtokens.org/schemas/2025.10/format.json',
      $description: 'VisualManual ' + version + '. Generado desde tokens.css.',
      ds: tokenSet
    },
    null,
    2
  ) + '\n'

const colors = Object.keys(roles).filter(name => typeOf(name, themes.light[name]) === 'color')
const snippet = `/** VisualManual ${version}. Generado desde tokens.css. No editar. */
export const theme = {
  colors: {
${colors.map(name => `    ${JSON.stringify(name.slice(5))}: "var(${name})",`).join('\n')}
  },
  fontFamily: {
    sans: "var(--ds-font-sans)",
    mono: "var(--ds-font-mono)",
  },
  borderRadius: {
    ds: "var(--ds-radius)",
    sm: "var(--ds-radius-sm)",
    pill: "var(--ds-radius-pill)",
  },
};
`

const jsonUrl = new URL('tokens.json', root)
const snippetUrl = new URL('tailwind.snippet.js', root)
if (process.argv.includes('--write')) {
  writeFileSync(jsonUrl, json)
  writeFileSync(snippetUrl, snippet)
} else if (read('tokens.json') !== json || read('tailwind.snippet.js') !== snippet) {
  throw Error(
    'tokens.json o tailwind.snippet.js desactualizados. Ejecuta node scripts/tokens-json.mjs --write'
  )
}

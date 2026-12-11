import assert from 'node:assert/strict'
import { roles } from './token-roles.mjs'
import { themes } from './tokens.mjs'

const colorRoles = {
  background: ['surface.canvas', 'fill'],
  card: ['surface.card', 'fill'],
  popover: ['surface.popover', 'fill'],
  secondary: ['action.secondary.background.default', 'fill'],
  wash: ['surface.hover', 'fill'],
  muted: ['surface.muted', 'fill'],
  scrim: ['surface.scrim', 'fill'],
  foreground: ['text.canvas', 'text'],
  'muted-foreground': ['text.muted', 'text'],
  'card-foreground': ['text.onCard', 'text'],
  'popover-foreground': ['text.onPopover', 'text'],
  'primary-foreground': ['action.primary.text', 'text'],
  'secondary-foreground': ['action.secondary.text', 'text'],
  'destructive-foreground': ['action.destructive.text', 'text'],
  primary: ['action.primary.background.default', 'fill'],
  'primary-hover': ['action.primary.background.hover', 'fill'],
  destructive: ['action.destructive.background.default', 'fill'],
  'destructive-hover': ['action.destructive.background.hover', 'fill'],
  accent: ['accent.background', 'fill'],
  'accent-foreground': ['accent.text', 'text'],
  'accent-soft': ['accent.soft', 'fill'],
  border: ['border.control', 'border'],
  input: ['border.input', 'border'],
  separator: ['border.separator', 'border'],
  ring: ['focus.ring', 'focus'],
  ...Object.fromEntries(
    ['success', 'warning', 'danger', 'info'].flatMap(tone => [
      [tone, ['status.' + tone + '.text', 'text']],
      [tone + '-soft', ['status.' + tone + '.background', 'fill']]
    ])
  )
}

const fixedRoles = {
  measure: ['web', 'size.text.measure', 'measure', 'max-inline-size'],
  shadow: ['shadow', 'elevation.shadow', 'shadow', 'box-shadow'],
  'ease-out': ['cubicBezier', 'motion.easing.out', 'easing', 'transition-timing-function'],
  'control-height': ['dimension', 'size.control.height.default', 'control', 'min-height'],
  'control-height-sm': ['dimension', 'size.control.height.small', 'control', 'min-height'],
  'control-height-lg': ['dimension', 'size.control.height.large', 'control', 'min-height'],
  'target-min': ['dimension', 'size.target.min', 'control', 'min-width/min-height'],
  'focus-width': ['dimension', 'size.focus.width', 'focus', 'outline-width'],
  'focus-offset': ['dimension', 'size.focus.offset', 'focus', 'outline-offset']
}
const families = [
  ['font-', 'fontFamily', 'type.family.', 'typography', 'font-family'],
  ['text-', 'dimension', 'type.size.', 'typography', 'font-size'],
  ['leading-', 'number', 'type.leading.', 'typography', 'line-height'],
  ['weight-', 'fontWeight', 'type.weight.', 'typography', 'font-weight'],
  ['tracking-', 'dimension', 'type.tracking.', 'typography', 'letter-spacing'],
  ['space-', 'dimension', 'space.scale.', 'spacing', 'padding/margin/gap'],
  ['radius', 'dimension', 'size.radius.', 'shape', 'border-radius'],
  ['duration-', 'duration', 'motion.duration.', 'duration', 'transition-duration']
]
const colorProperty = {
  fill: 'background-color',
  text: 'color',
  border: 'border-color',
  focus: 'outline-color'
}

export function aliasOf(value) {
  return value?.match(/^var\((--ds-[\w-]+)\)$/)?.[1]
}

function classify(short) {
  if (Object.hasOwn(colorRoles, short)) {
    const [path, purpose] = colorRoles[short]
    return ['color', 'color.' + path, purpose, colorProperty[purpose]]
  }
  if (Object.hasOwn(fixedRoles, short)) return fixedRoles[short]
  const family = families.find(([prefix]) => short.startsWith(prefix))
  assert(family, 'Token sin clasificación semántica: ' + short)
  const [prefix, type, path, purpose, property] = family
  return [
    type,
    path + (short.slice(prefix.length).replace(/^-/, '') || 'default'),
    purpose,
    property
  ]
}

function tailwindClass(short, type, purpose) {
  if (type === 'color') {
    const utility = { fill: 'bg', text: 'text', border: 'border', focus: 'outline' }[purpose]
    return utility + '-' + short
  }
  if (type === 'fontFamily') return short
  const radii = { radius: 'rounded-ds', 'radius-sm': 'rounded-sm', 'radius-pill': 'rounded-pill' }
  return radii[short]
}

export const tokenRegistry = Object.fromEntries(
  Object.entries(roles).map(([cssVar, role]) => {
    const short = cssVar.slice(5)
    const [type, semanticPath, purpose, property] = classify(short)
    const values = { light: themes.light[cssVar], dark: themes.dark[cssVar] }
    assert(Object.values(values).every(Boolean), 'Falta valor CSS para ' + cssVar)
    const optional = role.estado === 'opcional'
    const scope = optional
      ? 'accent'
      : role.estado === 'reservado'
        ? 'reserved'
        : role.alcance === 'guía'
          ? 'guidance'
          : 'component'
    const modes = optional ? ['light/violet', 'dark/violet'] : ['light', 'dark']
    return [
      cssVar,
      {
        cssVar,
        semanticPath,
        type,
        purpose,
        property,
        scope,
        optional,
        modes,
        status: role.estado,
        description: role.papel,
        values,
        tailwind: tailwindClass(short, type, purpose)
      }
    ]
  })
)

const allPaths = Object.values(tokenRegistry).map(token => token.semanticPath)
assert.equal(new Set(allPaths).size, allPaths.length, 'Rutas semánticas duplicadas')

export function cssTokenValue(cssVar, theme, seen = new Set()) {
  assert(!seen.has(cssVar), 'Ciclo de alias CSS: ' + cssVar)
  const token = tokenRegistry[cssVar]
  assert(token, 'Token CSS desconocido: ' + cssVar)
  const value = token.values[theme]
  const alias = aliasOf(value)
  if (!alias) return value
  assert.equal(tokenRegistry[alias]?.type, token.type, 'Alias CSS con tipo distinto: ' + cssVar)
  return cssTokenValue(alias, theme, new Set([...seen, cssVar]))
}

const numeric = '[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)'
const amount = (raw, units, zeroUnit) => {
  if (raw === '0' && zeroUnit) return { value: 0, unit: zeroUnit }
  const match = raw.match(new RegExp(`^(${numeric})(${units})$`))
  assert(match, 'Magnitud CSS no admitida: ' + raw)
  return { value: Number(match[1]), unit: match[2] }
}
const dimension = raw => amount(raw, 'px|rem|em', 'px')

function parseColor(raw) {
  const match = raw.match(
    new RegExp(
      `^oklch\\((${numeric})(%?)\\s+(${numeric})\\s+(${numeric})(?:\\s*\\/\\s*(${numeric})(%?))?\\)$`
    )
  )
  assert(match, 'Color no admitido: ' + raw)
  const [, lightness, percent, chroma, hue, alpha, alphaPercent] = match
  return {
    colorSpace: 'oklch',
    components: [Number(lightness) / (percent ? 100 : 1), Number(chroma), Number(hue)],
    alpha: alpha === undefined ? 1 : Number(alpha) / (alphaPercent ? 100 : 1)
  }
}

function parseShadow(raw) {
  const match = raw.match(/^(\S+)\s+(\S+)\s+(\S+)(?:\s+([^\s(]+))?\s+(oklch\(.+\))$/)
  assert(match, 'Sombra no admitida: ' + raw)
  const [, x, y, blur, spread = '0', color] = match
  return {
    color: parseColor(color),
    offsetX: dimension(x),
    offsetY: dimension(y),
    blur: dimension(blur),
    spread: dimension(spread)
  }
}

export function dtcgValue(token, theme) {
  const raw = token.values[theme]
  const alias = aliasOf(raw)
  if (alias) {
    cssTokenValue(token.cssVar, theme)
    return '{' + tokenRegistry[alias].semanticPath + '}'
  }
  switch (token.type) {
    case 'dimension':
      return dimension(raw)
    case 'duration':
      return amount(raw, 'ms|s')
    case 'color':
      return parseColor(raw)
    case 'number':
    case 'fontWeight': {
      assert.match(raw, new RegExp(`^${numeric}$`), token.cssVar)
      return Number(raw)
    }
    case 'fontFamily':
      return raw.split(',').map(name => name.trim().replace(/^["'](.*)["']$/, '$1'))
    case 'cubicBezier': {
      const match = raw.match(/^cubic-bezier\(([^)]+)\)$/)
      assert(match, token.cssVar)
      const points = match[1].split(',').map(Number)
      assert(points.length === 4 && points.every(Number.isFinite), token.cssVar)
      return points
    }
    case 'shadow':
      return parseShadow(raw)
    default:
      throw Error('Tipo DTCG desconocido: ' + token.type)
  }
}

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import catalog from '../catalog-logic.js'
import color from '../color.js'
import { tailwindSlot, tokenRegistry } from './token-data.mjs'
import { themes } from './tokens.mjs'
import { PATHS, THRESHOLDS } from './utils/constants.mjs'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
// El snippet no declara tipo de módulo en package.json; el data URL lo evalúa
// como ESM sin activar el aviso de reinterpretación de Node.
const { theme: tailwindTheme } = await import(
  'data:text/javascript,' + encodeURIComponent(read('tailwind.snippet.js'))
)

assert.equal(color.contrast('#000000', '#ffffff').toFixed(2), '21.00')
assert.equal(color.contrast('#ffffff', '#000000').toFixed(2), '21.00')
assert.equal(color.hex('oklch(0 0 0)'), '#000000')
assert.equal(color.hex('#336699'), '#336699')
assert.equal(color.hex('oklch(0.5 0 0 / 50%)').length, 9)
assert.equal(color.passes(THRESHOLDS.CONTRAST_TEXT, THRESHOLDS.CONTRAST_TEXT), true)
assert.equal(color.passes(THRESHOLDS.CONTRAST_TEXT - 1e-6, THRESHOLDS.CONTRAST_TEXT), true)
assert.equal(color.passes(THRESHOLDS.CONTRAST_TEXT - 2e-6, THRESHOLDS.CONTRAST_TEXT), false)
assert.throws(() => color.hex('rojo'), /Color sin reconocer/)

for (const key of ['--ds-destructive', '--ds-destructive-hover', '--ds-destructive-foreground']) {
  assert.equal(themes.light[key], themes.dark[key], key + ' distinto en claro y oscuro')
}

for (const file of ['docs.css', 'components.css']) {
  postcss.parse(read(file)).walkDecls('box-shadow', decl => {
    assert.equal(decl.value, 'var(--ds-shadow)', file + ' ' + decl.parent.selector)
  })
}

const chrome = postcss.parse(read('docs.css'))
chrome.walkRules(rule => {
  if (
    !/\.(?:docs-header|header-tools|mark|segment|rail|chapter-title|preview-theme|preview-frame|is-following)\b/.test(
      rule.selector
    )
  )
    return
  rule.walkDecls(decl => {
    assert.equal(decl.value.includes('--ds-accent'), false, rule.selector + ' usa acento')
  })
})

assert.equal(catalog.resolvedTheme('dark', false), 'dark')
assert.equal(catalog.resolvedTheme('light', true), 'light')
assert.equal(catalog.resolvedTheme('system', true), 'dark')
assert.equal(catalog.resolvedTheme('system', false), 'light')
assert.equal(catalog.resolvedTheme('otro', false), 'light')

const passes = (value, min) => value >= min
assert.equal(catalog.passLabel(4, 0, passes), '')
assert.equal(catalog.passLabel(THRESHOLDS.CONTRAST_TEXT, THRESHOLDS.CONTRAST_TEXT, passes), 'pasa')
assert.equal(catalog.passLabel(4.4, THRESHOLDS.CONTRAST_TEXT, passes), 'no llega')

assert.equal(catalog.classList('ds-button', false, 'ds-button--sm'), 'ds-button ds-button--sm')
assert.equal(catalog.attr('disabled', true), ' disabled')
assert.equal(catalog.attr('disabled', false), '')

assert.equal(catalog.sliderState('%', 61, 16).output, '61%')
assert.deepEqual(catalog.sliderState('ch', 68, 16), { output: '68 caracteres', width: '68ch' })
assert.equal(catalog.sliderState('scale', 100, 16).output, '100% · 16 px')
assert.equal(catalog.sliderState('scale', 150, 20).output, '150% · 30 px')
assert.equal(catalog.sliderState('grid', 370, 16).value, 360)
assert.equal(catalog.sliderState('grid', 390, 16).value, 390)
assert.equal(catalog.sliderState('grid', 790, 16).value, 800)
assert.equal(catalog.sliderState('grid', 1100, 16).output, '1100 px')

const borderToken = {
  name: '--ds-border',
  type: 'color',
  value: 'oklch(0 0 0)',
  hex: '#000000',
  tailwind: 'border-border'
}
assert.equal(catalog.tokenCopyText('css', borderToken), '--ds-border')
assert.equal(catalog.tokenCopyText('reference', borderToken), 'var(--ds-border)')
assert.equal(catalog.tokenCopyText('hex', borderToken), '#000000')
assert.equal(catalog.tokenCopyText('rgb', borderToken), 'rgb(0 0 0)')
assert.equal(catalog.tokenCopyText('tailwind', borderToken), 'border-border')
assert.equal(catalog.tokenCopyText('hex', { ...borderToken, hex: '' }), null)
assert.equal(catalog.tokenCopyText('tailwind', { ...borderToken, value: 'var(--ds-base)' }), null)
const spaceToken = {
  name: '--ds-space-4',
  type: 'dimension',
  value: '1rem',
  rootSize: 20,
  tailwind: tokenRegistry['--ds-space-4'].tailwind
}
assert.equal(catalog.tokenCopyText('hex', spaceToken), null)
assert.equal(catalog.tokenCopyText('tailwind', spaceToken), 'p-space-4')
assert.equal(catalog.tokenCopyText('px', spaceToken), '20px')
assert.equal(catalog.tokenCopyText('rem', spaceToken), '1rem')

// Adaptador Tailwind: claves estables, valores por variable y tipografía con
// el interlineado y el peso del sistema.
for (const [cssVar, tailwind] of [
  ['--ds-text-base', 'text-base'],
  ['--ds-control-height', 'h-control'],
  ['--ds-shadow', 'shadow-ds'],
  ['--ds-duration-fast', 'duration-fast'],
  ['--ds-ease-out', 'ease-out']
]) {
  assert.equal(tokenRegistry[cssVar].tailwind, tailwind, cssVar)
}
assert.equal(tailwindTheme.spacing['space-4'], 'var(--ds-space-4)')
assert.equal(tailwindTheme.height.control, 'var(--ds-control-height)')
assert.equal(tailwindTheme.height['target-min'], 'var(--ds-target-min)')
assert.equal(tailwindTheme.fontWeight.semibold, 'var(--ds-weight-semibold)')
assert.equal(tailwindTheme.boxShadow.ds, 'var(--ds-shadow)')
assert.equal(tailwindTheme.transitionDuration.fast, 'var(--ds-duration-fast)')
assert.equal(tailwindTheme.transitionTimingFunction.out, 'var(--ds-ease-out)')
assert.deepEqual(tailwindTheme.fontSize.base, [
  'var(--ds-text-base)',
  { lineHeight: 'var(--ds-leading-body)', fontWeight: 'var(--ds-weight-regular)' }
])
assert.deepEqual(tailwindTheme.fontSize.xl, [
  'var(--ds-text-xl)',
  { lineHeight: 'var(--ds-leading-heading)', fontWeight: 'var(--ds-weight-semibold)' }
])
for (const [group, entries] of Object.entries(tailwindTheme)) {
  for (const [key, value] of Object.entries(entries)) {
    const raw = Array.isArray(value) ? value[0] : value
    assert.match(raw, /^var\(--ds-[\w-]+\)$/, group + '.' + key)
  }
}
for (const [key, [, options]] of Object.entries(tailwindTheme.fontSize)) {
  assert.match(options.lineHeight, /^var\(--ds-leading-[\w-]+\)$/, key)
  assert.match(options.fontWeight, /^var\(--ds-weight-[\w-]+\)$/, key)
}
// El mapeo de letter-spacing es genérico: no exige que el token exista todavía.
assert.deepEqual(
  tailwindSlot({
    cssVar: '--ds-tracking-label',
    type: 'dimension',
    purpose: 'typography',
    property: 'letter-spacing'
  }),
  { group: 'letterSpacing', key: 'label' }
)

const tokenIndex = JSON.parse(read('tokens.index.json'))
for (const cssVar of ['--ds-accent', '--ds-accent-foreground', '--ds-accent-soft']) {
  assert.equal(
    tokenIndex.byCssVar[cssVar].sourcePath,
    'internal.accent.' + cssVar.slice(5),
    cssVar + ' sin ruta de la fuente interna'
  )
}
assert.equal(tokenIndex.byCssVar['--ds-border'].sourcePath, undefined)
const baseTokens = JSON.parse(read('tokens.json'))
assert(baseTokens.internal.accent.accent, 'tokens.json sin fuente interna del acento')
const violet = JSON.parse(read('tokens.resolver.json')).modifiers.accent.contexts.violet[0]
assert.equal(violet.color.accent.background.$value, '{internal.accent.accent}')

assert.equal(
  catalog.rowMatches({
    hay: '--ds-border borde',
    rowGroup: 'Bordes y foco',
    query: 'borde',
    group: '',
    contrast: '',
    mark: ''
  }),
  true
)
assert.equal(
  catalog.rowMatches({
    hay: '--ds-border',
    rowGroup: 'Bordes y foco',
    query: 'tipo',
    group: '',
    contrast: '',
    mark: ''
  }),
  false
)
assert.equal(
  catalog.rowMatches({
    hay: '--ds-border',
    rowGroup: 'Bordes y foco',
    query: '',
    group: 'Tipo',
    contrast: '',
    mark: ''
  }),
  false
)
assert.equal(
  catalog.rowMatches({
    hay: '--ds-border',
    rowGroup: 'Bordes y foco',
    query: '',
    group: '',
    contrast: 'pasa',
    mark: 'no llega'
  }),
  false
)
assert.equal(
  catalog.rowMatches({
    hay: '--ds-border',
    rowGroup: 'Bordes y foco',
    query: '  BORDE ',
    group: 'Bordes y foco',
    contrast: 'pasa',
    mark: 'pasa'
  }),
  true
)

const sample = [
  ...Array.from({ length: 10 }, (_, i) => ({
    title: '--ds-t' + i,
    href: '#t' + i,
    group: 'Tokens',
    kind: 'papel'
  })),
  { title: 'Botón', href: 'componentes.html#boton', group: 'Piezas', kind: '' },
  { title: 'Campo', href: 'componentes.html#campo', group: 'Piezas', kind: '' },
  { title: 'Botón', href: 'componentes.html#boton', group: 'Secciones', kind: '' }
]
const emptyQuery = catalog.searchResults(sample, '')
assert.equal(
  emptyQuery.filter(block => block.type === 'item' && block.group === 'Tokens').length,
  8
)
assert.equal(
  emptyQuery[0],
  emptyQuery.find(block => block.type === 'group')
)
assert.equal(emptyQuery.find(block => block.type === 'group').title, 'Tokens')
const boton = catalog.searchResults(sample, 'bot')
assert.deepEqual(
  boton.filter(block => block.type === 'item').map(block => block.group),
  ['Piezas']
)
assert.equal(catalog.searchResults(sample, 'boton').filter(item => item.type === 'item').length, 1)
assert.equal(catalog.searchResults(sample, 'zzzz').length, 0)
assert.equal(
  catalog.searchResults(sample, 'papel').some(block => block.kind === 'papel'),
  true
)

assert.deepEqual(catalog.highlight('Botón', ''), [{ text: 'Botón', match: false }])
assert.deepEqual(catalog.highlight('Botón', 'bot'), [
  { text: 'Bot', match: true },
  { text: 'ón', match: false }
])
assert.deepEqual(catalog.highlight('--ds-border', 'ds-'), [
  { text: '--', match: false },
  { text: 'ds-', match: true },
  { text: 'border', match: false }
])

assert.equal(catalog.nextIndex(-1, 3, 'ArrowDown'), 0)
assert.equal(catalog.nextIndex(0, 3, 'ArrowDown'), 1)
assert.equal(catalog.nextIndex(2, 3, 'ArrowDown'), 0)
assert.equal(catalog.nextIndex(0, 3, 'ArrowUp'), 2)
assert.equal(catalog.nextIndex(-1, 3, 'ArrowUp'), 2)
assert.equal(catalog.nextIndex(1, 3, 'Home'), 0)
assert.equal(catalog.nextIndex(0, 3, 'End'), 2)
assert.equal(catalog.nextIndex(0, 0, 'ArrowDown'), -1)
assert.equal(catalog.nextIndex(1, 3, 'Enter'), 1)

assert.equal(catalog.activeSectionId(['a', 'b', 'c'], [100, 400, 800], 0), '')
assert.equal(catalog.activeSectionId(['a', 'b', 'c'], [100, 400, 800], 100), 'a')
assert.equal(catalog.activeSectionId(['a', 'b', 'c'], [100, 400, 800], 450), 'b')
assert.equal(catalog.activeSectionId(['a', 'b', 'c'], [100, 400, 800], 900), 'c')
assert.equal(catalog.activeSectionId([], [], 10), '')
assert.equal(catalog.activeSectionId(['a'], [40], Number.NaN), '')
assert.equal(catalog.pageName('/'), 'index.html')
assert.equal(catalog.pageName('/componentes.html'), 'componentes.html')
assert.equal(catalog.pageName('/docs/uso.html'), 'uso.html')
assert.equal(catalog.linkTargets('#boton', '/componentes.html', 'boton'), true)
assert.equal(catalog.linkTargets('componentes.html#boton', '/componentes.html', 'boton'), true)
assert.equal(catalog.linkTargets('index.html#principios', '/', 'principios'), true)
assert.equal(catalog.linkTargets('componentes.html#boton', '/uso.html', 'boton'), false)
assert.equal(catalog.linkTargets('#boton', '/componentes.html', ''), false)
assert.equal(catalog.linkTargets('fundamentos.html#tokens', '/fundamentos.html', 'color'), false)
assert.equal(catalog.samePageId('#campo', '/componentes.html'), 'campo')
assert.equal(catalog.samePageId('componentes.html#campo', '/componentes.html'), 'campo')
assert.equal(catalog.samePageId('componentes.html#campo', '/uso.html'), '')
assert.equal(catalog.samePageId('uso.html', '/uso.html'), '')
assert.equal(catalog.samePageId('#', '/'), '')
assert.equal(catalog.samePageId('https://visualmanual.alexendros.dev/#empieza', '/'), '')
assert.equal(catalog.copyFace(false), 'Copiar')
assert.equal(catalog.copyFace(true), 'Copiado')
assert.equal(catalog.copyName(false), 'Copiar código')
assert.equal(catalog.copyName(true), 'Código copiado')
assert.equal(catalog.collapseRail(true), false)
assert.equal(catalog.collapseRail(false), true)

const botonPiece = {
  variant: ['primary', 'destructive'],
  size: ['', 'sm', 'lg'],
  state: ['', 'focus', 'disabled']
}
const botonDefaults = { variant: 'primary', size: '', state: '' }
assert.equal(
  catalog.pieceSearch(
    { id: 'boton', variant: 'destructive', size: 'sm', state: 'focus' },
    botonDefaults
  ),
  'pieza=boton&variante=destructive&tamano=sm&estado=focus'
)
assert.equal(
  catalog.pieceSearch({ id: 'boton', variant: 'primary', size: '', state: '' }, botonDefaults),
  ''
)
assert.equal(
  catalog.pieceSearch({ id: '', variant: 'destructive', size: '', state: '' }, botonDefaults),
  ''
)
assert.equal(
  catalog.pieceSearch(
    { id: 'campo', variant: 'textarea', size: '', state: 'error' },
    { variant: 'input', size: '', state: '' }
  ),
  'pieza=campo&variante=textarea&estado=error'
)
assert.deepEqual(
  catalog.pieceFromSearch('?pieza=boton&variante=destructive&tamano=sm&estado=focus', {
    boton: botonPiece
  }),
  { id: 'boton', variant: 'destructive', size: 'sm', state: 'focus' }
)
assert.deepEqual(
  catalog.pieceFromSearch('estado=disabled&pieza=boton&variante=no-existe', { boton: botonPiece }),
  { id: 'boton', variant: '', size: '', state: 'disabled' }
)
assert.equal(
  catalog.pieceFromSearch('?pieza=ausente&variante=destructive', { boton: botonPiece }),
  null
)
assert.equal(catalog.pieceFromSearch('', { boton: botonPiece }), null)
assert.equal(catalog.pieceFromSearch('?variante=destructive', { boton: botonPiece }), null)
assert.equal(
  catalog.pieceSearch(
    catalog.pieceFromSearch('estado=disabled&pieza=boton&variante=no-existe', {
      boton: botonPiece
    }),
    botonDefaults
  ),
  'pieza=boton&estado=disabled'
)
assert.equal(
  catalog.pieceSummary(['Eliminar', 'Pequeño', 'Foco'], true),
  'Muestra: Eliminar, Pequeño, Foco.'
)
assert.equal(catalog.pieceSummary(['Principal', 'Normal', 'Reposo'], false), '')
assert.equal(catalog.cotaLabel('alto', { height: 35.6 }), '36 px')
assert.equal(catalog.cotaLabel('radio', { height: 36, radius: 8 }), 'r 8')
assert.equal(catalog.cotaLabel('radio', { height: 24, radius: 999 }), 'píldora')
assert.equal(catalog.cotaLabel('anillo', { outlineWidth: 2 }), '2 px')
assert.equal(catalog.cotaLabel('radio', { height: 36, radius: NaN }), '')
assert.equal(catalog.cotaLabel('otra', { height: 36 }), '')
assert.equal(catalog.pieceSummary(['', 'Pequeño'], true), 'Muestra: Pequeño.')
assert.equal(
  catalog.pieceIsCustom({ variant: 'destructive', size: 'sm', state: 'focus' }, botonDefaults),
  true
)
assert.equal(
  catalog.pieceIsCustom({ variant: 'primary', size: '', state: '' }, botonDefaults),
  false
)
assert.equal(catalog.pieceIsCustom({ variant: 'primary' }, botonDefaults), false)
assert.equal(catalog.pieceIsCustom(null, { variant: '', size: '', state: '' }), false)
assert.equal(catalog.pieceIsCustom(null, botonDefaults), true)
assert.equal(catalog.formatPieceHtml(''), '')
assert.equal(
  catalog.formatPieceHtml('  <button type="button" class="ds-button">Guardar</button>  '),
  '<button type="button" class="ds-button">Guardar</button>'
)
assert.equal(
  catalog.formatPieceHtml(catalog.pieceHtml('campo', 'textarea', '', 'error')),
  [
    '<label class="ds-field">',
    '  <span>Nota</span>',
    '  <textarea class="ds-textarea" aria-invalid="true">Una línea de contexto.</textarea>',
    '</label>'
  ].join('\n')
)
assert.equal(
  catalog.formatPieceHtml(catalog.pieceHtml('campo', 'input', '', '')),
  [
    '<label class="ds-field">',
    '  <span>Origen</span>',
    '  <input class="ds-input" type="text">',
    '</label>'
  ].join('\n')
)
assert.equal(
  catalog.formatPieceHtml(catalog.pieceHtml('campo', 'input', 'sm', '')),
  [
    '<label class="ds-field">',
    '  <span>Origen</span>',
    '  <input class="ds-input ds-input--sm" type="text">',
    '</label>'
  ].join('\n')
)
assert.equal(
  catalog.formatPieceHtml(catalog.pieceHtml('campo', 'textarea', 'lg', '')),
  [
    '<label class="ds-field">',
    '  <span>Nota</span>',
    '  <textarea class="ds-textarea ds-textarea--lg">Una línea de contexto.</textarea>',
    '</label>'
  ].join('\n')
)
assert.match(
  catalog.pieceHtml('campo', 'select', 'sm', 'disabled'),
  /class="ds-select ds-select--sm" disabled/
)
assert.doesNotMatch(catalog.pieceHtml('campo', 'input', '', ''), /--sm|--lg/)
assert.equal(
  catalog.formatPieceHtml(
    '<div class="ds-tabs"><div role="tablist"><button type="button">Lista</button></div></div>'
  ),
  [
    '<div class="ds-tabs">',
    '  <div role="tablist">',
    '    <button type="button">Lista</button>',
    '  </div>',
    '</div>'
  ].join('\n')
)

for (const file of PATHS.PAGES) {
  assert.match(read(file), /id="abrir-busqueda"[^>]*aria-keyshortcuts="Control\+K"/)
}

const html = read('componentes.html')
const controls = new Map()
for (const match of html.matchAll(
  /data-piece-id="([^"]+)" data-piece-control="([^"]+)"[^>]*>[\s\S]*?<\/select>/g
)) {
  const options = [...match[0].matchAll(/<option value="([^"]*)"/g)].map(item => item[1])
  if (!controls.has(match[1])) controls.set(match[1], {})
  controls.get(match[1])[match[2]] = options
}
assert.equal(controls.size, 9, 'Faltan controles de pieza')
for (const [id, groups] of controls) {
  const variants = groups.variant || ['']
  const sizes = groups.size || ['']
  const states = groups.state || ['']
  for (const variant of variants) {
    for (const size of sizes) {
      for (const state of states) {
        const markup = catalog.pieceHtml(id, variant, size, state)
        assert.match(markup, /<[a-z]+/, id + ' ' + variant + ' ' + size + ' ' + state)
        if (state === 'disabled') assert.match(markup, /disabled/)
        if (state === 'busy') assert.match(markup, /aria-busy="true"/)
        if (state === 'error') assert.match(markup, /aria-invalid="true"/)
        if (variant === 'destructive') assert.match(markup, /ds-button--destructive/)
        if (variant === 'alert' && state === 'danger') assert.match(markup, /role="status"/)
      }
    }
  }
}
for (const [id, needle] of [
  ['glosario-pieza', 'ds-button--link'],
  ['progreso', 'ds-progress'],
  ['revelar', 'ds-details']
]) {
  assert.match(catalog.pieceHtml(id), new RegExp(needle))
  assert.match(html, new RegExp('id="' + id + '"[\\s\\S]*' + needle))
}
assert.match(catalog.pieceHtml('boton', 'primary', '', 'busy'), /disabled aria-busy="true"/)
assert.match(
  catalog.pieceHtml('boton', 'icon', 'sm', ''),
  /class="ds-button ds-button--icon ds-button--sm" aria-label="Cerrar"/
)
assert.doesNotMatch(catalog.pieceHtml('boton', 'icon', '', ''), />[^<]+<\/button>/)
assert.match(
  catalog.pieceHtml('boton', 'icon', 'lg', 'busy'),
  /class="ds-button ds-button--icon ds-button--lg" aria-label="Cerrar" disabled aria-busy="true"/
)
assert.equal(
  catalog.pieceHtml('boton', 'accent', '', ''),
  '<button type="button" class="ds-button ds-button--accent">Destacar</button>'
)
assert.match(
  catalog.pieceHtml('boton', 'accent', 'lg', 'hover'),
  /class="ds-button ds-button--accent ds-button--lg is-hover"/
)
assert.match(catalog.pieceHtml('eleccion', 'check', '', 'partial'), /data-indeterminate/)
assert.match(catalog.pieceHtml('eleccion', 'check', '', 'partial'), /class="ds-checkbox"/)
assert.match(html, /<progress class="ds-progress" max="100">/)
assert.match(html, /data-indeterminate/)
assert.doesNotMatch(catalog.pieceHtml('insignia', 'alert', '', 'neutral'), /ds-alert--/)
assert.match(
  catalog.pieceHtml('insignia', 'alert', '', 'info', { announcement: 'assertive' }),
  /ds-alert--info" role="alert"/
)
assert.doesNotMatch(
  catalog.pieceHtml('insignia', 'alert', '', 'danger', { announcement: 'none' }),
  /role=/
)
for (const [piece, variant] of [
  ['campo', 'select'],
  ['eleccion', 'switch']
]) {
  const rest = catalog.pieceHtml(piece, variant, '', '')
  const focus = catalog.pieceHtml(piece, variant, '', 'focus')
  assert.doesNotMatch(rest, /is-focus/)
  assert.match(focus, /is-focus/)
}
assert.equal(catalog.pieceHtml('ausente'), '')

const exported = [
  'resolvedTheme',
  'passLabel',
  'classList',
  'attr',
  'pieceHtml',
  'sliderState',
  'tokenCopyText',
  'rowMatches',
  'searchResults',
  'highlight',
  'nextIndex',
  'activeSectionId',
  'pageName',
  'linkTargets',
  'samePageId',
  'copyFace',
  'copyName',
  'collapseRail',
  'pieceSearch',
  'pieceFromSearch',
  'pieceSummary',
  'pieceIsCustom',
  'formatPieceHtml'
]
for (const name of exported) assert.equal(typeof catalog[name], 'function', name)

console.log(
  'Comportamiento OK · color, piezas, búsqueda, filtros, tema, riel, aterrizaje, copia, muestra y ficha.'
)

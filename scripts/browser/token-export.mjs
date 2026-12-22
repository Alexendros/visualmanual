import assert from 'node:assert/strict'

// Consumidor de los archivos publicados. Resuelve el documento, sin usar el generador.
function resolveDocument(base, resolver, choices) {
  function merge(target, source) {
    for (const [key, value] of Object.entries(source)) {
      if (key.startsWith('$')) continue
      if (Object.hasOwn(value, '$value')) target[key] = value
      else merge((target[key] ??= {}), value)
    }
  }
  const output = {}
  for (const entry of resolver.resolutionOrder) {
    const [, group, key] = entry.$ref.split('/')
    const node = resolver[group][key]
    const layers = group === 'sets' ? node.sources : node.contexts[choices[key]]
    for (const layer of layers) {
      if (layer.$ref) assert.equal(layer.$ref, 'tokens.json')
      merge(output, layer.$ref ? base : layer)
    }
  }
  const tokens = new Map()
  function collect(group, prefix = '') {
    for (const [name, node] of Object.entries(group)) {
      const path = prefix + name
      if (Object.hasOwn(node, '$value')) tokens.set(path, node)
      else collect(node, path + '.')
    }
  }
  collect(output)
  return tokens
}

function dereference(tokens, path, seen = new Set()) {
  assert(!seen.has(path), 'Ciclo DTCG: ' + path)
  const token = tokens.get(path)
  assert(token, 'Referencia DTCG sin destino: ' + path)
  const alias = typeof token.$value === 'string' && token.$value.match(/^\{(.+)\}$/)
  if (!alias) return token
  const target = dereference(tokens, alias[1], new Set([...seen, path]))
  assert.equal(target.$type, token.$type, 'Alias DTCG con tipo distinto: ' + path)
  return target
}

const amount = ({ value, unit }) => String(value) + unit
const color = value => `${value.colorSpace}(${value.components.join(' ')} / ${value.alpha ?? 1})`

function portableValue(token) {
  const { $type, $value: value } = token
  switch ($type) {
    case 'dimension':
    case 'duration':
      return amount(value)
    case 'color':
      return color(value)
    case 'fontFamily':
      return value.map(word => (/\s/.test(word) ? JSON.stringify(word) : word)).join(', ')
    case 'fontWeight':
    case 'number':
      return String(value)
    case 'cubicBezier':
      return `cubic-bezier(${value.join(', ')})`
    case 'shadow':
      return (
        [value.offsetX, value.offsetY, value.blur, value.spread].map(amount).join(' ') +
        ' ' +
        color(value.color)
      )
    default:
      throw Error('Tipo inesperado en el paquete: ' + $type)
  }
}

const properties = {
  color: 'color',
  dimension: 'maxWidth',
  fontFamily: 'fontFamily',
  fontWeight: 'fontWeight',
  number: 'lineHeight',
  cubicBezier: 'transitionTimingFunction',
  duration: 'transitionDuration',
  shadow: 'boxShadow',
  web: 'maxWidth'
}

// Un tracking negativo o un ancho de letra no son valores válidos de max-width.
const propertyFor = (name, type) => {
  if (name.startsWith('--ds-tracking-')) return 'letterSpacing'
  if (name.startsWith('--ds-stretch-')) return 'fontStretch'
  return properties[type]
}

export async function checkTokenExport({ browser, site, version }) {
  const context = await browser.newContext({ reducedMotion: 'no-preference' })
  try {
    const page = await context.newPage()
    const assets = ['tokens.json', 'tokens.resolver.json', 'tokens.index.json'].map(async file => {
      const response = await page.request.get(site.url + '/' + version + '/' + file)
      assert.equal(response.status(), 200, file)
      return response.json()
    })
    const [base, resolver, index] = await Promise.all(assets)
    assert.equal(Object.keys(index.byCssVar).length, 88)
    for (const theme of ['light', 'dark']) {
      for (const accent of ['none', 'violet']) {
        await page.goto(site.url + '/' + version + '/starter.html')
        const tokens = resolveDocument(base, resolver, { theme, accent })
        const rows = Object.entries(index.byCssVar).map(([name, meta]) => {
          assert.equal(index.bySemanticPath[meta.semanticPath], name)
          if (meta.optional && accent === 'none') {
            assert(!tokens.has(meta.semanticPath))
            return { name }
          }
          if (meta.type === 'web') {
            const css = base.$extensions['com.visualmanual.web'][meta.semanticPath].value
            return { name, css, property: propertyFor(name, 'web') }
          }
          const resolved = dereference(tokens, meta.semanticPath)
          assert.equal(resolved.$type, meta.type, name)
          return { name, css: portableValue(resolved), property: propertyFor(name, meta.type) }
        })
        const mismatches = await page.evaluate(
          ({ theme, accent, rows }) => {
            document.documentElement.dataset.theme = theme
            if (accent !== 'none') document.documentElement.dataset.accent = accent
            const root = getComputedStyle(document.documentElement)
            const probe = document.createElement('span')
            document.body.append(probe)
            const compute = (property, value) => {
              probe.style[property] = ''
              probe.style[property] = value
              if (!probe.style[property]) return ''
              return getComputedStyle(probe)[property].replaceAll('"', '').replaceAll("'", '')
            }
            return rows.flatMap(({ name, css, property }) => {
              const actual = root.getPropertyValue(name).trim()
              if (!property) return actual ? [name + ' debería estar ausente'] : []
              const actualValue = compute(property, actual)
              const expected = compute(property, css)
              return actualValue && actualValue === expected
                ? []
                : [name + ': ' + actual + ' ≠ ' + css]
            })
          },
          { theme, accent, rows }
        )
        assert.deepEqual(mismatches, [], theme + ' / ' + accent)
      }
    }

    await page.goto(site.url + '/componentes.html')
    const expected = {
      migas: {
        direct: [
          '--ds-space-2',
          '--ds-foreground',
          '--ds-muted-foreground',
          '--ds-focus-width',
          '--ds-ring',
          '--ds-focus-offset',
          '--ds-duration-base',
          '--ds-ease-out'
        ],
        composed: [],
        inherited: ['--ds-font-sans', '--ds-leading-body']
      },
      utilidades: {
        direct: [
          '--ds-font-sans',
          '--ds-text-base',
          '--ds-leading-body',
          '--ds-focus-width',
          '--ds-ring',
          '--ds-focus-offset'
        ],
        composed: ['--ds-foreground'],
        inherited: []
      }
    }
    for (const [piece, expectedKinds] of Object.entries(expected)) {
      const counts = Object.values(expectedKinds).map(tokens => tokens.length)
      for (const [kind, names] of Object.entries(expectedKinds)) {
        const indexed = Object.entries(index.byCssVar)
          .filter(([, token]) => token.components[piece] === kind)
          .map(([name]) => name)
        assert.deepEqual(indexed.sort(), names.sort(), piece + ' / ' + kind)
      }
      const totals = await page.locator(`[data-usage-piece="${piece}"] td`).evaluateAll(cells => {
        const totals = [0, 0, 0]
        for (const cell of cells)
          cell.textContent.split('/').forEach((value, i) => {
            totals[i] += Number(value)
          })
        return totals
      })
      assert.deepEqual(totals, counts, piece + ': matriz')
      const row = page
        .locator('#mapa table')
        .getByRole('row')
        .filter({ has: page.locator(`th a[href="#${piece}"]`) })
        .first()
      assert.equal(
        await row.locator('td').last().textContent(),
        counts.join(' / '),
        piece + ': ficha'
      )
    }
    console.log('Tokens OK · 4 modos, aliases, índice y dos recuentos independientes.')
  } finally {
    await context.close()
  }
}

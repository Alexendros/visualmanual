import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8')
const registry = JSON.parse(read('componentes.registry.json'))
const types = new Set(['component', 'variant', 'part', 'pattern', 'utility'])
const slug = /^[a-z][a-z0-9-]*$/
const present = value => typeof value === 'string' && value.trim().length > 0
const strings = list => Array.isArray(list) && list.length > 0 && list.every(present)

function index(records, name) {
  const keys = new Map()
  for (const record of records) {
    assert.match(record.id, slug, name)
    assert(!keys.has(record.id), `${name} repetido: ${record.id}`)
    keys.set(record.id, record)
  }
  return keys
}

assert.equal(registry.version, 1)
const families = index(registry.familias, 'Familia')
const groups = index(registry.grupos, 'Ficha')
const units = index(registry.unidades, 'Contrato')
const classes = new Set()
const css = read('components.css')
const sprites = read('icons.svg')

for (const unit of units.values()) {
  const error = 'Contrato ' + unit.id
  assert(types.has(unit.type) && groups.has(unit.group), error)
  assert([unit.name, unit.example, unit.keyboard, unit.aria].every(present), error)
  assert(strings(unit.states) && strings(unit.tests) && strings(unit.aliases), error)
  assert(unit.tests.includes('contrato-' + unit.id), error + ': prueba independiente ausente')
  assert.match(unit.cssClass, /^ds-[a-z][a-z0-9-]*$/)
  assert(!classes.has(unit.cssClass), error + ': clase duplicada')
  classes.add(unit.cssClass)
  assert.match(css, new RegExp(`\\.${unit.cssClass}(?![a-z0-9-])`), error + ': CSS ausente')
  assert(
    unit.example
      .match(/class="([^"]+)"/g)
      ?.some(attribute => attribute.slice(7, -1).split(' ').includes(unit.cssClass)),
    error + ': ejemplo sin su clase'
  )
  if (unit.type === 'variant') {
    const parent = units.get(unit.of)
    assert(
      parent && parent.group === unit.group && parent.type !== 'variant',
      error + ': base inválida'
    )
  }
  for (const dependency of ['symbols', 'js']) {
    assert(
      unit[dependency] === undefined || strings(unit[dependency]),
      error + ': dependencia inválida'
    )
  }
  for (const symbol of unit.symbols ?? []) {
    assert(sprites.includes(`id="${symbol}"`), error + ': símbolo ausente')
  }
}

export const contracts = [...units.values()]
export const catalog = {
  version: registry.version,
  familias: registry.familias,
  piezas: registry.grupos.map(group => {
    assert(families.has(group.familia), 'Familia desconocida: ' + group.familia)
    // La plantilla usa una clase de página, ajena al inventario histórico de raíces de piezas.
    const members = contracts.filter(
      unit => unit.group === group.id && unit.type !== 'variant' && unit.id !== 'starter'
    )
    assert(members.length, 'Ficha vacía: ' + group.id)
    return { ...group, clases: members.map(unit => unit.cssClass.slice(3)) }
  })
}

export function syncLegacyCatalog(write) {
  const output = JSON.stringify(catalog, null, 2) + '\n'
  const destination = new URL('piezas.json', root)
  if (write) writeFileSync(destination, output)
  else assert.equal(read('piezas.json'), output, 'piezas.json desactualizado. Ejecuta make build.')
}

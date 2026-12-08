import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8')
const registry = JSON.parse(read('componentes.registry.json'))
const types = new Set(['component', 'variant', 'part', 'pattern', 'utility'])
const maturityLevels = new Set(['experimental', 'stable', 'frozen'])
const compatibilityLevels = new Set(['patch', 'minor', 'major'])
const slug = /^[a-z][a-z0-9-]*$/
const versionPattern = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/
const present = value => typeof value === 'string' && value.trim().length > 0
const strings = list => Array.isArray(list) && list.length > 0 && list.every(present)
const validVersion = value => typeof value === 'string' && versionPattern.test(value)
function integratedSections(markdown) {
  return new Set(
    [
      ...markdown.matchAll(
        /^#{2,6} (.+)\r?\n(?:[ \t]*\r?\n)*<!-- adoption: integrated -->[ \t]*$/gm
      )
    ].map(
      ([, heading]) =>
        'ADOPTIONS.md#' +
        heading
          .trim()
          .toLowerCase()
          .replace(/[^\p{L}\p{N}\s_-]/gu, '')
          .replace(/\s/g, '-')
    )
  )
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function adoptionKey(adoption, error) {
  assert(
    present(adoption?.product) && present(adoption.screen),
    error + ': producto o pantalla ausente'
  )
  assert(validVersion(adoption.version), error + ': versión de adopción inválida')
  assert(validDate(adoption.date), error + ': fecha de adopción inválida')
  assert(
    Array.isArray(adoption.exceptions) && adoption.exceptions.every(present),
    error + ': excepciones de adopción inválidas'
  )
  return JSON.stringify([
    adoption.product.trim().toLowerCase(),
    adoption.screen.trim(),
    adoption.version
  ])
}

export function indexAdoptions(records, contractIds, markdown = read('ADOPTIONS.md')) {
  assert(Array.isArray(records), 'Registro de adopciones inválido')
  const sections = integratedSections(markdown)
  const indexed = new Map(Array.from(contractIds, id => [id, new Map()]))
  for (const record of records) {
    assert(record && typeof record === 'object' && !Array.isArray(record), 'Adopción inválida')
    const { status, contracts: contractRefs, ...adoption } = record
    const error = 'Adopción ' + (present(adoption.product) ? adoption.product : 'sin producto')
    assert.equal(status, 'integrated', error + ': se requiere una adopción integrada')
    const key = adoptionKey(adoption, error)
    assert(sections.has(adoption.evidence), error + ': evidencia de adopción integrada ausente')
    assert(strings(contractRefs), error + ': contratos ausentes')
    for (const id of contractRefs) {
      const entries = indexed.get(id)
      assert(entries, error + ': contrato desconocido ' + id)
      assert(!entries.has(key), error + ': adopción duplicada en ' + id)
      entries.set(key, adoption)
    }
  }
  return indexed
}

export function validateContractMaturity(unit, adoptionRegister = registeredAdoptions) {
  const { id, technicalMaturity, compatPolicy, evidence, tests, adoptions } = unit
  const error = 'Contrato ' + id
  assert(maturityLevels.has(technicalMaturity), error + ': madurez técnica inválida')
  assert(compatibilityLevels.has(compatPolicy), error + ': política de compatibilidad inválida')
  assert(
    strings(tests) && tests.includes('contrato-' + id),
    error + ': prueba independiente ausente'
  )
  if (technicalMaturity !== 'experimental' || evidence !== undefined) {
    assert(validDate(evidence?.date), error + ': fecha de evidencia inválida')
    assert(validVersion(evidence.version), error + ': versión de evidencia inválida')
    assert(present(evidence.scope), error + ': alcance de evidencia ausente')
  }
  assert(Array.isArray(adoptions), error + ': lista de adopciones inválida')
  const declaredAdoptions = new Map()
  for (const adoption of adoptions) {
    const key = adoptionKey(adoption, error)
    assert(!declaredAdoptions.has(key), error + ': adopción duplicada')
    declaredAdoptions.set(key, adoption)
  }
  assert.deepEqual(
    declaredAdoptions,
    adoptionRegister.get(id),
    error + ': adopciones distintas del registro integrado'
  )
}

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
const registeredAdoptions = indexAdoptions(JSON.parse(read('content/adoptions.json')), units.keys())
const classes = new Set()
const css = read('components.css')
const sprites = read('icons.svg')

for (const unit of units.values()) {
  const error = 'Contrato ' + unit.id
  assert(types.has(unit.type) && groups.has(unit.group), error)
  assert([unit.name, unit.example, unit.keyboard, unit.aria].every(present), error)
  assert(strings(unit.states), error)
  validateContractMaturity(unit)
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
  for (const dependency of ['symbols', 'js', 'aliases', 'taskTerms']) {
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

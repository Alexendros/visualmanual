// Taxonomía del catálogo: coherencia entre registro, piezas, CSS, patrones y adopciones.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')
const json = name => JSON.parse(read(name))

const registry = json('componentes.registry.json')
const piezas = json('piezas.json')
const patrones = json('content/patrones.json')
const adoptions = json('content/adoptions.json')
const css = read('components.css')
const version = read('VERSION').trim()

const familias = new Set(registry.familias.map(f => f.id))
const grupos = new Map(registry.grupos.map(g => [g.id, g]))
const madurezGrupo = new Set(['estable', 'beta', 'experimental'])
const madurezContrato = new Set(['stable', 'beta', 'experimental'])

// Familias y grupos
assert.deepEqual(
  piezas.familias.map(f => f.id),
  registry.familias.map(f => f.id),
  'piezas.json y el registro declaran familias distintas'
)
for (const familia of familias) {
  assert(
    registry.grupos.some(g => g.familia === familia),
    `La familia ${familia} no tiene fichas`
  )
}
for (const g of registry.grupos) {
  assert(familias.has(g.familia), `Ficha ${g.id}: familia desconocida ${g.familia}`)
  assert(madurezGrupo.has(g.estado), `Ficha ${g.id}: madurez ${g.estado} no válida`)
  assert(/^\d+\.\d+\.\d+$/.test(g.desde), `Ficha ${g.id}: «desde» no es semver`)
}

// Fichas del registro ↔ piezas.json (misma familia, madurez y clases)
assert.equal(piezas.piezas.length, registry.grupos.length, 'Fichas y piezas difieren en número')
const clasesDeFicha = new Map()
for (const p of piezas.piezas) {
  const g = grupos.get(p.id)
  assert(g, `piezas.json: ${p.id} no existe en el registro`)
  assert.equal(p.familia, g.familia, `${p.id}: familia distinta`)
  assert.equal(p.estado, g.estado, `${p.id}: madurez distinta`)
  assert(p.clases.length > 0, `${p.id}: sin clases raíz`)
  for (const c of p.clases) {
    assert(!clasesDeFicha.has(c), `La clase ds-${c} pertenece a dos fichas`)
    clasesDeFicha.set(c, p.id)
  }
}

// Clases raíz ↔ components.css (marcador PIEZA y lista :where)
const where = css.match(/^:where\(([^)]*)\)/m)?.[1] ?? ''
const enWhere = new Set(where.match(/\.ds-[a-z0-9-]+/g)?.map(c => c.slice(4)))
const marcadores = [
  ...css.matchAll(/\/\* PIEZA: (\S+) · [^·]+ · desde (\S+) · clases: ([^*]+?) \*\//g)
]
assert(marcadores.length > 0, 'components.css no declara marcadores PIEZA')
const marcadas = new Map()
for (const [, id, desde, lista] of marcadores) {
  const g = grupos.get(id)
  assert(g, `components.css: la ficha ${id} no existe`)
  assert.equal(desde, g.desde, `${id}: «desde» difiere entre CSS y registro`)
  for (const c of lista.split(',').map(s => s.trim())) marcadas.set(c, id)
}
for (const c of marcadas.keys()) {
  if (clasesDeFicha.has(c)) continue
  assert(
    ['sheet', 'vh'].includes(c),
    `components.css: la clase ds-${c} del marcador PIEZA no está en piezas.json`
  )
}
for (const c of clasesDeFicha.keys()) {
  assert(
    new RegExp(`\\.ds-${c}(?![a-z0-9-])`).test(css),
    `ds-${c} no tiene reglas en components.css`
  )
}
for (const c of enWhere)
  assert(clasesDeFicha.has(c), `:where lista ds-${c}, que no es clase raíz de ninguna ficha`)

// Contratos: ficha válida, clase conocida, madurez coherente, pruebas declaradas
for (const u of registry.unidades) {
  assert(grupos.has(u.group), `Contrato ${u.id}: ficha ${u.group} desconocida`)
  assert(madurezContrato.has(u.technicalMaturity), `Contrato ${u.id}: madurez no válida`)
  assert(u.tests?.length > 0, `Contrato ${u.id}: sin pruebas`)
  if (u.type === 'component' && u.cssClass) {
    const raiz = u.cssClass.replace(/^ds-/, '').split('--')[0].split('__')[0]
    const conocida = clasesDeFicha.has(raiz) || clasesDeFicha.has(u.cssClass.replace(/^ds-/, ''))
    assert(conocida, `Contrato ${u.id}: clase ${u.cssClass} sin ficha`)
  }
}
const beta = registry.grupos.filter(g => g.estado === 'beta').map(g => g.id)
assert.deepEqual(
  beta.sort(),
  ['banda', 'carrusel', 'enlace', 'indice', 'marco', 'oferta', 'opcion', 'pasos', 'secuencia'],
  'Las fichas en beta cambiaron sin decidirlo'
)

// Patrones: formativos con piezas reales, ancla en patrones.html y orden estable
const patronesHtml = read('patrones.html')
const ids = new Set()
for (const p of patrones) {
  assert(!ids.has(p.id), `Patrón duplicado ${p.id}`)
  ids.add(p.id)
  for (const campo of ['title', 'task', 'context', 'components', 'outcomes', 'recovery'])
    assert(p[campo]?.length, `Patrón ${p.id}: falta ${campo}`)
  for (const c of p.components)
    assert(
      grupos.has(c) || registry.unidades.some(u => u.id === c),
      `Patrón ${p.id}: pieza ${c} no existe`
    )
  assert(patronesHtml.includes(`id="${p.id}"`), `Patrón ${p.id}: sin ancla en patrones.html`)
}
const formativos = [
  'comprobar-aprendido',
  'recomendar-opcion',
  'filtrar-tabla',
  'consultar-glosario',
  'leer-leccion'
]
for (const id of formativos) assert(ids.has(id), `Falta el patrón formativo ${id}`)

// Adopciones ↔ ADOPTIONS.md y versión vigente
const adoptionsMd = read('ADOPTIONS.md')
const lista = Array.isArray(adoptions) ? adoptions : (adoptions.adoptions ?? adoptions.items ?? [])
assert(lista.length > 0, 'content/adoptions.json vacío')
for (const a of lista) {
  assert(adoptionsMd.includes(a.product), `ADOPTIONS.md no menciona ${a.product}`)
}
assert(
  lista.some(a => /alexendros\.dev/.test(a.product)),
  'Falta la adopción de alexendros.dev'
)

// Recuentos publicados = recuentos reales
const fichas = registry.grupos.length
const clases = clasesDeFicha.size
const cifra = `${fichas} fichas`
for (const f of ['PRODUCT.md', 'ROADMAP.md'])
  assert(read(f).includes(`${cifra} y ${familias.size} familias`), `${f}: recuento desactualizado`)
assert(
  read('componentes.html').includes(`${cifra}, ${clases} clases raíz`),
  'componentes.html: recuento desactualizado'
)
assert(
  read('index.html').includes(`data-piezas="${fichas}" data-clases="${clases}"`),
  'index.html: cifras desactualizadas'
)
assert(read('CHANGELOG.md').includes(`## ${version} ·`), 'CHANGELOG sin la versión vigente')

console.log(
  `Taxonomía OK · ${fichas} fichas, ${clases} clases, ${registry.unidades.length} contratos, ${patrones.length} patrones.`
)

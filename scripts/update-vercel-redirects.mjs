// Sincroniza las redirecciones de vercel.json con VERSION.
// `make check` falla si no coinciden; `make release-assets` lo escribe.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')
const version = read('VERSION').trim()
assert(/^\d+\.\d+\.\d+$/.test(version), 'VERSION debe tener el formato X.Y.Z')

const redirects = [
  { source: '/tokens.css', destination: `/v${version}/tokens.css`, permanent: false },
  { source: '/components.css', destination: `/v${version}/components.css`, permanent: false }
]
const immutable = {
  source: `/v${version}/(.*)`,
  headers: [
    { key: 'Access-Control-Allow-Origin', value: '*' },
    { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }
  ]
}

const current = JSON.parse(read('vercel.json'))
const next = structuredClone(current)
next.redirects = redirects
// Una sola fuente por cabecera y ruta: el grupo global no fija Cache-Control y las
// rutas que redirigen no llevan cabecera propia. Vercel sirve revalidación en ambas.
assert.equal(next.headers[0].source, '/(.*)', 'El grupo global debe abrir las cabeceras')
next.headers[0].headers = next.headers[0].headers.filter(header => header.key !== 'Cache-Control')
next.headers = next.headers.filter(
  group => !['/tokens.css', '/components.css'].includes(group.source)
)
const existing = next.headers.findIndex(group => group.source === immutable.source)
if (existing >= 0) next.headers[existing] = immutable
else next.headers.push(immutable)

const serialized = JSON.stringify(next, null, 2) + '\n'
if (process.argv.includes('--write')) {
  writeFileSync(new URL('vercel.json', root), serialized)
} else {
  assert.equal(
    read('vercel.json'),
    serialized,
    'vercel.json no coincide con VERSION. Ejecuta node scripts/update-vercel-redirects.mjs --write'
  )
}

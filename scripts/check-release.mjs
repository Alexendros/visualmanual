import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFile, cp, mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from './serve.mjs'
import { verifyProductionRelease } from './verify-production-release.mjs'

const version = (await readFile('VERSION', 'utf8')).trim()
const tag = 'v' + version
const publishedAssets = JSON.parse(await readFile('scripts/published-assets.json', 'utf8'))
const tagIsPublished = Object.hasOwn(publishedAssets, tag)
const run = (script, args = [], cwd = process.cwd()) => {
  const result = spawnSync(process.execPath, ['scripts/' + script, ...args], {
    cwd,
    encoding: 'utf8'
  })
  if (result.error) throw result.error
  return result
}

assert.equal(run('version-bump.mjs', ['--verify-tag', tag]).status, 0)
const mismatch = run('version-bump.mjs', ['--verify-tag', 'v0.0.0'])
assert.equal(mismatch.status, 1)
assert.match(mismatch.stderr, /La etiqueta no coincide con VERSION/)

await using temp = await mkdtempDisposable(join(tmpdir(), 'visualmanual-parity-'))
const paths = [
  'VERSION',
  'README.md',
  'index.html',
  'uso.html',
  'scripts/assets.mjs',
  'scripts/published-assets.json',
  'starter.html',
  'starter-theme.js',
  'tokens.css',
  'components.css',
  'LICENSE',
  'fonts',
  'tokens.json',
  ...(Number(version.split('.')[0]) >= 2 ? ['tokens.resolver.json', 'tokens.index.json'] : []),
  'tailwind.snippet.js',
  'icons.svg',
  'symbols.svg',
  ...new Set([tag, ...Object.keys(publishedAssets)])
]
for (const path of paths) await cp(path, join(temp.path, path), { recursive: true })
const verify = () => run('assets.mjs', [], temp.path)
const baseline = verify()
assert.equal(baseline.status, 0, baseline.stderr)

for (const [file, failure] of [
  ['v1.0.2/starter.html', 'Archivo publicado modificado: v1.0.2/starter.html'],
  [
    tag + '/starter.html',
    tagIsPublished
      ? 'Archivo publicado modificado: ' + tag + '/starter.html'
      : tag + '/starter.html difiere de la fuente'
  ]
]) {
  const path = join(temp.path, file)
  const published = await readFile(path)
  await appendFile(path, '\n')
  const result = verify()
  assert.equal(result.status, 1)
  assert(result.stderr.includes(failure), result.stderr)
  await writeFile(path, published)
}

const fixtureTag = 'v2.999.999'
const fixtureDirectory = join(temp.path, fixtureTag)
await cp(join(temp.path, tag), fixtureDirectory, { recursive: true })
const fixture = await serve(temp.path, {
  config: {
    headers: [
      {
        source: '/' + fixtureTag + '/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Access-Control-Allow-Origin', value: '*' }
        ]
      }
    ]
  }
})
try {
  assert((await verifyProductionRelease(tag, fixtureTag, fixture.url)) >= 2)
  await appendFile(join(fixtureDirectory, 'starter.html'), 'divergencia controlada')
  await assert.rejects(
    verifyProductionRelease(tag, fixtureTag, fixture.url),
    /starter.html.*bytes distintos/
  )
  await writeFile(join(fixtureDirectory, 'unexpected.txt'), '')
  await assert.rejects(
    verifyProductionRelease(fixtureDirectory, fixtureTag, fixture.url),
    /Inventario inesperado/
  )
} finally {
  await fixture.close()
}

console.log('Publicación OK · etiqueta y rechazo de divergencias histórica y vigente.')

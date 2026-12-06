import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  lstat,
  mkdir,
  mkdtempDisposable,
  readFile,
  readdir,
  rename,
  writeFile
} from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = new URL('../', import.meta.url)
const version = (await readFile(new URL('VERSION', root), 'utf8')).trim()
assert(/^\d+\.\d+\.\d+$/.test(version), 'VERSION debe tener el formato X.Y.Z')
const tag = 'v' + version
const dest = new URL(tag + '/', root)
const published = JSON.parse(await readFile(new URL('scripts/published-assets.json', root), 'utf8'))
const stylesheets = ['tokens.css', 'components.css']
const fonts = await readdir(new URL('fonts/', root))
const files = [
  ...stylesheets,
  'LICENSE',
  'starter.html',
  'starter-theme.js',
  'tokens.json',
  ...(Number(version.split('.')[0]) >= 2 ? ['tokens.resolver.json', 'tokens.index.json'] : []),
  'tailwind.snippet.js',
  ...fonts.map(font => `fonts/${font}`)
]
const write = process.argv.includes('--write')
const create = process.argv.includes('--create')

function digest(algorithm, bytes, encoding) {
  return createHash(algorithm).update(bytes).digest(encoding)
}

async function assertFiles(directory, names) {
  const actual = (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter(entry => !entry.isDirectory())
    .map(entry => relative(fileURLToPath(directory), join(entry.parentPath, entry.name)))
  assert.deepEqual(
    actual.sort(),
    [...names].sort(),
    `Inventario incorrecto en ${directory.pathname}`
  )
}

for (const [release, hashes] of Object.entries(published)) {
  const directory = new URL(release + '/', root)
  await assertFiles(directory, Object.keys(hashes))
  for (const [file, hash] of Object.entries(hashes)) {
    assert.equal(
      digest('sha256', await readFile(new URL(file, directory)), 'hex'),
      hash,
      `Archivo publicado modificado: ${release}/${file}`
    )
  }
}

const contents = new Map(
  await Promise.all(files.map(async file => [file, await readFile(new URL(file, root))]))
)
const sprite = (await readFile(new URL('icons.svg', root), 'utf8')).replace(
  ' style="display:none"',
  ''
)
const spritePath = new URL('symbols.svg', root)
if (write) await writeFile(spritePath, sprite)
else if (!create)
  assert.equal(await readFile(spritePath, 'utf8'), sprite, 'symbols.svg desactualizado')
contents.set('symbols.svg', Buffer.from(sprite))

const sri = Object.fromEntries(
  stylesheets.map(file => [file, 'sha384-' + digest('sha384', contents.get(file), 'base64')])
)
contents.set('sri.json', Buffer.from(JSON.stringify(sri, null, 2) + '\n'))

if (create) {
  const existing = await lstat(dest).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  assert(!existing, `La versión ${tag} ya existe`)
  await using temp = await mkdtempDisposable(fileURLToPath(new URL('.package-', root)))
  const staging = pathToFileURL(join(temp.path, 'package') + '/')
  await mkdir(new URL('fonts/', staging), { recursive: true })
  for (const [file, content] of contents) {
    await writeFile(new URL(file, staging), content, { flag: 'wx' })
  }
  await assertFiles(staging, contents.keys())
  await rename(staging, dest)
} else if (!published[tag]) {
  await assertFiles(dest, contents.keys())
  for (const [file, original] of contents) {
    assert(
      original.equals(await readFile(new URL(file, dest))),
      `${tag}/${file} difiere de la fuente. Publica los cambios en una versión nueva.`
    )
  }
} else {
  Object.assign(sri, JSON.parse(await readFile(new URL('sri.json', dest), 'utf8')))
}

const expectedLinks = [...stylesheets].sort()
const cdnLink =
  /(href="https:\/\/visualmanual\.alexendros\.dev\/)v\d+\.\d+\.\d+\/(tokens\.css|components\.css)"(\s*)integrity="sha384-[^"]+"/g
const localAsset = /(["`])v\d+\.\d+\.\d+\/(tokens\.css|components\.css|fonts\/)(?=["`])/g
for (const name of create ? [] : ['index.html', 'uso.html', 'README.md']) {
  const page = new URL(name, root)
  const html = await readFile(page, 'utf8')
  const linked = [...html.matchAll(cdnLink)].map(match => match[2]).sort()
  assert.deepEqual(linked, expectedLinks, 'Faltan los enlaces CDN con SRI en ' + name)
  const updated = html
    .replace(
      cdnLink,
      (_, prefix, file, separator) =>
        `${prefix}v${version}/${file}"${separator}integrity="${sri[file]}"`
    )
    .replace(localAsset, (_, quote, file) => `${quote}v${version}/${file}`)
  if (updated === html) continue
  assert(write, 'Enlaces de versión o SRI desactualizados en ' + name)
  await writeFile(page, updated)
}

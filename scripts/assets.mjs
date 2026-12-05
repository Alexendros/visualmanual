import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const version = (await readFile(new URL('VERSION', root), 'utf8')).trim()
assert(/^\d+\.\d+\.\d+$/.test(version), 'VERSION debe tener el formato X.Y.Z')
const dest = new URL(`v${version}/`, root)
const stylesheets = ['tokens.css', 'components.css']
const fonts = await readdir(new URL('fonts/', root))
const files = [...stylesheets, 'LICENSE', ...fonts.map(font => `fonts/${font}`)]
const starterFile = 'starter.html'
const write = process.argv.includes('--write')
const create = process.argv.includes('--create')

const contents = new Map(
  await Promise.all(files.map(async file => [file, await readFile(new URL(file, root))]))
)
contents.set(starterFile, await readFile(new URL(starterFile, root)))
const sri = Object.fromEntries(
  stylesheets.map(file => [
    file,
    'sha384-' + createHash('sha384').update(contents.get(file)).digest('base64')
  ])
)
contents.set('sri.json', Buffer.from(JSON.stringify(sri, null, 2) + '\n'))

if (create) {
  // La reserva exclusiva evita sustituir una versión publicada, incluso en paralelo.
  await mkdir(dest)
  try {
    await mkdir(new URL('fonts/', dest))
    for (const [file, content] of contents) {
      await writeFile(new URL(file, dest), content, { flag: 'wx' })
    }
  } catch (error) {
    await rm(dest, { recursive: true, force: true })
    throw error
  }
} else {
  for (const [file, original] of contents) {
    const versioned = await readFile(new URL(file, dest))
    if (file === starterFile && !original.equals(versioned)) {
      console.warn(
        `AVISO: v${version}/${file} difiere de la fuente. Se volverá bloqueante en la próxima versión.`
      )
      continue
    }
    assert(
      original.equals(versioned),
      `v${version}/${file} difiere de la fuente. Usa una nueva VERSION y make release-assets para publicar cambios.`
    )
  }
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

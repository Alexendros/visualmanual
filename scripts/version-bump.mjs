import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { constants } from 'node:fs'
import {
  copyFile,
  lstat,
  mkdir,
  mkdtempDisposable,
  readFile,
  rename,
  rmdir,
  symlink,
  writeFile
} from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const current = (await readFile(new URL('VERSION', root), 'utf8')).trim()
assert(/^\d+\.\d+\.\d+$/.test(current), 'VERSION inválido')

const [type = 'patch', option] = process.argv.slice(2)
if (type === '--verify-tag') {
  assert.equal(option, 'v' + current, 'La etiqueta no coincide con VERSION')
} else {
  assert(['major', 'minor', 'patch'].includes(type), 'Incremento semántico inválido')
  assert(option === undefined || option === '--dry-run', 'Opción de incremento inválida')
  await prepare(type, option === '--dry-run')
}

async function prepare(type, dryRun) {
  const versions = ['major', 'minor', 'patch']
  const increment = versions.indexOf(type)
  const next = current
    .split('.')
    .map((part, index) => {
      if (index === increment) return Number(part) + 1
      return index > increment ? 0 : Number(part)
    })
    .join('.')
  const tag = 'v' + next
  const destination = new URL(tag, root)
  const lock = new URL('.release-lock', root)
  if (!dryRun) await mkdir(lock)
  try {
    assert(
      !(await lstat(destination).catch(error => {
        if (error.code !== 'ENOENT') throw error
      })),
      `La versión ${tag} ya existe`
    )
    await using staging = await mkdtempDisposable(fileURLToPath(new URL('.release-', root)))
    const workspace = join(staging.path, 'sources')
    const backup = join(staging.path, 'backup')
    const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
      .split('\0')
      .filter(Boolean)
    const names = new Set([...tracked, 'starter-theme.js', 'scripts/published-assets.json'])
    for (const name of names) {
      const file = join(workspace, name)
      await mkdir(dirname(file), { recursive: true })
      await copyFile(new URL(name, root), file)
    }
    await symlink(
      fileURLToPath(new URL('node_modules', root)),
      join(workspace, 'node_modules'),
      'dir'
    )
    await writeFile(join(workspace, 'VERSION'), next + '\n')
    await updateMetadata(workspace, next, type)

    execFileSync('make', ['release-assets', 'build', 'verify-generated', 'contrast'], {
      cwd: workspace,
      stdio: 'inherit'
    })
    if (!dryRun) await promote(workspace, backup, names, tag)
    console.log(`Paquete ${tag} ${dryRun ? 'validado en ensayo' : 'preparado'}`)
  } finally {
    if (!dryRun) await rmdir(lock)
  }
}

async function updateMetadata(workspace, next, type) {
  const changelog = join(workspace, 'CHANGELOG.md')
  const text = await readFile(changelog, 'utf8')
  const date = new Intl.DateTimeFormat('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }).formatToParts(new Date())
  const part = name => date.find(item => item.type === name).value
  const heading = `## ${next} · ${part('day')} ${part('month').slice(0, 3)} ${part('year')}`
  const updated = text.includes('## Sin publicar')
    ? text.replace('## Sin publicar', heading)
    : text.replace('# Cambios\n', `# Cambios\n\n${heading}\n\nVersión ${type}.\n`)
  await writeFile(changelog, updated)

  const readme = join(workspace, 'README.md')
  const previous = await readFile(readme, 'utf8')
  await writeFile(
    readme,
    previous.replace(`La actual es \`${current}\``, `La actual es \`${next}\``)
  )
}

async function promote(workspace, backup, names, tag) {
  const changed = []
  for (const name of new Set([
    ...names,
    'symbols.svg',
    'tokens.resolver.json',
    'tokens.index.json'
  ])) {
    const target = new URL(name, root)
    const original = await readFile(target).catch(error => {
      if (error.code !== 'ENOENT') throw error
    })
    const staged = join(workspace, name)
    const prepared = await readFile(staged)
    if (original?.equals(prepared)) continue
    const saved = join(backup, name)
    if (original) {
      await mkdir(dirname(saved), { recursive: true })
      await copyFile(target, saved, constants.COPYFILE_EXCL)
    }
    changed.push({ name, target, staged, saved: original ? saved : null })
  }
  // VERSION se publica al final, cuando el paquete y todas las referencias ya existen.
  changed.sort((a, b) => Number(a.name === 'VERSION') - Number(b.name === 'VERSION'))
  const promoted = []
  const packagePath = join(workspace, tag)
  const targetPackage = new URL(tag, root)
  await rename(packagePath, targetPackage)
  try {
    for (const file of changed) {
      await rename(file.staged, file.target)
      promoted.push(file)
    }
  } catch (error) {
    for (const file of promoted.reverse()) {
      await rename(file.saved ? file.saved : file.target, file.saved ? file.target : file.staged)
    }
    await rename(targetPackage, packagePath)
    throw error
  }
}

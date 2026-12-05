// Bump de versión semántica para VisualManual
// Actualiza VERSION, CHANGELOG.md, vercel.json y crea directorio vX.Y.Z/

import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const VERSION_FILE = join(ROOT, 'VERSION')
const CHANGELOG = join(ROOT, 'CHANGELOG.md')
const VERCEL_JSON = join(ROOT, 'vercel.json')

/**
 *
 */
function readVersion() {
  const content = readFileSync(VERSION_FILE, 'utf8').trim()
  const match = content.match(/^(\d+)\.(\d+)\.(\d+)$/)
  if (!match) throw new Error(`VERSION inválido: ${content}`)
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10)
  }
}

/**
 *
 * @param v
 */
function writeVersion(v) {
  writeFileSync(VERSION_FILE, `${v.major}.${v.minor}.${v.patch}\n`)
}

/**
 *
 * @param type
 * @param v
 */
function bump(type, v) {
  if (type === 'major') return { major: v.major + 1, minor: 0, patch: 0 }
  if (type === 'minor') return { major: v.major, minor: v.minor + 1, patch: 0 }
  if (type === 'patch') return { major: v.major, minor: v.minor, patch: v.patch + 1 }
  throw new Error(`Tipo de bump inválido: ${type}`)
}

/**
 *
 * @param v
 */
function versionDirExists(v) {
  return existsSync(join(ROOT, `v${v.major}.${v.minor}.${v.patch}`))
}

/**
 *
 * @param v
 */
function updateVercelRedirects(v) {
  const vercel = JSON.parse(readFileSync(VERCEL_JSON, 'utf8'))
  const versionStr = `v${v.major}.${v.minor}.${v.patch}`
  for (const redirect of vercel.redirects || []) {
    if (redirect.source === '/tokens.css' || redirect.source === '/components.css') {
      redirect.destination = `/${versionStr}/${redirect.source.slice(1)}`
      redirect.permanent = false
    }
  }
  writeFileSync(VERCEL_JSON, JSON.stringify(vercel, null, 2) + '\n')
}

/**
 *
 * @param v
 * @param type
 */
function appendChangelog(v, type) {
  const date = new Date().toISOString().split('T')[0]
  const typeLabel = { patch: 'patch', minor: 'minor', major: 'major' }[type]
  let changelog = readFileSync(CHANGELOG, 'utf8')
  const header = `# Cambios\n\n## ${v.major}.${v.minor}.${v.patch} · ${date}\n\n`
  const body = `Versión ${typeLabel} generada automáticamente por \`make release-${type}\`.\n\n`
  changelog = changelog.replace('# Cambios\n', '# Cambios\n\n' + header + body)
  writeFileSync(CHANGELOG, changelog)
}

/**
 *
 * @param v
 */
function createVersionDir(v) {
  const dir = join(ROOT, `v${v.major}.${v.minor}.${v.patch}`)
  if (versionDirExists(v)) {
    throw new Error(
      `El directorio ${dir} ya existe. Abortando para no sobrescribir versión inmutable.`
    )
  }
  mkdirSync(dir, { recursive: true })
  // Copiar assets de la versión actual si existen
  const current = `v${readVersion().major}.${readVersion().minor}.${readVersion().patch}`
  const currentDir = join(ROOT, current)
  if (existsSync(currentDir)) {
    for (const file of readdirSync(currentDir)) {
      execSync(`cp -r ${join(currentDir, file)} ${join(dir, file)}`)
    }
  }
}

/**
 *
 * @param v
 * @param type
 */
function gitCommitAndTag(v, type) {
  const versionStr = `v${v.major}.${v.minor}.${v.patch}`
  execSync(`git config user.name "github-actions[bot]" || true`, { stdio: 'pipe' })
  execSync(`git config user.email "github-actions[bot]@users.noreply.github.com" || true`, {
    stdio: 'pipe'
  })
  execSync(`git add VERSION CHANGELOG.md vercel.json ${versionStr}/`, { stdio: 'inherit' })
  execSync(`git commit -m "chore(release): bump to ${versionStr}"`, { stdio: 'inherit' })
  execSync(`git tag ${versionStr}`, { stdio: 'inherit' })
  execSync(`git push origin main --follow-tags`, { stdio: 'inherit' })
}

const type = process.argv[2] || 'patch'
if (!['patch', 'minor', 'major'].includes(type)) {
  console.error('Uso: node scripts/version-bump.mjs [patch|minor|major]')
  process.exit(1)
}

const current = readVersion()
const next = bump(type, current)

if (versionDirExists(next)) {
  console.error(`Error: v${next.major}.${next.minor}.${next.patch} ya existe.`)
  process.exit(1)
}

writeVersion(next)
updateVercelRedirects(next)
appendChangelog(next, type)
createVersionDir(next)

console.log(
  `Versión bump ${type}: ${current.major}.${current.minor}.${current.patch} → ${next.major}.${next.minor}.${next.patch}`
)
console.log(`Directorio v${next.major}.${next.minor}.${next.patch} creado.`)
console.log('Ejecuta `make build && make release-assets` para generar los archivos de la versión.')

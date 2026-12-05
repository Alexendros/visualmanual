// Firma artefactos de release con cosign (keyless/OIDC)
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const VERSION = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim()
const VERSION_DIR = join(ROOT, `v${VERSION}`)

const ARTIFACTS = [
  join(VERSION_DIR, 'tokens.css'),
  join(VERSION_DIR, 'components.css'),
  join(VERSION_DIR, 'starter.html'),
  join(VERSION_DIR, 'sri.json'),
  join(ROOT, 'tokens.json'),
  join(ROOT, 'tailwind.snippet.js')
]

/**
 *
 * @param file
 */
function sign(file) {
  try {
    execSync(`cosign sign --yes "${file}"`, { stdio: 'inherit' })
    console.log(`Firmado: ${file}`)
  } catch (err) {
    console.error(`Error firmando ${file}:`, err.message)
    process.exit(1)
  }
}

for (const artifact of ARTIFACTS) {
  if (existsSync(artifact)) {
    sign(artifact)
  } else {
    console.warn(`No encontrado (omitido): ${artifact}`)
  }
}

console.log(`Todos los artefactos de v${VERSION} firmados.`)

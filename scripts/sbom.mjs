// Genera SBOM (Software Bill of Materials) para VisualManual
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = process.cwd()
const __dirname = fileURLToPath(new URL('.', import.meta.url))

/**
 *
 * @param cmd
 */
function run(cmd) {
  return execSync(cmd, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim()
}

/**
 *
 */
function npmLs() {
  try {
    const output = run('npm ls --json --all --production=false')
    return JSON.parse(output)
  } catch {
    return { dependencies: {} }
  }
}

/**
 *
 * @param tree
 */
function generateSPDX(tree) {
  const deps = tree.dependencies || {}
  const packages = []
  for (const [name, info] of Object.entries(deps)) {
    const version = info.version || 'unknown'
    packages.push({
      name,
      version,
      license: info.license || 'NOASSERTION',
      downloadLocation: `https://www.npmjs.com/package/${name}`
    })
  }
  const spdx = {
    SPDXVersion: 'SPDX-2.3',
    DataLicense: 'CC0-1.0',
    SPDXIdentifier: 'SPDXRef-DOCUMENT',
    DocumentName: 'visualmanual',
    DocumentNamespace: `https://visualmanual.alexendros.dev/sbom/${Date.now()}`,
    Creator: 'Tool: visualmanual-sbom',
    Created: new Date().toISOString(),
    Packages: packages.map((p, i) => ({
      SPDXIdentifier: `SPDXRef-Package-${i}`,
      PackageName: p.name,
      PackageVersion: p.version,
      PackageLicenseConcluded: p.license,
      PackageDownloadLocation: p.downloadLocation
    })),
    Relationships: packages.map((_, i) => ({
      spdxElementId: 'SPDXRef-DOCUMENT',
      relatedSpdxElement: `SPDXRef-Package-${i}`,
      relationship: 'DESCRIBES'
    }))
  }
  return JSON.stringify(spdx, null, 2)
}

/**
 *
 * @param tree
 */
function generateCycloneDX(tree) {
  const deps = tree.dependencies || {}
  const components = []
  for (const [name, info] of Object.entries(deps)) {
    components.push({
      type: 'library',
      name,
      version: info.version || 'unknown'
    })
  }
  const cdx = {
    bomFormat: 'CycloneDX',
    specVersion: '1.4',
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      component: {
        type: 'application',
        name: 'visualmanual',
        version: JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version
      }
    },
    components
  }
  return JSON.stringify(cdx, null, 2)
}

const tree = npmLs()
writeFileSync(join(ROOT, 'sbom.spdx.json'), generateSPDX(tree))
writeFileSync(join(ROOT, 'sbom.cyclonedx.json'), generateCycloneDX(tree))
console.log('SBOM generado: sbom.spdx.json, sbom.cyclonedx.json')

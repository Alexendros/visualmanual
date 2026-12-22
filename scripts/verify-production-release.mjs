import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const production = 'https://visualmanual.alexendros.dev'
const publicFiles = [
  'LICENSE',
  'components.css',
  'fonts/Archivo-Variable.woff2',
  'fonts/GeistMono-Variable.woff2',
  'fonts/OFL.txt',
  'sri.json',
  'starter-theme.js',
  'starter.html',
  'symbols.svg',
  'tailwind.snippet.js',
  'tokens.css',
  'tokens.json'
]

export async function verifyProductionRelease(directory, version, origin) {
  assert.match(version, /^v\d+\.\d+\.\d+$/)
  const files = [...publicFiles]
  if (!version.startsWith('v1.')) files.push('tokens.index.json', 'tokens.resolver.json')
  const actual = (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter(entry => !entry.isDirectory())
    .map(entry => relative(directory, join(entry.parentPath, entry.name)))
  assert.deepEqual(actual.sort(), files.toSorted(), 'Inventario inesperado en el paquete local')

  const checks = await Promise.allSettled(
    files.map(async file => {
      const path = '/' + version + '/' + file
      const response = await fetch(new URL(path, origin), {
        redirect: 'error',
        signal: AbortSignal.timeout(10000)
      })
      assert.equal(response.status, 200, path)
      assert.match(response.headers.get('cache-control') ?? '', /\bimmutable\b/, path)
      assert.equal(response.headers.get('access-control-allow-origin'), '*', path)
      const served = Buffer.from(await response.arrayBuffer())
      assert(served.equals(await readFile(join(directory, file))), path + ': bytes distintos')
    })
  )
  const failures = checks.flatMap((check, index) =>
    check.status === 'rejected' ? [files[index] + ': ' + check.reason.message] : []
  )
  assert.equal(failures.length, 0, failures.join('\n'))
  return files.length
}

// Una sola fuente por cabecera: la versión es inmutable y el resto revalida,
// incluidas las rutas de raíz que redirigen a la versión vigente.
export async function verifyCachePolicy(origin, version) {
  const versionPath = '/' + version + '/tokens.css'
  const versioned = await fetch(new URL(versionPath, origin), {
    redirect: 'error',
    signal: AbortSignal.timeout(10000)
  })
  assert.equal(versioned.status, 200, versionPath)
  assert.match(versioned.headers.get('cache-control') ?? '', /\bimmutable\b/, versionPath)

  const redirect = await fetch(new URL('/tokens.css', origin), {
    redirect: 'manual',
    signal: AbortSignal.timeout(10000)
  })
  assert([301, 302, 307, 308].includes(redirect.status), '/tokens.css no redirige')
  assert.match(
    redirect.headers.get('cache-control') ?? '',
    /max-age=0|no-cache/,
    '/tokens.css debe revalidar'
  )

  const roots = ['/', '/componentes.html', '/tailwind.snippet.js']
  const checks = await Promise.allSettled(
    roots.map(async path => {
      const response = await fetch(new URL(path, origin), {
        redirect: 'error',
        signal: AbortSignal.timeout(10000)
      })
      assert.equal(response.status, 200, path)
      assert.doesNotMatch(
        response.headers.get('cache-control') ?? '',
        /\bimmutable\b/,
        path + ' no debe servirse inmutable'
      )
    })
  )
  const failures = checks.flatMap((check, index) =>
    check.status === 'rejected' ? [roots[index] + ': ' + check.reason.message] : []
  )
  assert.equal(failures.length, 0, failures.join('\n'))
  return roots.length
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = process.argv[2]
  assert(version, 'Indica la etiqueta vX.Y.Z')
  const attempts = process.env.CI ? 24 : 1
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const count = await verifyProductionRelease(version, version, production)
      const roots = await verifyCachePolicy(production, version)
      console.log(
        `Producción sirve los ${count} archivos de ${version} con paridad byte a byte, caché inmutable y CORS; ${roots} rutas de raíz revalidan.`
      )
      break
    } catch (error) {
      if (attempt === attempts) throw error
      console.warn(`Verificación de producción ${attempt}/${attempts}: ${error.message}`)
      await delay(5000)
    }
  }
}

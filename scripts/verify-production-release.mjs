import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

export async function verifyProductionRelease(directory, version, origin) {
  assert.match(version, /^v\d+\.\d+\.\d+$/)
  const files = (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => relative(directory, join(entry.parentPath, entry.name)))
  assert(files.includes('sri.json') && files.includes('starter.html'), 'Paquete local incompleto')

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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = 'v' + (await readFile(new URL('../VERSION', import.meta.url), 'utf8')).trim()
  const origin = process.argv[2] ?? 'https://visualmanual.alexendros.dev'
  const attempts = process.env.CI ? 24 : 1
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const count = await verifyProductionRelease(version, version, origin)
      console.log(
        `Producción sirve los ${count} archivos de ${version} con paridad byte a byte, caché inmutable y CORS.`
      )
      break
    } catch (error) {
      if (attempt === attempts) throw error
      console.warn(`Verificación de producción ${attempt}/${attempts}: ${error.message}`)
      await delay(5000)
    }
  }
}

// Runner de check-browser: prepara el sitio, el arnés y ejecuta las comprobaciones.
import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stageSite } from './browser/browser-utils.mjs'
import { runCoreChecks } from './browser/core.mjs'
import { writeFixtures } from './browser/fixtures.mjs'
import { createHarness } from './browser/harness.mjs'
import { serve } from './serve.mjs'
import { version as releaseVersion } from './utils/site-data.mjs'

await using directory = await mkdtempDisposable(join(tmpdir(), 'visualmanual-'))
const fixture = directory.path
await stageSite(fixture)
await writeFixtures(fixture)

const site = await serve(fixture)
const harness = await createHarness()
const version = 'v' + releaseVersion

try {
  await runCoreChecks({ ...harness, site, version, fixture })
} finally {
  await harness.dispose()
  await site.close()
}

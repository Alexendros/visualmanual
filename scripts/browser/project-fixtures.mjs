import { test as base, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempDisposable, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from '../serve.mjs'
import { stageSite } from './browser-utils.mjs'
import { writeFixtures } from './fixtures.mjs'

const commit =
  process.env.GITHUB_SHA ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()

export { expect }
export const test = base.extend({
  suiteSite: [
    async ({ browserName }, use) => {
      await using directory = await mkdtempDisposable(
        join(tmpdir(), 'visualmanual-' + browserName + '-')
      )
      await stageSite(directory.path)
      await writeFixtures(directory.path)
      const site = await serve(directory.path)
      try {
        await use(site)
      } finally {
        await site.close()
      }
    },
    { scope: 'worker' }
  ],

  browserEvidence: [
    async ({ browser, browserName, page }, use, testInfo) => {
      const actual = browser.browserType().name()
      expect(actual).toBe(browserName)
      const initialViewport = page.viewportSize()
      try {
        await use()
      } finally {
        const environment = await page
          .evaluate(() => ({
            locale: navigator.language,
            colorScheme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
            window: { width: innerWidth, height: innerHeight },
            devicePixelRatio
          }))
          .catch(() => null)
        const result = {
          project: testInfo.project.name,
          test: testInfo.title,
          engine: actual,
          version: browser.version(),
          viewport: page.viewportSize(),
          initialViewport,
          timestamp: new Date().toISOString(),
          commit,
          status: testInfo.status,
          environment
        }
        const path = testInfo.outputPath('browser-evidence.json')
        await writeFile(path, JSON.stringify(result, null, 2) + '\n')
        await testInfo.attach('browser-evidence', { path, contentType: 'application/json' })
      }
    },
    { auto: true }
  ]
})

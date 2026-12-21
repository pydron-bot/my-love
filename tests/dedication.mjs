import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'

if (!process.argv[2]) {
  const files = readdirSync('dist-pages', { recursive: true, withFileTypes: true })
  for (const file of files.filter((f) => f.isFile()))
    assert.match(file.name, /^(index\.html|.+\.(css|woff2?|webp))$/)
}
const server = process.argv[2]
  ? null
  : await preview({
      base: '/my-love/',
      build: { outDir: 'dist-pages' },
      preview: { host: '127.0.0.1', port: 0 },
    })
const browser = await chromium.launch()
try {
  for (const [width, height] of [
    [402, 874],
    [1366, 768],
    [320, 568],
    [874, 402],
    [768, 1024],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    const failures = []
    page.on('response', (res) => {
      if (!res.ok()) failures.push(res.url())
    })
    await page.goto(process.argv[2] || server.resolvedUrls.local[0])
    await page.evaluate(() => document.fonts.ready)
    assert.equal((await page.innerText('body')).trim(), 'For Rosemary')
    assert.equal(
      await page.locator('a, button, input, script, iframe, dialog, time, [role=timer]').count(),
      0,
    )
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight + 1,
      ),
    )
    assert.deepEqual(failures, [])
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: process.env.PREVIEW_DIR + '/dedication-' + width + '.jpg', quality: 93 })
    console.log('Dedication passed', width, height)
    await page.close()
  }
} finally {
  await browser.close()
  await server?.close()
}

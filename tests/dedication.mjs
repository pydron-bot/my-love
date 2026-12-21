import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'

if (!process.argv[2]) {
  const files = readdirSync('dist-pages', { recursive: true, withFileTypes: true })
  for (const file of files.filter((f) => f.isFile()))
    assert.match(file.name, /^(index\.html|.+\.(css|woff2?|webp|js))$/)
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
    await page.waitForFunction(() => {
      const c = document.querySelector('canvas')
      return c?.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] === 255
    })
    const heart = page.locator('canvas')
    assert.equal(await page.locator('script[type="module"]').count(), 1)
    assert.ok((await heart.boundingBox()).y > 0)
    assert.equal((await page.innerText('body')).trim(), 'For Rosemary')
    assert.equal(await page.locator('a, button, input, iframe, dialog, time, [role=timer]').count(), 0)
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight + 1,
      ),
    )
    if (width === 402) {
      const still = await heart.evaluate((c) => c.toDataURL())
      await page.waitForTimeout(120)
      assert.equal((await heart.evaluate((c) => c.toDataURL())) === still, true)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.waitForFunction((before) => document.querySelector('canvas').toDataURL() !== before, still)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.waitForFunction((before) => document.querySelector('canvas').toDataURL() === before, still)
    }
    assert.deepEqual(failures, [])
    if (process.env.PREVIEW_DIR)
      await page.screenshot({
        path: process.env.PREVIEW_DIR + '/dedication-' + width + '.jpg',
        quality: 93,
      })
    console.log('Dedication passed', width, height)
    await page.close()
  }
} finally {
  await browser.close()
  await server?.close()
}

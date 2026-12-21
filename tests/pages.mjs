import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = process.argv[2]
  ? null
  : await preview({ mode: 'pages', preview: { host: '127.0.0.1', port: 0 } })
const url = process.argv[2] || server.resolvedUrls.local[0]
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 402, height: 874 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const failures = []
  page.on('response', (res) => {
    if (res.status() >= 400) failures.push(res.url())
  })
  page.on('pageerror', (e) => failures.push(e.message))
  page.setDefaultTimeout(6500)
  const response = await page.goto(url)
  assert.equal(response.status(), 200)
  assert.equal(new URL(page.url()).pathname, '/my-love/')
  await page.tap('#begin')
  await page.tap('#spark')
  await page.tap('#next')
  for (let i = 0; i < 4; i++) {
    if (i > 0) await page.tap('#spark')
    await page.locator('#content p').first().waitFor()
    await page.tap('#next')
  }
  await page.tap('#spark')
  await page.tap('#letter')
  assert.match(await page.locator('#content').innerText(), /balcony in Paris/)
  await page.tap('#next')
  assert.ok(await page.locator('#paris.finished').isVisible())
  assert.deepEqual(failures, [])
  console.log('Completed public chapter at', page.url())
} finally {
  await browser.close()
  await server?.close()
}

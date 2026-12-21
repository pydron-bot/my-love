import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

let passcode = ''
for await (const chunk of process.stdin) passcode += chunk
passcode = passcode.trim()
if (!/^\d{6}$/.test(passcode)) throw Error('Supply six digits on standard input.')
const server = process.argv[2]
  ? null
  : await preview({ mode: 'pages', preview: { host: '127.0.0.1', port: 0 } })
const url = process.argv[2] || server.resolvedUrls.local[0]
const browser = await chromium.launch()
try {
  for (const [width, height] of [
    [402, 874],
    [1366, 768],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width === 402,
      hasTouch: width === 402,
      reducedMotion: 'reduce',
    })
    const failures = []
    const chapters = []
    page.on('request', (req) => {
      if (req.url().includes(passcode) || req.postData()?.includes(passcode))
        failures.push('Passcode sent to server')
      if (req.url().endsWith('.bin')) chapters.push(req.url())
    })
    page.on('response', (res) => {
      if (res.status() >= 400) failures.push(res.url())
    })
    page.on('pageerror', (e) => failures.push(e.message))
    page.setDefaultTimeout(12000)
    const response = await page.goto(url)
    assert.equal(response.status(), 200)
    assert.equal(new URL(page.url()).pathname, '/my-love/')
    await page.locator('#password').waitFor()
    if (process.env.PREVIEW_DIR) {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: process.env.PREVIEW_DIR + '/lock-' + width + '.png' })
    }
    assert.match(await page.locator('#hint').innerText(), /When it all started/)
    assert.equal(await page.locator('iframe').count(), 0)
    const enter = async (value) => {
      await page.fill('#password', value)
      if (width === 402) await page.tap('button')
      else await page.press('#password', 'Enter')
    }
    await enter('123')
    await page.getByText('Enter all six digits.').waitFor()
    await enter(passcode === '123456' ? '654321' : '123456')
    await page.getByText(/didn’t match/).waitFor()
    assert.equal(await page.locator('iframe').count(), 0)
    assert.equal(chapters.length, 0)
    await enter(passcode)
    const story = page.frameLocator('iframe')
    const click = (selector) =>
      width === 402 ? story.locator(selector).tap() : story.locator(selector).click()
    await click('#begin')
    assert.equal(chapters.length, 1)
    await click('#spark')
    await click('#next')
    for (let i = 0; i < 4; i++) {
      if (i > 0) await click('#spark')
      await story.locator('#content p').first().waitFor()
      await click('#next')
    }
    await click('#spark')
    assert.match(await story.locator('#finale h2').textContent(), /One more dance/)
    await click('#letter')
    assert.match(await story.locator('#content').innerText(), /dance with you in our living room/)
    await click('#next')
    assert.ok(await story.locator('#finale.finished').isVisible())
    await page.reload()
    await page.locator('#password').waitFor()
    assert.equal(await page.locator('iframe').count(), 0)
    assert.equal(await page.inputValue('#password'), '')
    assert.deepEqual(failures, [])
    console.log('Verified lock, story and reload at', page.url(), width)
    await page.close()
  }
} finally {
  await browser.close()
  await server?.close()
}

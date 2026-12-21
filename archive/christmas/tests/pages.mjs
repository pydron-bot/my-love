import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

let passcode = ''
for await (const chunk of process.stdin) passcode += chunk
passcode = passcode.trim()
if (!/^\d{6}$/.test(passcode)) throw Error('Supply six digits on standard input.')
const server = process.argv[2]
  ? null
  : await preview({
      build: { outDir: 'preview/christmas' },
      base: '/my-love/',
      preview: { host: '127.0.0.1', port: 0 },
    })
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
    await page.locator('#open').click()
    await page.locator('#password').waitFor()
    if (process.env.PREVIEW_DIR) {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: process.env.PREVIEW_DIR + '/lock-' + width + '.png' })
    }
    assert.match(await page.locator('#hint').innerText(), /When it all started/)
    assert.equal(await page.locator('iframe').count(), 0)
    const enter = async (value) => {
      await page.fill('#password', value)
      if (width === 402) await page.tap('form button')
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
    await click('#next')
    await click('#spark')
    await click('#album')
    const photoCount = Number((await story.locator('#turn span').innerText()).split(' ').at(-1))
    assert.ok(photoCount >= 10)
    for (let i = 0; i < photoCount; i++) {
      await story.locator('figure img').evaluate((img) => img.decode())
      await click('#turn button:last-child')
    }
    await click('#next')
    await click('#next')
    await click('#spark')
    await story
      .locator('#content img')
      .first()
      .evaluate((img) => img.decode())
    await story.locator('audio').evaluate(async (audio) => {
      await audio.play()
      audio.pause()
    })
    await click('#tickets')
    assert.ok(await story.locator('.stub').isVisible())
    await click('#next')
    await click('#next')
    const links = await story
      .locator('#program a')
      .evaluateAll((list) => list.map((a) => ({ url: a.href, label: a.ariaLabel })))
    assert.equal(new Set(links.map((link) => link.url)).size, 8)
    for (const link of links) {
      assert.match(link.url, /^https:\/\/music\.youtube\.com\/watch\?v=[\w-]{11}$/)
      assert.match(link.label, /YouTube Music/)
    }
    const song = await story.locator('#program .special a').getAttribute('href')
    await click('#next')
    assert.equal(await story.locator('.dance-link').getAttribute('href'), song)
    assert.match(await story.locator('.dance-link').innerText(), /YouTube Music/)
    await click('#next')
    await click('#spark')
    await click('#next')
    const ornaments = story.locator('#ornaments button')
    const count = await ornaments.count()
    assert.ok(count >= 5)
    if (process.env.PREVIEW_DIR)
      await page.screenshot({ path: process.env.PREVIEW_DIR + '/tree-' + width + '.png' })
    for (let i = 0; i < count; i++) {
      const label = await ornaments.nth(i).textContent()
      await click('#ornaments button:nth-child(' + (i + 1) + ')')
      assert.equal(await story.locator('#heading').textContent(), label)
      assert.equal(await story.locator('#when').textContent(), 'With love')
      assert.ok((await story.locator('p.tribute').first().textContent()).trim())
      await click('#next')
    }
    assert.equal(await story.locator('#ornaments .opened').count(), count)
    await click('#next')
    await click('#spark')
    assert.match(await story.locator('#finale h2').textContent(), /One more dance/)
    await click('#letter')
    assert.equal(await story.locator('.dance-link').getAttribute('href'), song)
    assert.match(await story.locator('.dance-link').innerText(), /YouTube Music/)
    assert.match(await story.locator('#content').innerText(), /dance with you in our living room/)
    await click('#next')
    assert.ok(await story.locator('#finale.finished').isVisible())
    await page.reload()
    await page.locator('#open').click()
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

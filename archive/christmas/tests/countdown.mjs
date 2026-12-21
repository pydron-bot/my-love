import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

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
    [320, 568],
    [874, 402],
    [768, 1024],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 900,
      hasTouch: width < 900,
      reducedMotion: 'reduce',
      timezoneId: 'Asia/Tokyo',
    })
    const failures = []
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) failures.push(r.url())
    })
    await page.clock.install({ time: new Date('2026-12-21T14:00:00Z') })
    await page.clock.pauseAt(new Date('2026-12-21T14:05:00Z'))
    await page.goto(url)
    await page.waitForSelector('#countdown:not([hidden])')
    await page.evaluate(() => document.fonts.ready)
    const shot = async (name) => {
      if (process.env.PREVIEW_DIR)
        await page.screenshot({
          path: process.env.PREVIEW_DIR + '/' + name + '-' + width + '.jpg',
          quality: 93,
        })
    }
    const fields = page.locator('#countdown span')
    assert.deepEqual(await fields.allTextContents(), ['123', '14', '55', '00'])
    await shot('birthday-countdown')
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight + 1,
      ),
    )
    await page.click('#open')
    assert.ok(await page.isVisible('#password'))
    await shot('birthday-password')
    await page.click('#close')
    await page.clock.setSystemTime(new Date('2027-04-24T04:59:58Z'))
    await page.clock.fastForward(1000)
    assert.deepEqual(await fields.allTextContents(), ['00', '00', '00', '01'])
    await page.clock.fastForward(1000)
    assert.equal(await page.isVisible('#countdown'), false)
    assert.equal(await page.textContent('#greeting'), 'Happy birthday, my love!')
    await shot('birthday-arrived')
    await page.reload()
    await page.waitForSelector('#countdown[hidden]', { state: 'attached' })
    assert.equal(await page.textContent('#greeting'), 'Happy birthday, my love!')
    assert.deepEqual(failures, [])
    console.log('Countdown and birthday greeting passed', width, height)
    await page.close()
  }
} finally {
  await browser.close()
  await server?.close()
}

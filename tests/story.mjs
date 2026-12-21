import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch()
try {
  for (const [width, height] of [
    [402, 874],
    [1366, 768],
    [874, 402],
    [320, 568],
    [820, 1180],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width !== 1366,
      hasTouch: width !== 1366,
      reducedMotion: width === 402 ? 'no-preference' : 'reduce',
    })
    const errors = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url())
    })
    await page.goto(pathToFileURL(resolve('preview/For Rosemary.html')).href)
    await page.evaluate(() => document.fonts.ready)
    const check = async (step) => {
      assert.deepEqual(errors, [])
      if (width === 402) await page.waitForTimeout(1250)
      await page.screenshot({ path: 'preview/' + width + '-' + step + '.jpg', quality: 83 })
    }
    const click = (selector) => (width === 1366 ? page.click(selector) : page.tap(selector))
    await check('start')
    await click('#begin')
    await check('room')
    await click('#sound')
    await click('#spark')
    await check('piano')
    for (const n of [2, 1, 3, 5]) await click('#keys button:nth-child(' + n + ')')
    assert.equal(await page.locator('.played').count(), 3)
    await click('#next')
    await check('read')
    await click('#next')
    await check('table')
    await page.reload()
    await click('#begin')
    for (let i = 1; i < 4; i++) {
      await click('#spark')
      await check('memory' + i)
      await click('#next')
    }
    if (await page.locator('#ornaments').count()) await click('#next')
    await click('#spark')
    await check('finale')
    await click('#letter')
    await check('letter')
    await click('#next')
    await check('finished')
    assert.match(await page.locator('#finale h2').textContent(), /I love you/)
    await click('#back')
    await click('#memories button:first-child')
    await click('#close')
    await click('#back')
    await check('resume')
    await click('#restart')
    await click('#spark')
    await click('#next')
    assert.equal(await page.locator('#heading').innerText(), 'Our first notes')
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Passed', width, height)
  }
} finally {
  await browser.close()
}

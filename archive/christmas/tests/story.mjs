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
      if (await page.locator('#album').count()) {
        await click('#album')
        const total = Number((await page.locator('#turn span').textContent()).split(' ').at(-1))
        const visited = new Set()
        for (let j = 0; j < total; j++) {
          const alt = await page.locator('figure img').evaluate(async (img) => {
            await img.decode()
            return img.alt
          })
          assert.ok(alt)
          visited.add(alt)
          if (j === 0 || j === 2 || j === total - 1) await check('photo' + j)
          if (j === 0 && width === 402) {
            const { x, y } = await page.locator('figure img').boundingBox()
            const session = await page.context().newCDPSession(page)
            for (const [type, dx] of [
              ['touchStart', 200],
              ['touchMove', 100],
              ['touchEnd', 50],
            ]) {
              await session.send('Input.dispatchTouchEvent', {
                type,
                touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + 50 }],
              })
            }
            await session.detach()
          } else await page.keyboard.press('ArrowRight')
        }
        assert.equal(visited.size, total)
        assert.equal(await page.locator('#turn span').textContent(), '1 of ' + total)
        await click('#next')
      }
      if (await page.locator('#tickets').count()) {
        await click('#tickets')
        const title = await page.locator('.stub strong').textContent()
        if (await page.locator('#album').count()) {
          await click('#album')
          await page.locator('figure img').evaluate((img) => img.decode())
          await click('#next')
        }
        await click('#turn button:first-child')
        await check('tickets')
        await click('#turn button:last-child')
        assert.equal(await page.locator('.stub strong').textContent(), title)
        await click('#next')
        assert.ok(await page.locator('#tickets').isVisible())
      }
      await click('#next')
      if (await page.locator('#program').count()) {
        await check('program')
        const tracks = page.locator('#program a')
        assert.equal(await tracks.count(), 8)
        const song = await page.locator('#program .special a').getAttribute('href')
        await click('#next')
        await check('dance')
        assert.equal(await page.locator('.dance-link').getAttribute('href'), song)
        await click('#content .link')
        await click('#next')
        await click('#next')
      }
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

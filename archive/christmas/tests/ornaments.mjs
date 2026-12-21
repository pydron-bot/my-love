import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { cp, mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { build } from 'vite'

// A standalone test gift without private letters, photos or contributor data.
await mkdir('preview', { recursive: true })
const root = await mkdtemp(resolve('preview', 'test-'))
const browser = await chromium.launch()
try {
  await mkdir(resolve(root, 'private/keepsakes'), { recursive: true })
  for (const file of [
    'index.html',
    'src/main.js',
    'src/pages-story.js',
    'src/local-story.js',
    'src/ambience.js',
    'assets/story',
    'src/style.css',
    'vite.config.js',
  ]) {
    const path = file === 'assets/story' ? file : 'archive/christmas/' + file
    await cp(path, resolve(root, path), { recursive: true })
  }
  const fixtures = ['Thoughtful', 'Brave', 'Stylish', 'Generous', 'Organized', 'Loving'].map((word, i) => ({
    word,
    from: 'Sample ' + (i + 1),
    message: 'Thử nghiệm <test> & ♥',
    lang: 'vi',
    translation: 'Test <test> & ♥',
  }))
  await writeFile(resolve(root, 'private/keepsakes/ornaments.json'), JSON.stringify(fixtures))
  await writeFile(
    resolve(root, 'private/personal.js'),
    "export default Array(5).fill({title:'Test',date:'Test',text:['Test']})",
  )
  await build({ root: resolve(root, 'archive/christmas'), logLevel: 'silent' })
  execFileSync(process.execPath, [resolve('archive/christmas/scripts/pack.mjs')], { cwd: root })
  for (const [width, height] of [
    [402, 874],
    [320, 568],
    [1366, 768],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(3000)
    await page.addInitScript(() => localStorage.setItem('ml-chapter-1', '3'))
    await page.goto(pathToFileURL(resolve(root, 'preview/For Rosemary.html')).href)
    await page.tap('#begin')
    await page.tap('#spark')
    await page.tap('#next')
    assert.equal(await page.locator('#ornaments button').count(), fixtures.length)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'preview/ornaments-sample-' + width + '.jpg', quality: 92 })
    await page.tap('#ornaments button:last-child')
    assert.equal(await page.locator('#heading').textContent(), fixtures.at(-1).word)
    assert.equal(await page.textContent('#when'), 'With love')
    assert.equal(await page.getByText(fixtures.at(-1).from).count(), 0)
    assert.equal(await page.locator('p.tribute').first().textContent(), fixtures.at(-1).message)
    await page.tap('summary')
    assert.equal(await page.locator('details p').innerText(), fixtures.at(-1).translation)
    await page.tap('#next')
    assert.equal(await page.locator('#ornaments .opened').count(), 1)
    await page.tap('#next')
    await page.tap('#spark')
    assert.ok(await page.locator('#finale').isVisible())
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Ornaments passed', width, height)
  }
} finally {
  await browser.close()
  await rm(root, { recursive: true, force: true })
}

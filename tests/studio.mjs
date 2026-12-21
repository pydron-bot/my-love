import { studio } from '../scripts/studio.mjs'
import { chromium } from 'playwright'
import { cpSync, existsSync, mkdirSync, mkdtempSync, copyFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

// Never save test edits to the owner's copy.
mkdirSync('preview', { recursive: true })
const sandbox = mkdtempSync('preview/test-studio-')
copyFileSync('private/gallery/story.json', join(sandbox, 'story.json'))
if (existsSync('private/gallery/uploads'))
  cpSync('private/gallery/uploads', join(sandbox, 'uploads'), { recursive: true })
const server = await studio(0, sandbox)
const origin = 'http://127.0.0.1:' + server.address().port
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(15000)
  const load = async () => await (await fetch(origin + '/story')).json()
  const before = await load()
  const save = async (body) =>
    await fetch(origin + '/save', {
      method: 'POST',
      headers: { Origin: origin, 'X-Studio': '1' },
      body: JSON.stringify(body),
    })
  assert.equal((await fetch(origin + '/save', { method: 'POST' })).status, 403)
  assert.equal((await fetch(origin + '/story', { headers: { Origin: 'https://example.org' } })).status, 403)
  const invalid = structuredClone(before)
  invalid.story.rooms[0].paintings[0].art = '../.git/config'
  assert.equal((await save(invalid)).status, 400)
  await p.goto(origin)
  await p.waitForSelector('#rooms button')
  const title = 'A personal <note> </script> for you'
  await p.getByLabel('Gallery name').fill(title)
  await p.locator('.columns input[type=file]').setInputFiles('private/gallery/images/art5.webp')
  await p.waitForFunction(() => document.querySelector('.columns img').src.match(/[0-9a-f-]{36}\.webp$/))
  await p.click('#save')
  await p.waitForFunction(() => document.querySelector('#status').textContent === 'Saved on server')
  assert.equal((await save(before)).status, 409)
  await p.reload()
  assert.equal(await p.getByLabel('Gallery name').inputValue(), title)
  const [view] = await Promise.all([p.waitForEvent('popup'), p.click('#preview')])
  await view.waitForSelector('#loading.done')
  assert.equal(await view.textContent('#roomName'), title)
  await view.close()
  await p.click('#history')
  await p.click('#choices button')
  await p.click('#save')
  await p.waitForFunction(() => document.querySelector('#status').textContent === 'Saved on server')
  assert.deepEqual((await load()).story, before.story)
  await p.click('#addRoom')
  await p.getByLabel('Gallery name').fill('UNPUBLISHED-TEST')
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('#download')])
  const html = readFileSync(await download.path(), 'utf8')
  assert.ok(!html.includes('UNPUBLISHED-TEST'))
  assert.ok(html.includes('data:image/webp;base64'))
  assert.ok(!html.includes('/save"'))
  assert.deepEqual(errors, [])
  console.log('Upload, validation, conflict, preview, history, draft exclusion and download passed')
} finally {
  await b.close()
  server.close()
}

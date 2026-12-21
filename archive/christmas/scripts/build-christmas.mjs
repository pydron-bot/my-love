import { build } from 'vite'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { keyId, seal } from './seal.mjs'

// Keep all plaintext story output in memory. Fail if a new asset isn't embedded.
const result = await build({
  root: 'archive/christmas',
  mode: 'locked',
  build: { write: false, assetsInlineLimit: Infinity, modulePreload: false },
})
const { output } = result
let story = output.find((file) => file.fileName === 'index.html').source
for (const file of output) {
  if (file.fileName === 'index.html') continue
  const url = '/my-love/' + file.fileName
  const tag = [...story.matchAll(/<(?:script|link) [^>]*>(?:<\/script>)?/g)].find(([tag]) =>
    tag.includes('"' + url + '"'),
  )
  if (!tag || !/\.(css|js)$/.test(url)) throw Error('Unexpected story file: ' + url)
  const inline =
    file.type === 'chunk'
      ? '<script type="module">' + file.code.replaceAll('</script', '<\\/script') + '</script>'
      : '<style>' + file.source + '</style>'
  story = story.replace(tag[0], () => inline)
}

// Assemble one download without opening the locally sealed letters or media.
const media = (await readdir('archive/christmas/sealed/media')).filter((file) => /^\d+\.json$/.test(file)).sort()
if (!media.length) throw Error('Missing sealed media')
const files = ['archive/christmas/sealed/letters.json', ...media.map((file) => 'archive/christmas/sealed/media/' + file)]
const parts = []
const chunks = []
function append({ keyId: id, key, iv, data }) {
  if (id !== keyId) throw Error('Lock changed. Seal the story and media again locally.')
  const chunk = Buffer.from(data, 'base64')
  parts.push({ key, iv, size: chunk.length })
  chunks.push(chunk)
}
append(await seal(story))
for (const file of files) append(JSON.parse(await readFile(file, 'utf8')))
const payload = Buffer.concat(chunks)
const name = 'chapter-' + createHash('sha256').update(payload).digest('hex').slice(0, 16) + '.bin'
const outDir = resolve('preview/christmas')
await build({
  configFile: false,
  root: 'archive/christmas/gate',
  publicDir: false,
  base: '/my-love/',
  define: {
    __CHAPTER__: JSON.stringify({ name, parts }),
  },
  build: { outDir, emptyOutDir: true },
})
await writeFile(resolve(outDir, name), payload)

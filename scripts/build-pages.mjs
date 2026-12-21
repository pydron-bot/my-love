import { build } from 'vite'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { aes, rsa } from '../gate/keys.js'
import lock from '../gate/lock.json' with { type: 'json' }

// Keep all plaintext story output in memory. Fail if a new asset isn't embedded.
const result = await build({
  mode: 'pages',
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

const key = await crypto.subtle.generateKey(aes, true, ['encrypt'])
const iv = crypto.getRandomValues(new Uint8Array(12))
const payload = await crypto.subtle.encrypt({ name: aes.name, iv }, key, new TextEncoder().encode(story))
const publicKey = await crypto.subtle.importKey('spki', Buffer.from(lock.publicKey, 'base64'), rsa, false, [
  'wrapKey',
])
const wrapped = await crypto.subtle.wrapKey('raw', key, publicKey, rsa.name)
const name =
  'chapter-' + createHash('sha256').update(new Uint8Array(payload)).digest('hex').slice(0, 16) + '.bin'
const outDir = resolve('dist-pages')
await build({
  configFile: false,
  root: 'gate',
  publicDir: false,
  base: '/my-love/',
  define: {
    __CHAPTER__: JSON.stringify({
      name,
      iv: Buffer.from(iv).toString('base64'),
      key: Buffer.from(wrapped).toString('base64'),
    }),
  },
  build: { outDir, emptyOutDir: true },
})
await writeFile(resolve(outDir, name), new Uint8Array(payload))

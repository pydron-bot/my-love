// Run locally. The Pages runner has only the sealed data and public key.
import { mkdir, readFile, readdir, writeFile, unlink } from 'node:fs/promises'
import { extname } from 'node:path'
import notes from '../../../private/personal.js'
import { seal } from './seal.mjs'

const tributes = JSON.parse(await readFile('private/keepsakes/ornaments.json', 'utf8'))
if (notes.length !== 5 || !Array.isArray(tributes)) throw Error('Check local notes and ornaments')
const save = async (path, value) =>
  writeFile(path, JSON.stringify(await seal(JSON.stringify(value))) + '\n')

await mkdir('archive/christmas/sealed/media', { recursive: true })
if (process.argv.includes('--with-media')) {
  const types = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png',
    '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4',
  }
  const files = (await readdir('private/keepsakes', { withFileTypes: true }))
    .filter((entry) => entry.isFile() && Object.hasOwn(types, extname(entry.name)))
    .map((entry) => entry.name).sort()
  if (!files.length) throw Error('No local media to seal')
  const obsolete = new Set(await readdir('archive/christmas/sealed/media'))
  for (const [index, file] of files.entries()) {
    const content = await readFile('private/keepsakes/' + file, 'base64')
    const name = String(index + 1).padStart(3, '0') + '.json'
    await save('archive/christmas/sealed/media/' + name, {
      ['./keepsakes/' + file]: 'data:' + types[extname(file)] + ';base64,' + content,
    })
    obsolete.delete(name)
  }
  for (const name of obsolete) {
    if (/^\d+\.json$/.test(name)) await unlink('archive/christmas/sealed/media/' + name)
  }
  console.log('Sealed media files:', files.length)
}
// Keep contributor signatures and private bookkeeping out of the gift.
const ornaments = tributes.map(({ id, word, message, lang, translation, alt }) => ({
  id, word, message, lang, translation, alt,
}))
await save('archive/christmas/sealed/letters.json', { notes, tributes: ornaments })
console.log('Sealed notes:', notes.length, 'Ornaments:', tributes.length)

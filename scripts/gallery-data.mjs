import {
  readFileSync,
  readdirSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  existsSync,
  statSync,
} from 'node:fs'
import { randomUUID } from 'node:crypto'
import { extname, join } from 'node:path'

export const types = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.webm': 'video/webm',
}
export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
export function library(folder = 'private/gallery') {
  const file = join(folder, 'story.json'),
    uploads = join(folder, 'uploads'),
    backup = join(folder, 'history')
  const media = new Map()
  function register(dir, name) {
    const type = types[extname(name)]
    if (type && /^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(name)) {
      const path = join(dir, name)
      media.set(name, { path, type, size: statSync(path).size })
    }
  }
  mkdirSync(uploads, { recursive: true })
  mkdirSync(backup, { recursive: true })
  for (const dir of ['assets/story', 'private/keepsakes', 'private/gallery/images', uploads]) {
    for (const name of readdirSync(dir)) register(dir, name)
  }
  function validate(data) {
    const files = new Set()
    function field(s, name, required = false) {
      check(typeof s === 'string' && (!required || s.trim()), 'Please fill in ' + name + '.')
      return s
    }
    function list(a, max = 500, min = 0) {
      check(
        Array.isArray(a) && a.length >= min && a.length <= max,
        'Check the number of rooms and paintings.',
      )
      return a
    }
    function asset(key, image = false) {
      const item = media.get(key)
      check(
        item && (!image || item.type.startsWith('image/')),
        'Choose an available ' + (image ? 'picture' : 'file') + '.',
      )
      files.add(key)
      return key
    }
    function note(n) {
      return {
        title: field(n.title, 'a title', true),
        date: field(n.date, 'the date'),
        text: field(n.text, 'the note'),
        songs: list(n.songs).map((s) => {
          check(/^[\w-]{11}$/.test(s.track), 'Enter the 11-character YouTube video ID for each song.')
          return {
            title: field(s.title, 'a song title', true),
            artist: field(s.artist, 'the artist'),
            track: s.track,
          }
        }),
        extras: list(n.extras).map((e) => ({
          title: field(e.title, 'a keepsake title', true),
          text: field(e.text, 'the message'),
          file: e.file ? asset(e.file) : '',
        })),
      }
    }
    const rooms = list(data.rooms, 80, 1).map((r) => ({
      title: field(r.title, 'a gallery name', true),
      intro: field(r.intro, 'the introduction'),
      tone: ['rose', 'blue', 'gold', 'lilac', 'sage', 'night'].includes(r.tone) ? r.tone : 'rose',
      hidden: !!r.hidden,
      kind: ['classic', 'stars', 'garden', 'future'].includes(r.kind) ? r.kind : 'classic',
      paintings: list(r.paintings, 100, 1).map((p) => ({
        ...note(p),
        art: asset(p.art, true),
        quartet: !!p.quartet,
        activity: field(p.activity, 'an activity'),
      })),
    }))
    check(
      rooms.some((r) => !r.hidden),
      'Leave at least one gallery visible.',
    )
    return { story: { rooms, letter: note(data.letter) }, files }
  }
  function load(name) {
    if (name)
      check(/^\d{13}-[\da-f-]+\.json$/.test(name) && existsSync(join(backup, name)), 'Backup not found.', 404)
    const data = JSON.parse(readFileSync(name ? join(backup, name) : file, 'utf8'))
    return { revision: data.revision, ...validate(data.story) }
  }
  function save({ story, revision }) {
    const clean = validate(story).story
    const previous = load()
    check(
      revision === previous.revision,
      'Another tab saved changes. Reload to see them before editing further.',
      409,
    )
    const next = { revision: randomUUID(), story: clean }
    const temp = file + '.' + next.revision
    writeFileSync(temp, JSON.stringify(next, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
    writeFileSync(join(backup, Date.now() + '-' + next.revision + '.json'), readFileSync(file), {
      flag: 'wx',
      mode: 0o600,
    })
    renameSync(temp, file)
    return next.revision
  }
  function upload(bytes, type) {
    const ext = Object.keys(types).find((k) => types[k] === type)
    check(ext && bytes.length > 0, 'Use JPG, PNG, WebP, MP3, M4A, MP4 or WebM.')
    const name = randomUUID() + ext
    writeFileSync(join(uploads, name), bytes, { flag: 'wx', mode: 0o600 })
    register(uploads, name)
    return name
  }
  function gallery(offline) {
    const { story } = load()
    story.rooms = story.rooms.filter((r) => !r.hidden)
    const { files } = validate(story)
    const assets = {}
    let total = 0
    for (const name of files) {
      const { path, type, size } = media.get(name)
      total += size
      check(
        !offline || total <= 100 * 1024 * 1024,
        'The offline file would be too large. Use the local preview or shorten your clips to stay under 100 MB of media.',
        413,
      )
      assets[name] = offline ? 'data:' + type + ';base64,' + readFileSync(path, 'base64') : '/media/' + name
    }
    return { ...story, assets }
  }
  return {
    validate,
    media,
    load,
    save,
    upload,
    gallery,
    history: () =>
      readdirSync(backup)
        .filter((n) => n.endsWith('.json'))
        .sort()
        .reverse(),
  }
}

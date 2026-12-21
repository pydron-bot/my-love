const $ = (id) => document.getElementById(id)
const edit = $('edit'),
  modal = $('picker'),
  status = $('status')
let selected = 0,
  frame = 0,
  dirty = false,
  busy = false
async function api(url, body) {
  const result = await fetch(
    url,
    body === undefined ? {} : { method: 'POST', headers: { 'X-Studio': '1' }, body },
  )
  const data = await result.json()
  if (!result.ok) throw new Error(data.error)
  return data
}
function message(text, error = false) {
  status.textContent = text
  status.classList.toggle('error', error)
}
function fail(e) {
  message(e.message, true)
}
const data = await api('/story').catch((e) => {
  fail(e)
  throw e
})
const rooms = () => data.story.rooms
const image = (name) => /\.(jpg|png|webp)$/.test(name)
const media = (name) => '/media/' + name
const scenes = {
  classic: 'Marble gallery',
  stars: 'Floating tributes',
  garden: 'Optional garden',
  future: 'Unfinished gallery',
}
const modes = {
  '': 'Personal note',
  album: 'Photo album',
  candles: 'Light candles',
  tavern: 'Enter the Tavern',
  dance: 'Wind the music box',
  beach: 'Beach walk',
  key: 'Turn a key',
  bella: 'Find Bella',
  tickets: 'Ticket collection',
  tree: 'Decorate the tree',
}
function el(parent, tag, text = '', className = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  parent.append(node)
  return node
}
const group = (parent, css = 'line') => el(parent, 'div', '', css)
const btn = (parent, text, run, css = '') => {
  const b = el(parent, 'button', text, css)
  b.onclick = run
  return b
}
function changed() {
  dirty = true
  message('Unsaved changes')
}
function navigate(i, j = 0) {
  const different = i !== selected
  selected = i
  frame = j
  render()
  if (different) window.scrollTo(0, 0)
}
function refresh() {
  changed()
  render()
}
function field(parent, title, obj, key, options) {
  const label = el(parent, 'label', title)
  const node = el(
    label,
    Array.isArray(options) || typeof options === 'object'
      ? 'select'
      : typeof options === 'number'
        ? 'textarea'
        : 'input',
  )
  if (node.tagName === 'SELECT') {
    for (const [value, text] of Object.entries(
      Array.isArray(options) ? Object.fromEntries(options.map((o) => [o, o])) : options,
    ))
      node.add(new Option(text, value))
  }
  if (typeof options === 'number') node.rows = options
  if (options === 'check') {
    label.className = 'inline'
    node.type = 'checkbox'
    node.checked = obj[key]
  } else node.value = obj[key]
  node.oninput = () => {
    obj[key] = node.type === 'checkbox' ? node.checked : node.value
    changed()
    if (key === 'title' || key === 'hidden') nav()
    if (key === 'title' && obj === rooms()[selected]?.paintings[frame])
      document.querySelector('.tabs .active span').textContent = obj.title
  }
  return node
}
function arrange(parent, array, index, what, select, min = 0) {
  function move(step) {
    array.splice(index + step, 0, ...array.splice(index, 1))
    select(index + step)
    refresh()
  }
  btn(parent, '↑', () => move(-1)).disabled = index === 0
  btn(parent, '↓', () => move(1)).disabled = index === array.length - 1
  btn(
    parent,
    'Remove ' + what,
    () => {
      if (!confirm('Remove this ' + what + ' from the draft?')) return
      array.splice(index, 1)
      select(Math.min(index, array.length - 1))
      refresh()
    },
    'danger',
  ).disabled = array.length <= min
}
function picker(title) {
  $('pickTitle').textContent = title
  $('choices').replaceChildren()
  modal.showModal()
}
function choose(target, key, picturesOnly) {
  picker(picturesOnly ? 'Choose a painting' : 'Choose a keepsake')
  for (const name of data.media) {
    if (picturesOnly && !image(name)) continue
    const b = btn($('choices'), image(name) ? '' : name, () => {
      target[key] = name
      modal.close()
      refresh()
    })
    b.title = b.ariaLabel = name
    if (image(name)) el(b, 'img').src = media(name)
  }
}
function upload(parent, onlyImages, apply, multiple = false) {
  const input = el(parent, 'input')
  input.type = 'file'
  input.multiple = multiple
  input.hidden = true
  input.accept =
    'image/jpeg,image/png,image/webp' + (onlyImages ? '' : ',audio/mpeg,audio/mp4,video/mp4,video/webm')
  btn(parent, onlyImages ? 'Upload photo' : multiple ? '＋ Upload files' : 'Upload file', () => input.click())
  input.onchange = async () => {
    if (!input.files.length) return
    lock(true)
    try {
      for (const file of input.files) {
        if (file.size > 50 * 1024 * 1024) throw new Error('Keep each upload under 50 MB.')
        message('Uploading…')
        const { name } = await api(
          '/upload',
          file.type === 'audio/x-m4a' ? file.slice(0, file.size, 'audio/mp4') : file,
        )
        data.media.unshift(name)
        apply(name)
        changed()
      }
      render()
    } catch (e) {
      render()
      fail(e)
    } finally {
      lock(false)
    }
  }
}
function attachments(root, entry) {
  const extras = group(root, 'tools'),
    top = group(extras)
  el(top, 'h2', 'Keepsakes')
  upload(top, false, (file) => entry.extras.push({ file, title: 'A memory', text: '' }), true)
  btn(top, '＋ Add note', () => {
    entry.extras.push({ file: '', title: 'A note', text: '' })
    refresh()
  })
  el(
    extras,
    'p',
    'Add photos, voice messages, short movies or text. Each file can be up to 50 MB. For anonymous tributes, leave names out of the title, message and recording.',
  )
  entry.extras.forEach((extra, i) => {
    const box = group(extras, 'tools'),
      row = group(box)
    if (image(extra.file)) el(row, 'img').src = media(extra.file)
    else if (extra.file) {
      const player = el(box, /\.(mp4|webm)$/.test(extra.file) ? 'video' : 'audio')
      player.controls = true
      player.src = media(extra.file)
      player.style.maxWidth = '100%'
    }
    field(row, 'Caption', extra, 'title')
    arrange(row, entry.extras, i, 'item', () => {})
    field(box, 'Description or message', extra, 'text', 2)
    const bar = group(box)
    btn(bar, 'Choose file', () => choose(extra, 'file', false))
    upload(bar, false, (file) => (extra.file = file))
    if (extra.file)
      btn(bar, 'Detach', () => {
        extra.file = ''
        refresh()
      })
  })
  const songs = group(root, 'tools'),
    line = group(songs)
  el(line, 'h2', 'YouTube Music')
  btn(line, '＋ Add song', () => {
    entry.songs.push({ title: '', artist: '', track: '' })
    refresh()
  })
  entry.songs.forEach((song, i) => {
    const row = group(songs)
    field(row, 'Song', song, 'title')
    field(row, 'Artist', song, 'artist')
    field(row, 'Video ID', song, 'track')
    arrange(row, entry.songs, i, 'song', () => {})
  })
}
function note(root, n) {
  field(root, 'Title', n, 'title')
  field(root, 'Date or subtitle', n, 'date')
  field(root, 'Message', n, 'text', selected === -1 ? 12 : 6)
}
function nav() {
  const menu = $('rooms'),
    scroll = menu.scrollLeft
  menu.replaceChildren()
  rooms().forEach((room, i) => {
    const b = btn(menu, '', () => navigate(i), selected === i ? 'active' : '')
    el(b, 'img').src = media(room.paintings[0].art)
    const label = group(b, '')
    el(label, 'small', room.hidden ? 'Hidden' : 'Gallery ' + String(i + 1).padStart(2, '0'))
    el(label, 'div', room.title)
  })
  menu.scrollLeft = scroll
  $('letter').classList.toggle('active', selected === -1)
}
function painting() {
  return {
    title: 'A new memory',
    date: '',
    text: '',
    art: 'art3.webp',
    activity: '',
    extras: [],
    songs: [],
    quartet: false,
  }
}
function render() {
  nav()
  edit.replaceChildren()
  if (selected === -1) {
    el(edit, 'h1', 'Birthday letter')
    const box = group(edit, 'box')
    note(box, data.story.letter)
    attachments(box, data.story.letter)
    return
  }
  const r = rooms()[selected],
    p = r.paintings[frame]
  const row = group(edit)
  el(row, 'h2', 'Gallery ' + String(selected + 1).padStart(2, '0'))
  btn(row, 'Preview this room ↗', () => preview(selected)).disabled = r.hidden
  arrange(
    row,
    rooms(),
    selected,
    'gallery',
    (i) => {
      selected = i
      frame = 0
    },
    1,
  )
  const settings = group(edit, 'box')
  field(settings, 'Gallery name', r, 'title')
  const tone = group(settings)
  field(tone, 'Setting', r, 'kind', scenes).onchange = render
  if (r.kind === 'classic')
    field(tone, 'Palette', r, 'tone', ['rose', 'gold', 'blue', 'lilac', 'sage', 'night'])
  field(tone, 'Hide in preview & export', r, 'hidden', 'check').onchange = render
  field(settings, 'Opening inscription', r, 'intro', 3)
  const bar = group(edit)
  el(bar, 'h2', 'Paintings · ' + r.paintings.length)
  btn(bar, '＋ Add painting', () => {
    frame = r.paintings.push(painting()) - 1
    refresh()
  })
  const tabs = group(edit, 'tabs')
  r.paintings.forEach((pic, j) => {
    const tab = btn(tabs, '', () => navigate(selected, j), frame === j ? 'active' : '')
    el(tab, 'img').src = media(pic.art)
    el(tab, 'span', pic.title)
  })
  const current = tabs.children[frame]
  tabs.scrollLeft = current.offsetLeft - tabs.offsetLeft - 20
  const box = group(edit, 'box'),
    tools = group(box)
  el(tools, 'h2', 'Painting ' + (frame + 1))
  arrange(tools, r.paintings, frame, 'painting', (i) => (frame = i), 1)
  const columns = group(box, 'columns'),
    left = group(columns, ''),
    right = group(columns, '')
  el(left, 'img').src = media(p.art)
  btn(left, 'Choose artwork', () => choose(p, 'art', true))
  upload(left, true, (name) => (p.art = name))
  note(right, p)
  const config = group(box)
  if (r.kind !== 'garden') field(config, 'Interaction', p, 'activity', modes)
  if (r.kind !== 'garden') field(config, 'Offer the quartet', p, 'quartet', 'check')
  attachments(box, p)
}
function lock(value) {
  busy = value
  document.querySelector('main').inert = value
  document.querySelector('header').inert = value
}
async function save() {
  if (!dirty) return true
  if (busy) return false
  lock(true)
  try {
    const result = await api('/save', JSON.stringify({ story: data.story, revision: data.revision }))
    data.revision = result.revision
    dirty = false
    message('Saved on server')
    return true
  } catch (e) {
    fail(e)
    return false
  } finally {
    lock(false)
  }
}
async function preview(i) {
  const win = window.open('about:blank', '_blank')
  if (!win) return message('Allow pop-ups to open the preview.', true)
  if (await save())
    win.location.replace(
      '/preview#' +
        rooms()
          .slice(0, i)
          .filter((r) => !r.hidden).length,
    )
  else win.close()
}
$('preview').onclick = () => preview(0)
$('download').onclick = async () => {
  if (!(await save())) return
  try {
    const result = await fetch('/export')
    if (!result.ok) throw new Error((await result.json()).error)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await result.blob())
    a.download = 'Rosemary Gallery.html'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  } catch (e) {
    fail(e)
  }
}
$('save').onclick = save
$('letter').onclick = () => navigate(-1)
$('addRoom').onclick = () => {
  selected =
    rooms().push({
      title: 'New gallery',
      intro: '',
      tone: 'rose',
      kind: 'classic',
      hidden: true,
      paintings: [painting()],
    }) - 1
  frame = 0
  refresh()
}
$('history').onclick = async () => {
  try {
    const items = await api('/history')
    picker('Earlier drafts')
    el(
      $('choices'),
      'p',
      'Choose a saved draft to load into the editor. Save changes to make it current. Uploaded files stay on disk.',
    )
    if (!items.length) el($('choices'), 'p', 'Your first save will create a backup here.')
    for (const id of items)
      btn($('choices'), new Date(Number(id.slice(0, 13))).toLocaleString(), async () => {
        if (dirty && !confirm('Replace your unsaved changes with this draft?')) return
        try {
          data.story = await api('/history/' + id)
          modal.close()
          navigate(0)
          changed()
        } catch (e) {
          fail(e)
        }
      })
  } catch (e) {
    fail(e)
  }
}
window.onbeforeunload = (e) => {
  if (dirty || busy) {
    e.preventDefault()
    e.returnValue = true
  }
}
window.onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    save()
  }
}
render()
message('Saved on server')

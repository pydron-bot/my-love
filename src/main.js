import '@fontsource/great-vibes/latin-400.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/jost/latin-500.css'
import './style.css'
import { music, snow } from './ambience.js'

import { notes, tributes, media } from '#story'

const opened = new Set()
const $ = (id) => document.getElementById(id)
const dialog = document.querySelector('dialog')
const originalHeading = $('finale').querySelector('h2').innerHTML
const originalInvitation = $('finale').querySelector('p').textContent
const originalButton = $('letter').innerHTML
const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>'
const heart = '<svg aria-hidden="true"><use href="#heart"/></svg>'
const stops = [
  [0.19, 0.575, 'Touch the piano keys', 'Play the piano'],
  [0.537, 0.872, 'Open the envelope', 'Read the envelope'],
  [0.856, 0.716, 'Unwrap the little gift', 'Unwrap the gift'],
  [0.904, 0.316, 'Touch the pink bow', 'Explore the tree'],
  [0.52, 0.48, 'Touch the quartet', 'Visit the quartet'],
]
// The narrower illustration shows the whole quartet on a portrait phone.
const portraitStops = [
  [0.21, 0.554],
  [0.549, 0.799],
  [0.813, 0.604],
  [0.881, 0.406],
  [0.494, 0.445],
]
const storageKey = 'ml-chapter-1'
let progress = 0
try {
  const saved = Number(localStorage.getItem(storageKey))
  if (Number.isInteger(saved) && saved > 0 && saved <= stops.length) progress = saved
} catch {
  /* Private browsing can disable storage. */
}

function save(value) {
  progress = value
  try {
    localStorage.setItem(storageKey, String(value))
  } catch {}
}

function changeScene(scene, moveFocus = true) {
  if (dialog.open) dialog.close()
  $('stage').dataset.scene = scene
  for (const id of ['cover', 'room', 'finale']) $(id).hidden = scene !== id
  $('back').hidden = scene === 'cover'
  $('back').ariaLabel = scene === 'finale' ? 'Return to the Tavern' : 'Return to the beginning'
  $('restart').hidden = progress === 0
  $('begin').innerHTML = (progress ? 'Continue' : 'Step inside') + arrow
  if (scene === 'room') setRoom()
  snow(scene)
  if (moveFocus)
    $(scene === 'finale' ? 'letter' : scene === 'room' ? 'spark' : 'begin').focus({ preventScroll: true })
}

function setRoom() {
  const current = Math.min(progress, 4)
  $('hint').textContent = stops[current][2]
  $('spark').ariaLabel = stops[current][3]
  $('memories').replaceChildren()
  stops.forEach((stop, i) => {
    const b = document.createElement('button')
    b.innerHTML = i === 4 ? '<svg><use href="#star"/></svg>' : heart
    b.disabled = i > current
    b.ariaLabel = i < current ? notes[i].title : stop[3]
    b.title = b.ariaLabel
    if (i === current) b.setAttribute('aria-current', 'step')
    b.onclick = () => visit(i)
    $('memories').append(b)
  })
  frameRoom()
}

// Keep the point of interest in view even on a very narrow screen.
function frameRoom() {
  const w = $('room').clientWidth
  const h = $('room').clientHeight
  if (!w || !h) return
  const portrait = w / h < 0.78
  $('inside').classList.toggle('portrait', portrait)
  const [u, v] = (portrait ? portraitStops : stops)[Math.min(progress, 4)]
  const aspect = portrait ? 941 / 1672 : 1672 / 941
  const width = Math.max(w, h * aspect)
  const height = width / aspect
  const clamp = (target, min, max) => Math.max(min, Math.min(max, target))
  const x = clamp(w / 2 - width * u, w - width, 0)
  const y = clamp(h * 0.52 - height * v, h - height, 0)
  Object.assign($('inside').style, {
    width: width + 'px',
    height: height + 'px',
    left: x + 'px',
    top: y + 'px',
  })
  Object.assign($('spark').style, { left: x + u * width + 'px', top: y + v * height + 'px' })
}
new ResizeObserver(frameRoom).observe($('room'))

function stopMedia() {
  dialog.querySelectorAll('audio,video').forEach((el) => el.pause())
  music.duck(false)
}

function showDialog(title, date) {
  stopMedia()
  dialog.classList.remove('gallery')
  $('heading').textContent = title
  $('when').textContent = date
  $('content').replaceChildren()
  $('keyboard').hidden = true
  if (!dialog.open) dialog.showModal()
  $('heading').focus({ preventScroll: true })
  dialog.scrollTop = 0
}

function visit(index) {
  if (index === 4) {
    save(5)
    changeScene('finale')
    music.chime()
  } else if (index === 0 && !progress) piano()
  else readNote(index)
}

function piano() {
  showDialog('A little duet', 'You & me')
  $('keyboard').hidden = false
  $('keys').replaceChildren()
  const tune = [0, 2, 4]
  let played = 0
  $('instruction').textContent = 'Play the three glowing keys, one at a time.'
  $('next').textContent = 'Play it for me'
  $('next').onclick = () => {
    music.chime()
    readNote(0)
  }
  const keys = [60, 62, 64, 65, 67, 69, 71].map((pitch, i) => {
    const key = document.createElement('button')
    key.ariaLabel = 'Piano key ' + 'CDEFGAB'[i]
    key.onclick = () => {
      music.note(pitch)
      if (i !== tune[played]) return
      key.className = 'played'
      key.ariaLabel = key.ariaLabel.replace(', glowing', ', played')
      key.innerHTML = heart
      played++
      if (played < 3) {
        $('instruction').textContent = played === 1 ? 'Two more glowing keys.' : 'One last note.'
        light(keys[tune[played]])
      } else {
        $('instruction').textContent = 'And here’s where our song began.'
        $('next').innerHTML = 'Our first notes ' + arrow
        $('next').onclick = () => readNote(0)
        music.chime(0.32)
      }
    }
    $('keys').append(key)
    return key
  })
  function light(key) {
    key.className = 'lit'
    key.innerHTML = '<svg><use href="#star"/></svg>'
    key.ariaLabel += ', glowing'
  }
  light(keys[0])
}

function readNote(index) {
  const note = notes[index]
  const last = index === 4
  showDialog(note.title, note.date)
  appendMedia(note)
  for (const line of note.text) {
    const paragraph = document.createElement('p')
    paragraph.textContent = line
    $('content').append(paragraph)
  }
  if (index === 3 && tributes.length) {
    $('next').innerHTML = 'See the ornaments ' + arrow
    $('next').onclick = () => showOrnaments()
    return
  }
  $('next').innerHTML =
    (last
      ? 'Close my letter'
      : index < progress
        ? 'Back to the Tavern'
        : ['Find our table', 'Look under the tree', 'One more memory', 'Back to the quartet'][index]) + arrow
  $('next').onclick = () => finishNote(index)
}

function appendMedia(note) {
  if (!note.id) return
  for (const [path, url] of Object.entries(media)) {
    const filename = path.split('/').pop()
    if (!filename.startsWith(note.id + '.')) continue
    const tag = filename.endsWith('.mp4') ? 'video' : /\.(mp3|m4a)$/.test(filename) ? 'audio' : 'img'
    const item = document.createElement(tag)
    item.src = url
    if (tag === 'img') item.alt = note.alt || note.title || note.from
    else {
      item.controls = true
      item.playsInline = true
      item.preload = 'metadata'
      item.onplay = () => {
        for (const other of dialog.querySelectorAll('audio,video')) if (other !== item) other.pause()
        music.duck(true)
      }
      item.onpause = () => music.duck([...dialog.querySelectorAll('audio,video')].some((el) => !el.paused))
    }
    $('content').append(item)
  }
}

function showOrnaments(returningTo) {
  showDialog('Through their eyes', 'Friends & family')
  dialog.classList.add('gallery')
  const intro = document.createElement('p')
  intro.textContent =
    'I asked some people who love you what makes you, you. Touch an ornament to read their words.'
  const ornaments = document.createElement('div')
  ornaments.id = 'ornaments'
  $('content').append(intro, ornaments)
  tributes.forEach((tribute, index) => {
    const button = document.createElement('button')
    const label = tribute.word || tribute.from
    const seen = opened.has(index)
    button.classList.toggle('opened', seen)
    button.ariaLabel = label + (seen ? ', opened' : ', unopened')
    button.innerHTML = '<span>' + heart + '</span>'
    button.append(label)
    button.onclick = () => {
      opened.add(index)
      music.note([72, 76, 79, 84][index % 4])
      showDialog(tribute.from, 'With love from')
      appendMedia(tribute)
      const message = document.createElement('p')
      message.textContent = tribute.message
      message.lang = tribute.lang || 'en'
      message.className = 'tribute'
      $('content').append(message)
      if (tribute.translation) {
        const details = document.createElement('details')
        const summary = document.createElement('summary')
        summary.textContent = 'English translation'
        const translation = document.createElement('p')
        translation.textContent = tribute.translation
        translation.className = 'tribute'
        details.append(summary, translation)
        $('content').append(details)
      }
      $('next').textContent = 'Back to the ornaments'
      $('next').onclick = () => showOrnaments(index)
    }
    ornaments.append(button)
  })
  $('next').innerHTML = (progress > 3 ? 'Back to the Tavern' : 'Back to the quartet') + arrow
  $('next').onclick = () => finishNote(3)
  if (returningTo !== undefined) ornaments.children[returningTo].focus()
}

function finishNote(index) {
  const last = index === 4
  dialog.close()
  if (last) {
    $('finale').classList.add('finished')
    $('finale').querySelector('h2').innerHTML = '<em>I love you,</em>Rosemary'
    $('finale').querySelector('p').textContent = 'Merry Christmas, my love.'
    $('letter').innerHTML = 'Read again ' + heart
    music.chime()
    $('letter').focus()
    return
  }
  save(Math.max(index + 1, progress))
  changeScene('room')
}

dialog.addEventListener('close', stopMedia)
$('close').onclick = () => dialog.close()
$('spark').onclick = () => visit(Math.min(progress, 4))
$('letter').onclick = () => readNote(4)
$('back').onclick = () => changeScene($('finale').hidden ? 'cover' : 'room')
$('sound').onclick = () => music.toggle()
$('begin').onclick = () => {
  music.start()
  changeScene(progress === 5 ? 'finale' : 'room')
}
$('restart').onclick = () => {
  opened.clear()
  save(0)
  $('finale').classList.remove('finished')
  $('finale').querySelector('h2').innerHTML = originalHeading
  $('finale').querySelector('p').textContent = originalInvitation
  $('letter').innerHTML = originalButton
  $('begin').click()
}
changeScene('cover', false)

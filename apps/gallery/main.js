import './style.css'
import { MathUtils, Vector3 } from 'three'
import { createHall, stops as normalStops } from './hall.js'
import { dreamStops } from './worlds.js'
import { notes } from './notes.js'
import quartet from '../../private/keepsakes/ring.mp3'

const $ = (id) => document.getElementById(id)
const { rooms, letter, assets } = JSON.parse($('collection').textContent)
const canvas = $('hall'),
  panel = $('panel')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = MathUtils.clamp
const deltaAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const pose = { zoom: 1, x: 0, yaw: 0, z: 0, pitch: 0, bob: 0 }
const keys = new Set(),
  opened = new Set(),
  pins = [],
  dots = []
let hall,
  move,
  drag,
  view = -1,
  raf,
  last = 0,
  time = 0,
  dirty = true
let roomIndex = 0,
  room,
  offset = 0,
  memories = [],
  stops = normalStops,
  envelope,
  inside = '',
  dog = null
const music = new Audio(quartet)
music.loop = true
music.volume = 0.48
function updateMusic() {
  const playing = !music.paused
  const label = playing ? 'Pause the quartet' : 'Play the quartet'
  $('sound').setAttribute('aria-pressed', String(playing))
  $('sound').ariaLabel = label
  $('sound').title = label
  $('play').textContent = label
}
function toggleMusic() {
  if (music.paused)
    music.play().catch(() => {
      $('tip').textContent = 'Audio unavailable in this browser'
    })
  else music.pause()
}
$('play').onclick = $('sound').onclick = toggleMusic
music.onplay = music.onpause = updateMusic
const details = notes({ assets, enter, music, toggleMusic, findDog })
const kind = () => room.kind
function decorate(node, p) {
  node.style.backgroundImage = 'url("' + assets[p.art] + '")'
}
function button(parent, title, run, icon) {
  const b = document.createElement('button')
  b.title = b.ariaLabel = title
  if (icon) b.innerHTML = '<svg><use href="#' + icon + '"/></svg>'
  b.onclick = run
  parent.append(b)
  return b
}
function paragraphs(node, text) {
  node.replaceChildren()
  for (const line of text.split(/\n\s*\n/)) {
    const p = document.createElement('p')
    p.textContent = line
    node.append(p)
  }
}
function switchRoom(index, page = 0, reset = false) {
  if (index < 0 || index >= rooms.length) return
  panel.close()
  if (reset) opened.clear()
  move = drag = null
  inside = ''
  view = -1
  dog = null
  hall?.dog(false)
  keys.clear()
  roomIndex = index
  room = rooms[index]
  offset = page
  const garden = kind() === 'garden'
  stops = ['stars', 'future'].includes(kind()) ? dreamStops : normalStops
  memories = room.paintings.slice(page, page + 4)
  $('pins').replaceChildren()
  $('progress').replaceChildren()
  pins.length = dots.length = 0
  memories.forEach(({ title }, i) => {
    pins.push(button($('pins'), title, () => visit(i, true), 'star'))
    dots.push(button($('progress'), title, () => visit(i)))
  })
  envelope = button(
    $('progress'),
    'Birthday letter',
    () => (kind() === 'future' ? showLetter() : guide()),
    'mail',
  )
  $('garden').hidden = !garden
  $('garden').style.backgroundImage = garden ? 'url("' + assets[memories[0].art] + '")' : ''
  document.body.className = kind()
  $('number').textContent = 'Gallery ' + (index + 1) + ' / ' + rooms.length
  $('roomName').textContent = room.title
  $('backRoom').disabled = index === 0
  $('nextRoom').disabled = index === rooms.length - 1
  $('progress').hidden = garden
  $('pins').hidden = garden || !hall
  if (garden) music.pause()
  $('inscription').replaceChildren()
  paragraphs(
    $('inscription'),
    garden
      ? room.intro + '\n\n' + memories[0].title + ' · ' + memories[0].date + '\n\n' + memories[0].text
      : room.intro,
  )
  if (garden) {
    room.paintings.forEach((p, i) => {
      if (i === 0 && !p.extras.length && !p.songs.length) return
      const b = button($('inscription'), p.title, () =>
        show({ ...p, activity: '', quartet: false }, 'Back to the garden', () => {}),
      )
      b.textContent = i === 0 ? 'Open keepsakes' : p.title
    })
  }
  $('inscription').classList.toggle('long', !garden && room.intro.length > 180)
  if (hall) {
    Object.assign(pose, target(-1))
    hall
      .hang(
        garden ? 'classic' : kind(),
        room.tone,
        memories.map((m) => assets[m.art]),
      )
      .then(() => (dirty = true))
  }
  update()
}
function nextRoom(dir) {
  const i = roomIndex + dir
  if (rooms[i]?.kind === 'garden') {
    const r = rooms[i]
    show(
      { title: r.title, date: 'An optional visit', text: r.intro, extras: [], songs: [] },
      'Continue past the garden',
      () => {
        const next = i + dir
        if (next < 0) switchRoom(0)
        else if (next >= rooms.length) showLetter()
        else switchRoom(next)
      },
    )
    const visitGarden = button($('activity'), 'Visit the garden', () => switchRoom(i))
    visitGarden.className = 'special'
    visitGarden.textContent = 'Visit the garden'
    return
  }
  if (i >= 0 && i < rooms.length) switchRoom(i)
  else if (dir === 1) showLetter()
  else switchRoom(0)
}
$('nextRoom').onclick = () => nextRoom(1)
$('backRoom').onclick = () => nextRoom(-1)
$('roomTitle').onclick = guide
$('home').onclick = () => switchRoom(0)
const photograph = $('photograph')
const inTavern = () => inside === 'tavern'
let still = reduce.matches,
  dinnerTime = 0,
  zoomTarget = 1
function setMotion(paused) {
  still = paused
  const b = $('motion')
  b.ariaLabel = b.title = still ? 'Play animation' : 'Pause animation'
  b.querySelector('path').setAttribute('d', still ? 'M6 4l13 8-13 8Z' : 'M8 5v14M16 5v14')
  dirty = true
}
$('motion').onclick = () => setMotion(!still)
reduce.onchange = () => setMotion(reduce.matches)
function turn(yaw, pitch) {
  pose.yaw = clamp(yaw, -0.253, 0.225)
  pose.pitch = clamp(pitch, -0.126, 0.14)
  dirty = true
}
function zoom(close, x = 0.285, y = 0.55) {
  zoomTarget = close ? clamp(1.08 / hall.camera.aspect, 1.35, 1.97) : 1
  $('closer').ariaLabel = $('closer').title = close ? 'Show the whole room' : 'Look closer'
  $('plus').style.display = close ? 'none' : ''
  if (close) {
    const dx = (0.5 - x) / pose.zoom,
      dy = (0.5 - y) / (hall.camera.aspect * pose.zoom)
    turn(pose.yaw + Math.atan(dx), pose.pitch + Math.atan(dy))
  } else turn(0, 0)
}
$('center').onclick = () => zoom(false)
$('closer').onclick = () => zoom(zoomTarget === 1)
$('snapshot').onclick = () => photograph.showModal()
photograph.onclick = () => photograph.close()
photograph.onclose = () => {
  dirty = true
  last = 0
}
function update() {
  document.body.classList.toggle('at-tavern', inTavern())
  $('snapshot').hidden = !inTavern() || !memories[view]?.extras.some((item) => item.file === 'ring.jpg')
  canvas.ariaLabel = inTavern()
    ? 'Dinner at the Tavern of Fine Arts. Drag or use arrow keys to look around.'
    : 'Walk through Rosemary’s birthday gallery'

  dirty = true
  const garden = kind() === 'garden',
    future = kind() === 'future',
    focused = view >= 0
  $('inscription').hidden = dog !== null || !!inside || view !== -1 || (!room.intro && !garden)
  $('pins').hidden = !!inside || garden || !hall || dog !== null
  $('progress').hidden = !!inside || garden
  $('bella').hidden = dog === null
  $('constellation').replaceChildren()
  if (kind() === 'stars') {
    for (const pic of room.paintings.filter((p) => opened.has(p))) {
      const span = document.createElement('span')
      span.textContent = '✦ ' + pic.title
      $('constellation').append(span)
    }
  }
  $('tip').textContent = inTavern()
    ? 'Drag to look around · Tap to zoom'
    : garden
      ? ''
      : inside
        ? 'Drag to look around · Tap the floor to walk'
        : dog
          ? 'Look for Bella on the floor'
          : focused
            ? 'Tap the painting to read its note'
            : future
              ? 'Tap a glimpse of tomorrow'
              : 'Drag to look around · Tap the floor to walk'
  $('count').textContent = inside
    ? 'Return to the painting'
    : garden
      ? 'Whenever you’re ready'
      : focused
        ? 'Painting ' + (offset + view + 1) + ' / ' + room.paintings.length
        : future
          ? letter.date
          : room.paintings.length + ' ' + (room.paintings.length === 1 ? 'painting' : 'paintings')
  $('title').textContent = inside
    ? memories[view].title
    : garden
      ? 'Continue the walk'
      : focused
        ? memories[view].title
        : future
          ? 'Read my letter'
          : view === -1
            ? 'Begin the walk'
            : 'Find a memory'
  $('prev').disabled = !inside && view === -1 && !offset && roomIndex === 0
  $('next').ariaLabel = 'Continue the walk'
  envelope.classList.toggle('unlocked', future)
  envelope.ariaLabel = envelope.title = future ? 'Birthday letter' : 'Gallery guide'
  dots.forEach((dot, i) => {
    if (i === view) dot.setAttribute('aria-current', 'step')
    else dot.removeAttribute('aria-current')
    dot.classList.toggle('seen', opened.has(memories[i]))
    pins[i].classList.toggle('seen', opened.has(memories[i]))
  })
}
function show(n, action, run) {
  move = null
  keys.clear()
  const plain = !n.art
  panel.classList.toggle('plain', plain)
  $('art').className = ''
  if (!plain) decorate($('art'), n)
  $('heading').textContent = n.title
  $('date').textContent = n.date
  paragraphs($('words'), n.text)
  $('continue').textContent = action
  $('continue').onclick = () => {
    panel.close()
    run()
  }
  if (!panel.open) panel.showModal()
  details.mount(!hall && ['bella', 'tavern', 'beach'].includes(n.activity) ? { ...n, activity: '' } : n)
  panel.scrollTop = 0
}
function go(i, open = false) {
  if (i >= room.paintings.length) {
    nextRoom(1)
    return
  }
  if (i < 0) {
    if (roomIndex) nextRoom(-1)
    else visit(-1)
    return
  }
  const page = Math.floor(i / 4) * 4
  if (page !== offset) switchRoom(roomIndex, page)
  visit(i - page, open)
}
function read(i) {
  view = i
  if (dog !== null) {
    dog = null
    hall?.dog(false)
    hall?.enter(kind())
  }
  const n = memories[i]
  opened.add(n)
  update()
  const lastPainting = offset + i + 1 === room.paintings.length
  show(
    n,
    lastPainting
      ? roomIndex === rooms.length - 1
        ? 'Open your birthday letter'
        : 'Next gallery →'
      : 'Next memory →',
    () => go(offset + i + 1),
  )
}
function showLetter() {
  show(letter, 'Back to the entrance', () => switchRoom(0, 0, true))
}
function guide() {
  if (inside) {
    inside = ''
    hall.enter(kind())
    Object.assign(pose, target(view))
    update()
  }
  show(
    {
      title: 'Your galleries',
      date: 'April 24 · 2027',
      text: 'Choose a room or a painting. Take as much time as you like.',
      extras: [],
      songs: [],
    },
    'Back to the gallery',
    () => {},
  )
  const list = $('words')
  rooms.forEach((r, j) => {
    const line = button(list, r.title, () => switchRoom(j))
    line.className = 'index'
    const icon = document.createElement('i')
    decorate(icon, r.paintings[0])
    line.append(icon, j + 1 + ' · ' + r.title)
    if (r.kind === 'garden') {
      line.append('  ·  Optional')
      return
    }
    const mini = document.createElement('div')
    mini.className = 'mini'
    list.append(mini)
    r.paintings.forEach((m, k) => {
      const b = button(mini, m.title, () => {
        switchRoom(j, Math.floor(k / 4) * 4)
        visit(k % 4, true)
      })
      b.textContent = (opened.has(m) ? '♥ ' : '') + m.title
    })
  })
  const b = button(list, 'Birthday letter', showLetter)
  b.className = 'index'
  b.textContent = '♡  Birthday letter'
}
function enter(mode) {
  if (!hall) return
  panel.close()
  move = drag = null
  keys.clear()
  inside = mode
  if (inTavern()) {
    const memory = memories[view]
    pose.quartet = memory.quartet
    $('evening').textContent = memory.date
    const photo = memory.extras.find((item) => item.file === 'ring.jpg')
    if (photo) {
      const img = photograph.querySelector('img')
      img.src = assets[photo.file]
      img.alt = photo.text || photo.title
    }
    setMotion(reduce.matches)
    pose.bowTime = music.paused ? 0 : music.currentTime
    dinnerTime = 0
    pose.zoom = 1
    zoom(false)
  }
  hall.enter(mode)
  update()
  Object.assign(pose, { x: 0, z: 5.6, pitch: 0, yaw: 0 })
}
function leave() {
  drag = null
  keys.clear()
  inside = ''
  hall.enter(kind())
  Object.assign(pose, target(view))
  read(view)
}
function findDog() {
  if (!hall) return
  panel.close()
  dog = view
  hall.enter('classic')
  hall.dog(true)
  visit(-1)
}
$('bella').onclick = () => {
  const i = dog
  dog = null
  hall.dog(false)
  hall.enter(kind())
  visit(i, true)
}
$('prev').onclick = () =>
  inside
    ? leave()
    : kind() === 'garden'
      ? nextRoom(-1)
      : view >= 0 && view === 0 && !offset
        ? visit(-1)
        : go(offset + Math.max(0, view) - 1)
$('next').onclick = () =>
  inside ? leave() : kind() === 'garden' ? nextRoom(1) : go(offset + Math.max(0, view + 1))
$('action').onclick = () => {
  if (inside) return leave()
  if (kind() === 'garden') return nextRoom(1)
  if (view >= 0) return visit(view, true)
  if (kind() === 'future') return showLetter()
  const i = memories.findIndex((m) => !opened.has(m))
  visit(i < 0 ? 0 : i)
}
$('guide').onclick = guide
$('dismiss').onclick = () => panel.close()
panel.onclick = (e) => {
  if (e.target !== panel) return
  const bounds = panel.getBoundingClientRect()
  if (
    e.clientX < bounds.left ||
    e.clientX > bounds.right ||
    e.clientY < bounds.top ||
    e.clientY > bounds.bottom
  )
    panel.close()
}
panel.onclose = () => {
  if (!panel.open) details.stop()
  last = 0
  dirty = true
}
function target(i) {
  const tall = hall.camera.aspect < 0.82
  if (i < 0 && dog !== null) return { x: 0, z: 5.9, pitch: -0.19, yaw: 0 }
  if (i < 0)
    return {
      x: tall ? -0.93 : 0.44,
      z: tall ? 6.32 : 5.55,
      pitch: tall ? 0.093 : 0.112,
      yaw: tall ? 0.132 : 0.089,
    }
  const { x, z, yaw } = stops[i]
  const distance = i === 3 ? (tall ? 3.85 : 4.1) : tall ? 3.38 : 3.54
  return {
    x: x + Math.sin(yaw) * distance,
    z: z + Math.cos(yaw) * distance,
    yaw,
    pitch: tall ? 0.086 : 0.017,
  }
}
function travel(to, after) {
  const d = Math.hypot(to.x - pose.x, to.z - pose.z)
  move = {
    from: { ...pose },
    to: { ...to, yaw: pose.yaw + deltaAngle(to.yaw - pose.yaw) },
    after,
    elapsed: 0,
    duration: reduce.matches ? 0 : clamp(0.62 + d * 0.17, 0.55, 2.35),
  }
  dirty = true
}
function visit(i, open = false) {
  if (!hall) {
    if (i >= 0) read(i)
    else guide()
    return
  }
  if (i >= 0 && view === i && !move && open) {
    read(i)
    return
  }
  view = i
  update()
  travel(target(i), () => {
    if (open) read(i)
  })
}
function free() {
  move = null
  if (!inside && view !== -2) {
    view = -2
    update()
  }
  dirty = true
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: pose.yaw, pitch: pose.pitch, active: false }
}
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (!drag.active && Math.hypot(dx, dy) < 6) return
  drag.active = true
  free()
  if (inTavern())
    return turn(
      drag.yaw + (dx * 0.62) / canvas.clientWidth / pose.zoom,
      drag.pitch + (dy * 0.46) / canvas.clientHeight / pose.zoom,
    )
  const factor = 2.3 / Math.max(540, canvas.clientHeight)
  pose.yaw = drag.yaw + dx * factor
  pose.pitch = clamp(drag.pitch + dy * factor, -1.18, 1.35)
}
canvas.onpointercancel = () => (drag = null)
canvas.onpointerup = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const tap = !drag.active
  drag = null
  if (tap && inTavern())
    return zoom(zoomTarget === 1, e.clientX / canvas.clientWidth, e.clientY / canvas.clientHeight)
  if (!tap || !hall || kind() === 'garden') return
  const hit = hall.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
  if (hit?.dog) {
    $('bella').click()
    return
  }
  if (hit?.point) {
    free()
    travel({ ...pose, x: clamp(hit.point.x, -2.26, 2.26), z: clamp(hit.point.z, -8.51, 6.42) })
  } else if (hit && memories[hit.index]) visit(hit.index, true)
}
window.addEventListener('keydown', (e) => {
  if (panel.open || photograph.open || e.altKey || e.metaKey || e.ctrlKey || !hall || kind() === 'garden')
    return
  const k = e.key.toLowerCase()
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    e.preventDefault()
    keys.add(k)
    free()
  } else if (k === 'h' || k === '?') guide()
  else if (k === 'escape') inside ? leave() : visit(-1)
  else if (k === 'enter' && !e.target.closest('button')) $('action').click()
})
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
window.addEventListener('blur', () => {
  keys.clear()
  drag = null
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) music.pause()
  last = 0
  dirty = true
})
function tick(dt) {
  time += dt
  pose.bob = 0
  if (move) {
    move.elapsed += dt
    const t = move.duration ? Math.min(1, move.elapsed / move.duration) : 1
    const a = t * t * (3 - 2 * t)
    for (const k of ['x', 'z', 'yaw', 'pitch']) pose[k] = MathUtils.lerp(move.from[k], move.to[k], a)
    pose.bob = 0.019 * Math.sin(t * Math.PI * 6) * Math.sin(t * Math.PI)
    if (t === 1) {
      const after = move.after
      move = null
      after?.()
    }
  } else if (keys.size) {
    const pressed = (...names) => Number(names.some((n) => keys.has(n)))
    if (inTavern()) {
      const x = pressed('arrowleft', 'a') - pressed('arrowright', 'd')
      const y = pressed('arrowup', 'w') - pressed('arrowdown', 's')
      return turn(pose.yaw + x * dt * 0.33, pose.pitch + y * dt * 0.24)
    }
    pose.yaw += (pressed('arrowleft') - pressed('arrowright')) * dt * 1.42
    const f = pressed('w', 'arrowup') - pressed('s', 'arrowdown'),
      s = pressed('d') - pressed('a')
    const speed = (dt * 2.85) / Math.max(Math.hypot(f, s), 1)
    pose.x = clamp(pose.x + speed * (s * Math.cos(pose.yaw) - f * Math.sin(pose.yaw)), -2.26, 2.26)
    pose.z = clamp(pose.z - speed * (f * Math.cos(pose.yaw) + s * Math.sin(pose.yaw)), -8.51, 6.42)
  }
}
const pinPos = new Vector3()
function markers() {
  let lastX = -200
  for (const [i, p] of pins.entries()) {
    const { x, y, z, yaw } = stops[i]
    pinPos.set(x + 0.1 * Math.sin(yaw), y - 0.65, z + 0.1 * Math.cos(yaw)).project(hall.camera)
    const u = ((pinPos.x + 1) * innerWidth) / 2,
      v = ((1 - pinPos.y) * innerHeight) / 2
    p.hidden =
      pinPos.z > 1 ||
      pinPos.z < 0 ||
      u < 24 ||
      u > innerWidth - 24 ||
      v < (innerWidth <= 820 && innerHeight > 600 ? 143 : 97) ||
      v > innerHeight - 138 ||
      Math.abs(lastX - u) < 49 ||
      view === i ||
      !!move
    if (!p.hidden) {
      p.style.transform = 'translate(' + (u - 18) + 'px,' + (v - 18) + 'px)'
      lastX = u
    }
  }
}
function frame(now) {
  raf = requestAnimationFrame(frame)
  if (panel.open || photograph.open || document.hidden || kind() === 'garden') return
  if (!dirty && !move && !keys.size && ((inTavern() ? still : reduce.matches) || now - last < 32)) return
  const dt = last ? Math.min(move ? 0.3 : 0.1, (now - last) / 1000) : 0.016
  last = now
  dirty = false
  tick(dt)
  if (inTavern()) {
    if (!still) {
      dinnerTime += dt
      pose.bowTime = music.paused ? pose.bowTime + dt : music.currentTime
    }
    pose.zoom = reduce.matches ? zoomTarget : MathUtils.damp(pose.zoom, zoomTarget, 12, dt)
    if (Math.abs(pose.zoom - zoomTarget) < 0.002) pose.zoom = zoomTarget
    if (pose.zoom !== zoomTarget) dirty = true
    hall.draw(pose, dinnerTime)
    return
  }
  hall.draw(pose, reduce.matches ? 0 : time)
  markers()
}
window.addEventListener('resize', () => {
  if (!hall) return
  hall.resize()
  if (inTavern() && zoomTarget !== 1) zoomTarget = clamp(1.08 / hall.camera.aspect, 1.35, 1.97)
  if (!inside && view !== -2) {
    if (move) travel(target(view), move.after)
    else Object.assign(pose, target(view))
  }
  dirty = true
})
const proposal =
  location.hash === '#tavern'
    ? rooms.findIndex((r) => r.paintings.some((m) => m.activity === 'tavern' && m.quartet))
    : -1
const start = proposal >= 0 ? proposal : clamp(parseInt(location.hash.slice(1)) || 0, 0, rooms.length - 1)
switchRoom(start)
createHall(canvas)
  .then((result) => {
    hall = result
    if (proposal >= 0) {
      const i = room.paintings.findIndex((m) => m.activity === 'tavern' && m.quartet)
      switchRoom(start, Math.floor(i / 4) * 4)
      view = i % 4
      enter('tavern')
    } else switchRoom(start)
    frame(performance.now())
    $('loading').classList.add('done')
  })
  .catch((err) => {
    console.error(err)
    if (raf) cancelAnimationFrame(raf)
    hall = null
    $('loading').classList.add('done')
    $('pins').hidden = true
    guide()
  })

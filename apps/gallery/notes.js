const $ = (id) => document.getElementById(id)
function el(parent, tag, text = '', cls = '') {
  const n = document.createElement(tag)
  n.textContent = text
  n.className = cls
  parent.append(n)
  return n
}
const found = new Set()
export function notes({ assets, enter, music, toggleMusic, findDog }) {
  const extras = $('extras'),
    game = $('activity')
  function button(parent, title, action, cls = 'line') {
    const b = el(parent, 'button', title, cls)
    b.onclick = action
    return b
  }
  function playMedia(node) {
    node.controls = true
    node.onplay = () => music.pause()
    if (node.tagName === 'VIDEO') node.playsInline = true
  }
  function stop() {
    for (const player of extras.querySelectorAll('audio,video')) player.pause()
  }
  function mount(p) {
    stop()
    game.replaceChildren()
    extras.replaceChildren()
    $('play').hidden = !p.quartet
    const { activity, extras: items, songs } = p
    function card(parent, item) {
      stop()
      parent.replaceChildren()
      if (item.file) {
        const tag = /\.(mp3|m4a)$/.test(item.file)
          ? 'audio'
          : /\.(mp4|webm)$/.test(item.file)
            ? 'video'
            : 'img'
        const node = el(parent, tag)
        node.src = assets[item.file]
        if (tag === 'img') node.alt = item.text || item.title
        else playMedia(node)
      }
      el(parent, 'h3', item.title)
      el(parent, 'p', item.text)
    }
    function album() {
      if (!items.length) return
      const pages = el(extras, 'div', '', 'album')
      const content = el(pages, 'div')
      let current = 0
      const bar = el(pages, 'div', '', 'pagebar')
      const prev = button(bar, '←', () => page(-1))
      prev.ariaLabel = 'Previous keepsake'
      const count = el(bar, 'span')
      const next = button(bar, '→', () => page(1))
      next.ariaLabel = 'Next keepsake'
      function page(step) {
        current = (current + step + items.length) % items.length
        count.textContent = current + 1 + ' / ' + items.length
        card(content, items[current])
      }
      bar.hidden = items.length === 1
      page(0)
      reveal(pages)
    }
    function reveal(node) {
      node.scrollIntoView({ block: 'nearest' })
    }
    function once(label, act) {
      const b = button(
        game,
        label,
        () => {
          b.remove()
          act()
        },
        'special',
      )
    }
    if (activity === 'candles') {
      const lights = el(game, 'div', '', 'candles')
      const words = el(game, 'small', 'Light the three candles')
      let total = 0
      for (let i = 0; i < 3; i++) {
        const b = button(
          lights,
          '',
          () => {
            if (b.classList.contains('lit')) return
            b.classList.add('lit')
            b.setAttribute('aria-pressed', 'true')
            if (++total === 3) {
              words.textContent = p.date + '  ·  I do.'
              $('art').classList.add('lit')
            }
          },
          'candle',
        )
        b.ariaLabel = 'Light candle ' + (i + 1)
      }
    }
    if (activity === 'tavern' || activity === 'beach') {
      button(
        game,
        activity === 'beach' ? 'Walk along the shore' : 'Step into the Tavern',
        () => enter(activity),
        'special',
      )
    }
    if (activity === 'dance')
      once('Wind the music box', () => {
        $('art').classList.add('musicbox')
        if (music.paused) toggleMusic()
        el(game, 'p', 'The quartet is playing. Our first dance is below.')
      })
    if (activity === 'bella') button(game, 'Look for Bella', findDog, 'special')
    if (activity === 'tickets') {
      const output = el(extras, 'div', '', 'album')
      for (const item of items) {
        const ticket = button(
          game,
          item.title,
          () => {
            found.add(item)
            ticket.classList.add('picked')
            card(output, item)
            reveal(output)
          },
          'ticket',
        )
        ticket.classList.toggle('picked', found.has(item))
      }
    } else if (activity === 'tree') {
      const tree = el(game, 'div', '', 'tree')
      const hint = el(game, 'small', 'Hang five ornaments')
      let n = 0
      for (let i = 0; i < 5; i++) {
        const b = button(
          tree,
          '♡',
          () => {
            if (b.classList.contains('hung')) return
            b.textContent = '♥'
            b.classList.add('hung')
            if (++n === 5) {
              hint.textContent = 'Merry Christmas, my love.'
              album()
            }
          },
          'bauble',
        )
        b.ariaLabel = 'Hang ornament ' + (i + 1)
      }
    } else if (activity === 'key' || activity === 'album') {
      once(activity === 'key' ? 'Turn the key' : 'Open the album', () => {
        $('art').classList.add('lit')
        album()
        if (!items.length) el(game, 'p', 'There’s room here for another memory.')
      })
    } else if (items.length) album()
    if (songs.length) {
      const program = el(extras, 'div', '', 'songs')
      el(
        program,
        'small',
        songs.length > 1 ? 'The quartet program · YouTube Music' : 'Our song · YouTube Music',
      )
      songs.forEach(({ title, artist, track }) => {
        const a = el(program, 'a', title + ' · ' + artist + ' ↗')
        a.href = 'https://music.youtube.com/watch?v=' + track
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        a.onclick = () => {
          music.pause()
          stop()
        }
      })
    }
  }
  return { stop, mount }
}

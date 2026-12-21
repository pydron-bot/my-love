const toggle = document.querySelector('#sound')
let context,
  volume,
  enabled = false,
  chosen = false,
  ducked = false
let beat = 0,
  timer
const phrase = [
  [48, 55, 64, 67],
  [52, 59, 67, 71],
  [45, 52, 64, 72],
  [43, 55, 62, 71],
  [41, 53, 60, 69],
  [48, 55, 64, 67],
  [38, 50, 60, 65],
  [43, 55, 62, 71],
]

function note(pitch, delay = 0, level = 0.19) {
  if (!enabled || !context || document.hidden) return
  const start = context.currentTime + delay
  const hz = 440 * 2 ** ((pitch - 69) / 12)
  for (const harmonic of [1, 2, 3]) {
    const tone = context.createOscillator()
    const gain = context.createGain()
    tone.frequency.value = hz * harmonic
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level / harmonic ** 2, start + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.00001, start + 3.5 / harmonic)
    tone.connect(gain).connect(volume)
    tone.start(start)
    tone.stop(start + 3.6 / harmonic)
  }
}

function playBar() {
  if (document.hidden) return
  const chord = phrase[beat++ % phrase.length]
  const pattern = beat % 2 ? [0, 1, 2, 3, 2, 1] : [0, 1, 3, 2, 1]
  pattern.forEach((key, i) => note(chord[key], i * 0.56, key === 3 ? 0.07 : 0.043))
}
function updateVolume() {
  if (context)
    volume.gain.setTargetAtTime(
      enabled && !document.hidden ? (ducked ? 0.06 : 0.6) : 0,
      context.currentTime,
      0.07,
    )
}
function setSound(value) {
  if (!context) {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) {
      toggle.hidden = true
      return
    }
    context = new Audio()
    volume = context.createGain()
    volume.connect(context.destination)
  }
  enabled = value
  toggle.setAttribute('aria-pressed', String(enabled))
  toggle.ariaLabel = enabled ? 'Turn music off' : 'Turn music on'
  clearInterval(timer)
  updateVolume()
  if (enabled) {
    context.resume()
    playBar()
    timer = setInterval(playBar, 3360)
  }
}
document.addEventListener('visibilitychange', updateVolume)
export const music = {
  note,
  chime(delay = 0) {
    ;[72, 76, 79, 84].forEach((n, i) => note(n, delay + i * 0.19, 0.09))
  },
  start() {
    if (!chosen && !enabled) setSound(true)
  },
  toggle() {
    chosen = true
    setSound(!enabled)
  },
  duck(value) {
    ducked = value
    updateVolume()
  },
}

const canvas = document.getElementById('snow')
const ctx = canvas.getContext('2d')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let current, animation
export function snow(scene) {
  current = scene
  cancelAnimationFrame(animation)
  const scale = Math.min(2, devicePixelRatio)
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  canvas.width = w * scale
  canvas.height = h * scale
  ctx.scale(scale, scale)
  if (scene !== 'cover') return
  const flakes = Array.from({ length: Math.min(170, Math.ceil((w * h) / 6500)) }, () => [
    Math.random() * w,
    Math.random() * h,
    Math.random() ** 2,
    Math.random() * 6.28,
  ])
  let previous = performance.now()
  function draw(now) {
    const dt = Math.min(0.06, (now - previous) / 1000)
    previous = now
    ctx.clearRect(0, 0, w, h)
    for (const f of flakes) {
      const depth = f[2]
      f[0] += dt * (9 * Math.sin(now * 0.0005 + f[3]) + 4)
      f[1] += dt * (14 + depth * 42)
      if (f[0] > w + 4) f[0] = -4
      if (f[1] > h + 4) f[1] = -4
      ctx.fillStyle = 'rgba(255,239,222,' + (0.22 + 0.4 * depth) + ')'
      ctx.beginPath()
      ctx.arc(f[0], f[1], 0.6 + depth * 1.9, 0, Math.PI * 2)
      ctx.fill()
    }
    if (!reduced.matches) animation = requestAnimationFrame(draw)
  }
  draw(previous)
}
window.addEventListener('resize', () => snow(current))
reduced.addEventListener('change', () => snow(current))

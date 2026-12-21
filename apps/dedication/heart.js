// A brilliant cut built from two mirrored crowns around a narrow girdle.
// Coordinates are in the plane of the dedication, with positive z toward the viewer.
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const half = [
  [0, -51],
  [12, -64],
  [29, -75],
  [49, -79],
  [68, -76],
  [84, -66],
  [95, -50],
  [99, -32],
  [97, -14],
  [89, 3],
  [76, 20],
  [59, 37],
  [39, 54],
  [18, 72],
  [0, 91],
]
const outline = half.concat(
  half
    .slice(1, -1)
    .reverse()
    .map(([x, y]) => [-x, y]),
)
const ring = (scale, z, cleft) => outline.map(([x, y], i) => [x * scale, i === 0 ? cleft : y * scale, z])
const faces = []
function cut(a, b, c, style) {
  const [x, y, z] = a
  const u = b[0] - x,
    v = b[1] - y,
    w = b[2] - z
  const l = c[0] - x,
    m = c[1] - y,
    n = c[2] - z
  const normal = [v * n - w * m, w * l - u * n, u * m - v * l]
  const length = Math.hypot(...normal)
  faces.push({ points: [a, b, c], normal: normal.map((k) => k / length), style })
}
function band(inner, outer, style) {
  inner.forEach((p, i) => {
    const j = (i + 1) % inner.length
    cut(p, outer[i], outer[j], style)
    cut(p, outer[j], inner[j], style)
  })
}
const rim = ring(1, 3, -51)
const bevel = ring(0.956, 10, -51)
const crown = ring(0.79, 25, -49)
const face = ring(0.61, 33, -43)
band(rim, ring(1, -3, -51), 'edge')
band(bevel, rim, 'rim')
band(crown, bevel, 'cut')
band(face, crown, 'cut')
face.forEach((p, i) => cut([0, -7, 33], p, face[(i + 1) % face.length], 'table'))

function gradient(x, y, u, v, ...colors) {
  const g = ctx.createLinearGradient(x, y, u, v)
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
  return g
}
function star(x, y, r) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(0.24, '#ffeacac9')
  glow.addColorStop(1, '#ffb5ae00')
  ctx.fillStyle = glow
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ])
    ctx.quadraticCurveTo(x, y, x + r * dx, y + r * dy)
  ctx.fillStyle = '#fff8e4'
  ctx.fill()
}
function monogram(initial) {
  ctx.font = '68px "Great Vibes", cursive'
  const m = ctx.measureText(initial)
  const x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2
  const y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 - 8
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#81143b'
  ctx.lineWidth = 2.4
  ctx.strokeText(initial, x, y + 1)
  ctx.fillStyle = ctx.strokeStyle = gradient(
    0,
    -40,
    0,
    34,
    '#fffde3',
    '#ffc685',
    '#ffffee',
    '#ffcd9e',
    '#fff',
  )
  ctx.lineWidth = 1.15
  ctx.strokeText(initial, x, y)
  ctx.fillText(initial, x, y)
}
function draw(seconds) {
  // Slow at the two face-on positions so each initial can be read.
  const phase = (seconds * Math.PI) / 5
  const angle = phase - 0.26 * Math.sin(2 * phase)
  const front = Math.cos(angle) >= 0
  const cos = Math.abs(Math.cos(angle)),
    sin = Math.sin(angle) * (front ? 1 : -1)
  const project = ([x, y, z]) => [x * cos + z * sin, y, z * cos - x * sin]
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(3, 0, 0, 3, 384, 324)
  const visible = []
  for (const f of faces) {
    for (const side of f.style === 'edge' ? [1] : [1, -1]) {
      const rotate = ([x, y, z]) => project([x, y, z * side])
      const [nx, ny, nz] = rotate(f.normal)
      if (nz <= 0) continue
      const [a, b, c] = f.points.map(rotate)
      visible.push({ a, b, c, nx, ny, nz, style: f.style, depth: a[2] + b[2] + c[2] })
    }
  }
  visible.sort((a, b) => a.depth - b.depth)
  for (const { a, b, c, nx, ny, nz, style } of visible) {
    const shine = Math.sin(11 * nx + 7 * ny + 4 * nz + seconds * 1.8)
    const flash = Math.pow(Math.max(0, shine), 10)
    const light = 46 - ny * 13 + 16 * Math.sin(14 * nx - 5 * nz) + flash * 29
    const rose = (l, h = 338) => `hsl(${h} 96% ${Math.min(98, l)}%)`
    const gold = style === 'rim' || style === 'edge'
    if (style === 'table') {
      const t = seconds * 1.1
      const tint = 47 + 7 * Math.sin(t + Math.atan2(b[1], b[0]) * 5)
      ctx.fillStyle = gradient(a[0], a[1], b[0], b[1], '#9b1249', rose(tint - 12, 334), rose(tint + 7, 341))
    } else {
      ctx.fillStyle = gradient(
        a[0],
        a[1],
        c[0],
        c[1],
        gold ? rose(light + 13, 359) : rose(light - 6, 327),
        gold ? rose(light + 38, 14) : rose(light + 21, 347),
      )
    }
    ctx.beginPath()
    ctx.moveTo(a[0], a[1])
    ctx.lineTo(b[0], b[1])
    ctx.lineTo(c[0], c[1])
    ctx.closePath()
    ctx.lineWidth = 0.8
    ctx.strokeStyle = ctx.fillStyle
    ctx.stroke()
    ctx.fill()
    if (style !== 'table') {
      ctx.strokeStyle = gold ? '#fff6df91' : '#ffdfef6b'
      ctx.lineWidth = 0.42
      ctx.stroke()
    }
  }
  if (cos > 0.025) {
    ctx.save()
    ctx.translate(sin * 33, 0)
    ctx.scale(cos, 1)
    ctx.beginPath()
    face.forEach(([x, y]) => ctx.lineTo(x, y))
    ctx.closePath()
    ctx.strokeStyle = '#ffe5bfce'
    ctx.lineWidth = 0.85
    ctx.stroke()
    ctx.clip()
    monogram(front ? 'R' : 'D')
    const sweep = (seconds % 5) * 57 - 139
    ctx.fillStyle = gradient(sweep - 34, 0, sweep + 34, 24, '#ffffff00', '#fffde36b', '#ffffff00')
    ctx.fillRect(-70, -60, 140, 120)
    ctx.restore()
  }
  for (const [j, k] of [24, 8, 18, 5, 12].entries()) {
    const [x, y, z] = project(bevel[k])
    const power = Math.max(0, Math.cos(seconds * 2.36 - j * 2.5)) ** 6
    if (z > 0 && power > 0.01) star(x, y, 4 + 15 * power)
  }
}
let frame
function start() {
  cancelAnimationFrame(frame)
  if (document.hidden) return
  if (reduced.matches) return draw(0)
  let last = -Infinity
  const tick = (time) => {
    if (time - last >= 32) {
      draw(time / 1000)
      last = time
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
reduced.onchange = start
document.addEventListener('visibilitychange', start)
document.fonts.load('68px "Great Vibes"').then(start, start)

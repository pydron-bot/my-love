import * as T from 'three'
import {
  pi,
  brass,
  ebony,
  linen,
  box,
  oval,
  cyl,
  group,
  joint,
  ring,
  mesh,
  flat,
  put,
  canvasMap,
  assemble,
} from './model.js'
import { dinner, performers } from './people.js'

const wood = 0x542928,
  trim = 0x2f1a20
function windowMap(ctx, w, h) {
  // Distant city lights out of focus behind the storefront glass.
  let seed = 311
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  for (const [y, c] of [
    [0, '#111126'],
    [0.54, '#49405a'],
    [0.8, '#171631'],
    [1, '#382027'],
  ])
    sky.addColorStop(y, c)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 14; i++) {
    const x = i * 160,
      y = 100 + random() * 380
    ctx.fillStyle = i % 2 ? '#241e32' : '#1d1a2c'
    ctx.fillRect(x, y, 170, h)
    for (let k = 0; k < 14; k++) {
      const a = x + 15 + 34 * (k % 4),
        b = y + 32 + 68 * Math.floor(k / 4)
      ctx.fillStyle = random() > 0.36 ? '#453141' : random() > 0.4 ? '#c37452' : '#ffb560'
      ctx.fillRect(a, b, 17, 38)
    }
  }
  ctx.fillStyle = '#191321'
  for (let i = 0; i < 6; i++) {
    const x = i * 460 + 70
    ctx.beginPath()
    ctx.moveTo(x - 17, h)
    ctx.lineTo(x + 8, h * 0.42)
    ctx.lineTo(x - 130, 0)
    ctx.lineTo(x + 27, h * 0.39)
    ctx.lineTo(x + 200, 10)
    ctx.lineTo(x + 35, h * 0.48)
    ctx.lineTo(x + 18, h)
    ctx.fill()
  }
  ctx.filter = 'blur(7px)'
  ctx.drawImage(ctx.canvas, 0, 0)
  ctx.filter = 'none'
  for (let i = 0; i < 180; i++) {
    const x = random() * w,
      y = i < 75 ? 635 + random() * 90 : random() * h
    const r = 4 + random() ** 3 * 25
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4)
    glow.addColorStop(0, '#ffc170b0')
    glow.addColorStop(0.29, '#ff944946')
    glow.addColorStop(1, '#e3553200')
    ctx.fillStyle = glow
    ctx.fillRect(x - 4 * r, y - 4 * r, 8 * r, 8 * r)
    ctx.beginPath()
    ctx.arc(x, y, r, 0, pi * 2)
    ctx.fillStyle = random() < 0.2 ? '#ffae79aa' : '#ffe4a588'
    ctx.fill()
  }
  const shade = ctx.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, '#100e1ed9')
  shade.addColorStop(0.52, '#170b1c18')
  shade.addColorStop(1, '#130f20c0')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)
}
function snow(ctx, w, h) {
  for (let i = 0; i < 47; i++) {
    ctx.save()
    ctx.translate(45 + ((i * 369.5) % (w - 75)), 204 + ((i * 311.72) % 550))
    const r = 6 + 8 * Math.sin(i * 15) ** 2
    ctx.strokeStyle = '#fff3d4aa'
    ctx.lineWidth = 1.8
    for (let j = 0; j < 6; j++) {
      ctx.rotate(pi / 3)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, r)
      ctx.moveTo(-r * 0.26, r * 0.81)
      ctx.lineTo(0, r * 0.54)
      ctx.lineTo(r * 0.26, r * 0.81)
      ctx.stroke()
    }
    ctx.restore()
  }
}
function score(ctx, w, h) {
  ctx.fillStyle = '#fff4d9'
  ctx.fillRect(0, 0, w, h)
  for (const offset of [15, 272])
    for (let i = 0; i < 7; i++) {
      const y = 24 + i * 44
      ctx.fillStyle = '#281524'
      for (let j = 0; j < 5; j++) ctx.fillRect(offset, y + j * 5, 226, 1.4)
      for (let j = 0; j < 16; j++) {
        const x = offset + 7 + 13 * j,
          k = y + 10 + Math.sin(i + j * 4.54) * 9
        ctx.fillRect(x, k, 6, 4)
        ctx.fillRect(x + 5, k - 11, 1, 12)
      }
    }
}
function lamp(g, x, y, z, color, power, range) {
  return put(g, new T.PointLight(color, power, range, 1.65), x, y, z)
}
function printed(g, map, x, y, z, w, h, alpha = false) {
  return mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: alpha, depthWrite: !alpha }),
    x,
    y,
    z,
  )
}
function label(g, text, x, y, z, w, h, color, bg, flip = false) {
  const map = canvasMap(256, 112, (ctx) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 256, 112)
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.font = 'bold 93px sans-serif'
    ctx.fillText(text, 128, 90)
  })
  const plate = printed(g, map, x, y, z, w, h, true)
  if (flip) {
    map.repeat.x = -1
    map.offset.x = 1
  }
  return plate
}
function architecture(g, halo, shadow, haloMap) {
  const rear = group(g, 0, 0, -3.53)
  printed(rear, canvasMap(2048, 1024, windowMap), 0, 1.57, -0.28, 8, 3.4)
  const flakes = printed(rear, canvasMap(2048, 1024, snow), 0, 1.51, 0.01, 6.4, 3, true)
  box(rear, trim, 0, 0.263, 0, 6.5, 0.526, 0.16)
  for (const y of [0.55, 2.49, 2.91]) {
    box(rear, trim, 0, y, 0, 6.5, 0.104, 0.165)
    box(rear, wood, 0, y + 0.051, 0.081, 6.5, 0.025, 0.02)
  }
  for (const x of [-3.1, -2.65, -1.61, -0.06, 1.48, 3.05]) {
    box(rear, trim, x, 1.46, 0.01, 0.083, 2.96, 0.17)
    box(rear, wood, x, 1.46, 0.1, 0.045, 2.96, 0.018)
  }
  box(rear, 0xe7c797, -2.91, 1.5, 0.12, 0.4, 3, 0.17)
  box(rear, 0xe7c797, 0, 3, 0.08, 6.6, 0.25, 0.28)
  box(rear, ebony, -1.734, 1.16, 0.114, 0.032, 0.368, 0.064)
  label(rear, '311', -2.126, 1.926, 0.064, 0.39, 0.178, '#ffecc4', 'transparent', true)
  label(rear, 'EXIT', -2.129, 2.657, 0.18, 0.385, 0.162, '#ff5035', '#fff3de')
  halo(rear, -2.129, 2.65, 0.195, 0.77, 0xff4e20, 0.38)
  box(g, 0x1f1926, 0, 3.14, 0.22, 6.5, 0.15, 9)
  const fan = group(g, -0.275, 2.77, -1.23)
  cyl(fan, ebony, 0, 0.175, 0, 0.019, 0.31)
  cyl(fan, ebony, 0, 0.008, 0, 0.125, 0.098)
  ring(fan, brass, 0, -0.026, 0, 0.125, 0.005)
  oval(fan, 0xb8956d, 0, -0.043, 0, 0.109, 0.052, 0.109)
  for (let i = 0; i < 4; i++) {
    const blade = group(fan)
    blade.rotation.y = (i * pi) / 2 + 0.33
    box(blade, ebony, 0.425, 0, 0, 0.64, 0.017, 0.128).rotation.x = 0.137
  }
  for (const s of [-1, 1]) {
    const wall = group(g, 3.1 * s, 0, 0)
    wall.rotation.y = (-s * pi) / 2
    box(wall, 0xe8c9ac, 0, 1.52, -0.087, 8, 3.1, 0.16)
    box(wall, wood, 0, 0.41, 0.008, 8, 0.82, 0.054)
    for (let i = -7; i < 8; i++) box(wall, trim, i * 0.545, 0.413, 0.04, 0.042, 0.827, 0.042)
    for (const y of [0.08, 0.812, 0.866, 2.975]) box(wall, wood, 0, y, 0.045, 8, 0.032, 0.076)
    for (const x of [-2, 1.31]) {
      cyl(wall, brass, x, 1.96, 0.154, 0.032, 0.375)
      cyl(wall, flat(0xffdfa2), x, 2.14, 0.152, 0.091, 0.215, 0.119)
      halo(wall, x, 2.141, 0.227, 1.3, 0xffb769, 0.6)
    }
  }
  // Warm pools of light fall from the ceiling track onto the stage.
  box(g, ebony, 0, 3.034, -1.107, 5.78, 0.041, 0.057)
  for (const x of [-1.655, 0.995, 2.36]) {
    cyl(g, ebony, x, 2.957, -1.107, 0.078, 0.183)
    cyl(g, flat(0xffefa2), x, 2.863, -1.107, 0.068, 0.01)
    halo(g, x, 2.852, -1.107, 0.86, 0xffcd81, 0.48)
  }
  const stage = group(g, 0, 0.293, 0)
  const players = joint(stage)
  box(stage, wood, 0.696, -0.167, -2.069, 4.732, 0.32, 2.847)
  box(stage, brass, 0.696, -0.062, -0.641, 4.735, 0.011, 0.012)
  for (let i = 0; i < 16; i++)
    box(stage, [0xb37544, 0xbb7e4c, 0xb37748][i % 3], 0.683, -0.024, -0.732 - i * 0.179, 4.771, 0.046, 0.177)
  for (const x of [-0.83, 1.44]) {
    const pool = new T.MeshBasicMaterial({
      map: haloMap,
      color: 0xffba5c,
      opacity: 0.5,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    mesh(stage, new T.PlaneGeometry(3.48, 2.78), pool, x, 0.0005, -2.05).rotation.x = -pi / 2
  }
  const deck = group(g)
  box(deck, trim, 0, -0.065, 0, 6.65, 0.117, 9)
  for (let j = -14; j <= 14; j++)
    box(deck, j % 2 ? 0x623735 : 0x653531, j * 0.232, -0.029, 0, 0.228, 0.056, 8)
  for (const [x, z] of [
    [-1.27, -1.61],
    [0.16, -2.56],
    [1.168, -2.49],
    [1.958, -1.34],
  ])
    shadow(players, x, 0.001, z, 1.46, 0.97)
  // On the first date the stage is quiet.
  const piano = joint(stage, 0.917, 0, -2.69)
  piano.rotation.y = -0.23
  box(piano, ebony, 0, 0.705, 0, 1.58, 0.744, 0.593)
  box(piano, ebony, 0, 1.101, 0, 1.63, 0.057, 0.626)
  box(piano, brass, 0, 0.847, 0.301, 1.51, 0.009, 0.009)
  box(piano, trim, 0, 0.727, 0.427, 1.56, 0.08, 0.295)
  for (let j = -23; j <= 23; j++) {
    box(piano, linen, j * 0.031, 0.77, 0.427, 0.03, 0.027, 0.27)
    if ((j + 23) % 7 !== 2 && (j + 23) % 7 !== 6)
      box(piano, ebony, j * 0.031 + 0.015, 0.794, 0.38, 0.019, 0.023, 0.165)
  }
  for (const x of [-0.742, 0.742]) {
    box(piano, ebony, x, 0.211, 0.43, 0.058, 0.422, 0.058)
    box(piano, ebony, x, 0.211, -0.21, 0.058, 0.422, 0.058)
    box(piano, ebony, x, 0.541, 0.43, 0.072, 0.31, 0.072)
  }
  shadow(piano, 0, 0.003, 0.214, 2.95, 2)
  box(piano, trim, 0, 0.486, 0.88, 0.682, 0.116, 0.352)
  for (const x of [-0.298, 0.298])
    for (const z of [0.746, 1.014]) box(piano, ebony, x, 0.217, z, 0.04, 0.434, 0.04)
  const paper = new T.MeshBasicMaterial({ map: canvasMap(512, 332, score) })
  const play = performers(players, paper, shadow)
  // A second table at the edge of the photographer's field of view.
  const foreground = group(g, -1.167, 0, 1.923)
  cyl(foreground, trim, 0, 0.729, 0, 0.47, 0.063, 0.46, 48)
  ring(foreground, brass, 0, 0.73, 0, 0.47, 0.006)
  cyl(foreground, trim, 0, 0.367, 0, 0.061, 0.702, 0.093)
  const menu = group(foreground, 0.13, 0.76, 0.014)
  menu.rotation.y = 0.48
  box(menu, linen, 0, 0.132, 0, 0.152, 0.275, 0.006).rotation.x = 0.23
  box(menu, linen, 0, 0.132, 0.062, 0.152, 0.275, 0.006).rotation.x = -0.23
  box(menu, brass, 0, 0.198, 0.05, 0.104, 0.004, 0.005)
  const backrest = group(g, 1.015, 0, 1.844)
  backrest.rotation.y = 0.66
  for (const x of [-0.222, 0.222]) box(backrest, trim, x, 0.47, 0, 0.034, 0.94, 0.042)
  box(backrest, trim, 0, 0.88, 0, 0.459, 0.165, 0.037)
  box(backrest, brass, 0, 0.938, 0.018, 0.449, 0.004, 0.006)
  box(backrest, trim, 0, 0.451, -0.19, 0.454, 0.08, 0.413)
  const side = group(g, 2.21, 0, 0.29)
  cyl(side, wood, 0, 0.748, 0, 0.515, 0.062)
  cyl(side, ebony, 0, 0.371, 0, 0.062, 0.746)
  for (const z of [-0.64, 0.64]) {
    box(side, trim, 0, 0.464, z, 0.42, 0.06, 0.42)
    box(side, trim, 0, 0.767, z * 1.29, 0.42, 0.24, 0.047)
    for (const x of [-0.176, 0.176]) box(side, trim, x, 0.435, z * 1.29, 0.039, 0.876, 0.039)
  }
  return (t, winter) => {
    piano.visible = !winter
    flakes.visible = players.visible = winter
    if (winter) play(t)
  }
}
function meal(g, halo, shadow) {
  const table = group(g, -0.79, 0, 0.04)
  shadow(table, 0, 0.002, 0, 3.5, 1.62)
  cyl(table, trim, 0, 0.367, 0, 0.061, 0.702, 0.093)
  cyl(table, ebony, 0, 0.032, 0, 0.23, 0.064, 0.278)
  cyl(table, wood, 0, 0.729, 0, 0.527, 0.063, 0.512, 64)
  ring(table, brass, 0, 0.718, 0, 0.524, 0.006)
  cyl(table, 0x673630, 0, 0.762, 0, 0.515, 0.004, 0.515, 64)
  const glass = new T.MeshPhongMaterial({
    color: 0xfff4e3,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    shininess: 68,
    specular: 0xffedcd,
  })
  for (const s of [-1, 1]) {
    const x = s * 0.288
    shadow(table, x, 0.765, 0, 0.465, 0.423)
    cyl(table, linen, x, 0.78, 0, 0.14, 0.022, 0.108)
    ring(table, brass, x, 0.791, 0, 0.134, 0.002)
    for (let k = 0; k < 7; k++)
      oval(
        table,
        [0x9e451c, 0x779236, 0xe7a34a][k % 3],
        x + 0.051 * Math.cos(k * 1.35),
        0.8,
        0.044 * Math.sin(k * 1.35),
        0.037,
        0.019,
        0.021,
      )
    const goblet = group(table, s * 0.16, 0.765, -0.179)
    cyl(goblet, linen, 0, 0.072, 0, 0.004, 0.142)
    cyl(goblet, glass, 0, 0.007, 0, 0.052, 0.01)
    ring(goblet, linen, 0, 0.008, 0, 0.049, 0.0016)
    oval(goblet, 0x68112b, 0, 0.149, 0, 0.046, 0.033, 0.046)
    cyl(goblet, 0x841129, 0, 0.17, 0, 0.047, 0.033, 0.046)
    cyl(goblet, glass, 0, 0.202, 0, 0.043, 0.091, 0.05)
    ring(goblet, linen, 0, 0.248, 0, 0.043, 0.0019)
    box(table, linen, s * 0.287, 0.77, 0.201, 0.175, 0.009, 0.08).rotation.y = s * 0.12
    box(table, brass, s * 0.284, 0.777, 0.2, 0.158, 0.005, 0.014)
  }
  const votive = group(table, 0, 0.768, 0.094)
  cyl(votive, brass, 0, 0.018, 0, 0.056, 0.036, 0.067)
  cyl(votive, flat(0xffc572), 0, 0.067, 0, 0.049, 0.082)
  const flame = joint(votive, 0, 0.133, 0)
  oval(flame, flat(0xfff7cb), 0, 0, 0, 0.012, 0.031, 0.012)
  const glow = halo(votive, 0, 0.127, 0.025, 0.61, 0xff9b42, 0.58)
  const candle = lamp(table, 0, 1.013, 0.087, 0xffb65f, 0.955, 1.6)
  return (t) => {
    const f = 0.93 + 0.043 * Math.sin(8 * t) + 0.021 * Math.sin(19 * t)
    flame.scale.y = f
    glow.material.opacity = f * 0.56
    candle.intensity = f
  }
}
export function createTavern(haloMap) {
  const room = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 0.001, 0.05, 24)
  room.background = new T.Color(0x170f1a)
  const motes = new T.BufferGeometry()
  motes.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 390 }, (_, i) => {
        const f = 0.5 + 0.5 * Math.sin(i * 187.12)
        return i % 3 === 0 ? 5.4 * f - 2.7 : i % 3 === 1 ? 2.8 * f + 0.18 : 2.33 * f - 2.58
      }),
      3,
    ),
  )
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      map: haloMap,
      color: 0xffca83,
      opacity: 0.47,
      size: 0.031,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  room.add(dust)
  const root = group(room)
  function halo(g, x, y, z, size, color, opacity) {
    const sprite = put(
      g,
      new T.Sprite(
        new T.SpriteMaterial({
          map: haloMap,
          blending: T.AdditiveBlending,
          depthWrite: false,
          color,
          opacity,
        }),
      ),
      x,
      y,
      z,
    )
    sprite.scale.setScalar(size)
    return sprite
  }
  const shadowMap = canvasMap(64, 64, (ctx) => {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.32, '#ffffffb3')
    grad.addColorStop(1, '#ffffff00')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
  })
  const shade = new T.MeshBasicMaterial({
    map: shadowMap,
    color: 0x130916,
    transparent: true,
    opacity: 0.73,
    depthWrite: false,
  })
  function shadow(g, x, y, z, w, d) {
    const blob = mesh(g, new T.PlaneGeometry(w, d), shade, x, y, z)
    blob.rotation.x = -pi / 2
    blob.renderOrder = 1
  }
  const perform = architecture(root, halo, shadow, haloMap)
  const flicker = meal(root, halo, shadow)
  const diners = dinner(root)
  room.add(new T.HemisphereLight(0xffe9ff, 0x97606d, 0.94))
  lamp(root, -2.52, 2.21, -1.36, 0xffce8c, 5.1, 3.9)
  lamp(root, 1.01, 2.56, -1.22, 0xffdaaa, 8.7, 4.18)
  const back = put(root, new T.DirectionalLight(0xffcd91, 2.55), 1, 3, -3)
  back.target.position.set(0, 1, 0)
  root.add(back.target)
  assemble(root)
  camera.position.set(0, 1.62, 3.69)
  return (renderer, pose, t, quartet) => {
    const canvas = renderer.domElement
    const aspect = canvas.clientWidth / canvas.clientHeight
    if (camera.aspect !== aspect || camera.zoom !== pose.zoom) {
      camera.zoom = pose.zoom
      camera.aspect = aspect
      const spread = T.MathUtils.clamp(0.471 + aspect * 0.024, 0.49, 0.555)
      camera.fov = (2 * Math.atan(spread / aspect) * 180) / pi
      camera.updateProjectionMatrix()
    }
    camera.rotation.set(pose.pitch - 0.076, pose.yaw + 0.01, 0, 'YXZ')
    perform(pose.bowTime, quartet)
    dust.position.set(0.07 * Math.sin(t * 0.47), 0.103 * Math.cos(t * 0.32), 0)
    flicker(t)
    diners(t)
    renderer.render(room, camera)
  }
}

import { createTavern } from './tavern/room.js'
import { companion } from './bella.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import atlasURL from '../../private/gallery/textures.webp'
import horizonURL from '../../private/gallery/sky.webp'
import { otherWorlds } from './worlds.js'

const pi = Math.PI
const V = (x, y, z) => new T.Vector3(x, y, z)
const azimuth = [-1, 1]
export const stops = [
  { x: -2.99, z: 1.1, y: 1.97, yaw: pi / 2 },
  { x: -2.99, z: -3.1, y: 1.97, yaw: pi / 2 },
  { x: -2.99, z: -7.3, y: 1.97, yaw: pi / 2 },
  { x: 0, z: -9.18, y: 1.86, yaw: 0 },
]
export async function createHall(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(62, 1, 0.045, 115)
  camera.rotation.order = 'YXZ'
  scene.background = new T.Color(0xffc7ad)
  scene.fog = new T.FogExp2(0xf6bea5, 0.025)
  const loader = new T.TextureLoader()
  const [atlas, sky] = await Promise.all([atlasURL, horizonURL].map((url) => loader.loadAsync(url)))
  for (const map of [atlas, sky]) {
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  }
  // Map quadrants in UV space. The same marble tile is reused at several scales.
  function tile(source, n) {
    const tex = source.clone()
    tex.repeat.set(0.496, 0.496)
    tex.offset.set(0.002 + 0.5 * (n % 2), 0.002 + (n < 2 ? 0.5 : 0))
    tex.needsUpdate = true
    return tex
  }
  const batches = new Map()
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, mat)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const decor = new T.Group()
  function group(x, y, z, angle = 0, parent = decor) {
    const g = new T.Group()
    g.position.set(x, y, z)
    g.rotation.y = angle
    parent.add(g)
    return g
  }
  function box(parent, mat, x, y, z, w, h, d) {
    return mesh(parent, new T.BoxGeometry(w, h, d), mat, x, y, z)
  }
  function orb(parent, mat, x, y, z, a, b = a, c = a, detail = 10) {
    const m = mesh(parent, new T.SphereGeometry(1, detail, 7), mat, x, y, z)
    m.scale.set(a, b, c)
    return m
  }
  function pipe(parent, mat, points, radius, segments = 24, sides = 8) {
    const curve = new T.CatmullRomCurve3(points)
    return mesh(parent, new T.TubeGeometry(curve, segments, radius, sides, false), mat)
  }
  function turn(parent, mat, x, y, z, profile, segments = 24) {
    return mesh(
      parent,
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        segments,
      ),
      mat,
      x,
      y,
      z,
    )
  }
  function arch(parent, mat, x, y, z, r, thickness) {
    return mesh(parent, new T.TorusGeometry(r, thickness, 10, 44, pi), mat, x, y, z)
  }
  function circle(parent, mat, x, y, z, r, thickness) {
    return mesh(parent, new T.TorusGeometry(r, thickness, 10, 64), mat, x, y, z)
  }
  const basic = (color, opts = {}) => new T.MeshBasicMaterial({ color, ...opts })
  const lit = (color, opts = {}) => new T.MeshLambertMaterial({ color, ...opts })
  const gold = new T.MeshPhongMaterial({
    color: 0xf9b555,
    specular: 0xffeeab,
    shininess: 22,
    emissive: 0x4d2107,
  })
  const bright = new T.MeshPhongMaterial({
    color: 0xffda85,
    specular: 0xffecb0,
    shininess: 30,
    emissive: 0x693507,
  })
  const dark = lit(0x784034)
  const cream = lit(0xffe6c6)
  const rose = lit(0xbf786f)
  const stone = lit(0xfff9f2, { map: tile(atlas, 0) })
  const plaster = lit(0xffe7d7, { map: tile(atlas, 1) })
  const mosaic = basic(0xdabac5, { map: tile(atlas, 2), side: T.DoubleSide })
  const glow = basic(0xffefbb)
  const ink = lit(0x55202b)
  const hemi = new T.HemisphereLight(0xffeedf, 0xffc0c8, 1.32)
  const sun = new T.DirectionalLight(0xffdfb9, 3.25)
  sun.position.set(10, 6, -9)
  sun.target.position.set(0, 0, -1)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -12, right: 12, bottom: -10, top: 10, near: 0.5, far: 35 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.015
  sun.shadow.bias = -0.00025
  sun.shadow.radius = 3
  scene.add(hemi, sun, sun.target)
  const bounce = new T.DirectionalLight(0xffcbcf, 0.67)
  bounce.position.set(-4, 5, 8)
  scene.add(bounce)
  // The horizon wraps around the open loggia, far beyond the railing.
  const skyGeo = new T.CylinderGeometry(58, 58, 67, 96, 1, true)
  const skyMat = basic(0xffffff, { map: sky, side: T.BackSide, fog: false })
  sky.repeat.set(-2, 1)
  sky.wrapS = T.MirroredRepeatWrapping
  sky.offset.x = 1
  const outside = mesh(scene, skyGeo, skyMat, 0, 1, -2)
  outside.rotation.y = 0.125
  outside.position.y = 5.6
  // A soft additive lamp halo, also used for sunlit dust.
  const gradient = document.createElement('canvas')
  gradient.width = gradient.height = 128
  const ctx = gradient.getContext('2d')
  const radial = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, a] of [
    [0, 1],
    [0.12, 0.58],
    [0.34, 0.18],
    [1, 0],
  ])
    radial.addColorStop(p, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = radial
  ctx.fillRect(0, 0, 128, 128)
  const halo = new T.CanvasTexture(gradient)
  function shine(parent, x, y, z, size, color, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity,
      }),
    )
    parent.add(sprite)
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(size)
    return sprite
  }
  // The marble receives the arcade's shadows. A low-resolution planar reflection
  // adds the moving silhouettes of the vault and the paintings to its polish.
  box(decor, cream, 0, -0.06, -1, 6.6, 0.1, 16.85)
  const mirror = new Reflector(new T.PlaneGeometry(6.55, 16.81), {
    textureWidth: 512,
    textureHeight: 384,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      ...Reflector.ReflectorShader,
      fragmentShader: `
      uniform sampler2D tDiffuse;
      varying vec4 vUv;
      void main() {
        vec2 p = vUv.xy/vUv.w;
        vec2 blur = vec2(0.002,0.003);
        vec3 a = texture2D(tDiffuse,p).rgb * .4;
        a += .15*(texture2D(tDiffuse,p+blur).rgb + texture2D(tDiffuse,p-blur).rgb
              +texture2D(tDiffuse,p+vec2(blur.x,-blur.y)).rgb+texture2D(tDiffuse,p+vec2(-blur.x,blur.y)).rgb);
        gl_FragColor=vec4(a,.235);
        #include <colorspace_fragment>
      }`,
    },
  })
  mirror.rotation.x = -pi / 2
  mirror.position.z = -1
  mirror.material.transparent = true
  mirror.material.depthWrite = false
  mirror.renderOrder = -1
  scene.add(mirror)
  const slab = lit(0xffeee6, { map: tile(atlas, 0) })
  for (let row = 0; row < 10; row++)
    for (let col = 0; col < 4; col++) {
      const m = mesh(
        decor,
        new T.PlaneGeometry(1.648, 1.678),
        slab,
        -2.475 + col * 1.65,
        -0.003,
        6.56 - row * 1.68,
      )
      m.rotation.x = -pi / 2
      if (row % 2) m.scale.y = -1
      if (col % 2) m.scale.x = -1
    }
  for (const sign of azimuth) {
    for (const width of [1.27, 1.36]) {
      const line = Array.from({ length: 45 }, (_, i) => {
        const z = 7.5 - i * 0.39
        return V(sign * width + 0.38 * Math.sin(z * 0.67), 0.003, z)
      })
      pipe(decor, gold, line, width === 1.27 ? 0.016 : 0.009, 88, 6)
    }
    box(decor, gold, sign * 2.69, 0.005, -1, 0.04, 0.012, 16.8)
  }
  // Structural bays. Local +Z is the decorated face of an arch or painting.
  function column(x, z) {
    box(decor, stone, x, 0.17, z, 0.71, 0.34, 0.71)
    box(decor, gold, x, 0.35, z, 0.66, 0.04, 0.66)
    box(decor, cream, x, 0.395, z, 0.64, 0.06, 0.64)
    turn(decor, stone, x, 0, z, [
      [0.33, 0.41],
      [0.33, 0.48],
      [0.29, 0.5],
      [0.31, 0.56],
      [0.26, 0.61],
      [0.23, 0.67],
      [0.208, 3.34],
      [0.25, 3.43],
      [0.28, 3.52],
      [0.34, 3.7],
      [0.34, 3.79],
    ])
    for (const h of [0.49, 0.63, 3.39, 3.48, 3.74])
      circle(
        decor,
        gold,
        x,
        h,
        z,
        h > 3.6 ? 0.345 : h > 3.2 ? 0.25 : h > 0.6 ? 0.25 : 0.31,
        0.024,
      ).rotation.x = pi / 2
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6
      const leaf = orb(
        decor,
        bright,
        x + 0.29 * Math.sin(a),
        3.585,
        z + 0.29 * Math.cos(a),
        0.052,
        0.155,
        0.041,
        6,
      )
      leaf.rotation.set(0.42, a, 0, 'YXZ')
    }
    box(decor, cream, x, 3.82, z, 0.74, 0.095, 0.74)
    box(decor, gold, x, 3.89, z, 0.77, 0.055, 0.77)
    box(decor, cream, x, 3.96, z, 0.81, 0.09, 0.81)
  }
  for (let i = 0; i <= 4; i++) {
    const z = 7.4 - i * 4.2
    for (const side of azimuth) column(side * 3.07, z)
    arch(decor, cream, 0, 4, z, 3.06, 0.14)
    arch(decor, gold, 0, 4, z, 2.934, 0.034)
    for (const d of azimuth) arch(decor, bright, 0, 4, z + d * 0.123, 2.99, 0.026)
    if (i === 4) break
    const center = z - 2.1
    const vault = new T.CylinderGeometry(3.16, 3.16, 4.2, 56, 1, true, 0, pi)
    const roof = mesh(decor, vault, mosaic, 0, 4, center)
    // Vault axis is Z. Sweep from right to left through the zenith.
    roof.rotation.set(pi / 2, pi / 2, 0, 'XZY')
    const wall = group(-3.24, 0, center, pi / 2)
    box(wall, rose, 0, 3, 0, 4.2, 6, 0.17)
    box(wall, plaster, 0, 2.03, 0.09, 3.68, 3.52, 0.025)
    for (const x of [-1.79, 1.79]) box(wall, bright, x, 2, 0.13, 0.022, 3.5, 0.04)
    for (const h of [0.13, 0.25, 3.84]) box(wall, cream, 0, h, 0.125, 4.2, 0.14, 0.16)
    const port = group(3.09, 0, center, -pi / 2)
    // The balcony openings meet the curve of the vault at their outer edge.
    const face = new T.Shape()
    face.moveTo(-2.1, 0)
    face.lineTo(-1.94, 0)
    face.absarc(0, 0, 1.94, pi, 0, true)
    face.lineTo(2.1, 0)
    face.lineTo(2.1, 2.1)
    face.lineTo(-2.1, 2.1)
    face.closePath()
    mesh(port, new T.ExtrudeGeometry(face, { depth: 0.15, bevelEnabled: false }), cream, 0, 3.93, -0.08)
    arch(port, cream, 0, 3.93, 0, 1.94, 0.19)
    arch(port, gold, 0, 3.93, 0.17, 1.87, 0.036)
    arch(port, bright, 0, 3.93, 0.12, 1.79, 0.027)
    // Carved stone balusters beneath the open window.
    for (const h of [0.11, 0.95, 1.03])
      box(port, h === 0.95 ? gold : cream, 0, h, 0, 4.2, h === 0.11 ? 0.22 : h === 0.95 ? 0.05 : 0.12, 0.36)
    for (let j = -6; j <= 6; j++)
      turn(
        port,
        cream,
        j * 0.274,
        0,
        0,
        [
          [0.09, 0.21],
          [0.09, 0.27],
          [0.055, 0.315],
          [0.048, 0.45],
          [0.092, 0.54],
          [0.096, 0.63],
          [0.062, 0.72],
          [0.045, 0.82],
          [0.1, 0.88],
          [0.1, 0.95],
        ],
        12,
      )
    box(decor, cream, -3.11, 4.05, center, 0.29, 0.18, 4.2)
    box(decor, gold, -2.96, 4.1, center, 0.04, 0.036, 4.2)
    box(decor, cream, 3.09, 4.03, center, 0.35, 0.16, 4.2)
    box(decor, gold, 2.92, 3.974, center, 0.055, 0.038, 4.2)
  }
  for (const side of azimuth) {
    const wall = group(0, 0, side === 1 ? -9.41 : 7.41, side === 1 ? 0 : pi)
    box(wall, rose, 0, 2, 0, 6.6, 4.04, 0.16)
    mesh(wall, new T.CircleGeometry(3.17, 64, 0, pi), mosaic, 0, 4, 0.08)
    for (const x of azimuth) box(wall, plaster, x * 1.46, 2, 0.1, 2.88, 3.72, 0.05)
    for (const y of [0.2, 3.96]) box(wall, cream, 0, y, 0.12, 6.6, 0.15, 0.14)
    const glass = basic(0xffffff, { map: tile(atlas, 3) })
    mesh(wall, new T.CircleGeometry(1.09, 72), glass, 0, 5.39, 0.16)
    circle(wall, cream, 0, 5.39, 0.14, 1.17, 0.09)
    for (const r of [1.07, 1.25]) circle(wall, gold, 0, 5.39, 0.22, r, 0.035)
    shine(scene, 0, 5.39, wall.position.z + side * 0.33, 3.8, 0xffb363, 0.27)
  }
  const silk = new T.MeshPhongMaterial({
    color: 0xde6281,
    emissive: 0x36111d,
    specular: 0xffd5bb,
    shininess: 12,
    side: T.DoubleSide,
  })
  function bow(g, x, y, z, s) {
    const knot = group(x, y, z, 0, g)
    knot.scale.setScalar(s)
    knot.rotation.z = -0.15
    for (const sign of azimuth) {
      const geo = new T.PlaneGeometry(1, 1, 28, 8)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const a = (p.getX(i) + 0.5) * pi * 2
        const h = p.getY(i)
        const u = 0.5 - 0.5 * Math.cos(a)
        p.setXYZ(
          i,
          sign * (u * 0.49 + 0.045 + 0.1 * h * u),
          0.135 * u + h * (0.12 + 0.31 * u),
          0.105 * Math.sin(a) + 0.023 * Math.sin(h * 10),
        )
      }
      geo.computeVertexNormals()
      mesh(knot, geo, silk)
      const tail = new T.PlaneGeometry(1, 1, 4, 24)
      const q = tail.attributes.position
      for (let i = 0; i < q.count; i++) {
        const a = 0.5 - q.getY(i),
          h = q.getX(i)
        q.setXYZ(
          i,
          sign * (a * 0.41 + Math.sin(a * 6) * 0.05 + h * 0.19),
          -a * (sign > 0 ? 0.74 : 0.91) + Math.abs(h) * 0.19 * a ** 5,
          0.05 + 0.08 * Math.sin(7 * a) + h * 0.09,
        )
      }
      tail.computeVertexNormals()
      mesh(knot, tail, silk)
    }
    orb(knot, silk, 0, 0, 0.06, 0.115, 0.13, 0.127)
  }
  const targets = []
  stops.forEach(({ x, y, z, yaw }, index) => {
    const end = index === 3
    const g = group(x, y, z, yaw)
    const w = end ? 2.18 : 1.82,
      h = w * 1.25
    const art = mesh(g, new T.PlaneGeometry(w, h), basic(0xffffff), 0, 0, 0.06)
    targets.push(art)
    box(g, ink, 0, 0, -0.025, w + 0.32, h + 0.32, 0.11)
    for (const side of azimuth) {
      for (const [offset, depth, width, m] of [
        [0.006, 0.108, 0.034, bright],
        [0.05, 0.062, 0.07, gold],
        [0.096, 0.088, 0.023, dark],
        [0.131, 0.101, 0.065, gold],
        [0.172, 0.07, 0.026, bright],
      ]) {
        box(g, m, 0, side * (h / 2 + offset), 0.034, w + offset * 2 + width, width, depth)
        box(g, m, side * (w / 2 + offset), 0, 0.034, width, h + offset * 2, depth)
      }
      for (let j = -12; j <= 12; j++)
        orb(g, bright, side * (w / 2 + 0.057), (j * h) / 25, 0.08, 0.029, 0.034, 0.024, 6)
      for (let j = -10; j <= 10; j++)
        orb(g, bright, (j * w) / 21, side * (h / 2 + 0.057), 0.08, 0.034, 0.029, 0.024, 6)
      for (const v of azimuth) {
        const corner = group(side * (w / 2 + 0.09), v * (h / 2 + 0.09), 0.12, 0, g)
        for (let n = 0; n < 5; n++) {
          const a = (pi * n) / 8
          orb(
            corner,
            bright,
            -side * 0.12 * Math.cos(a),
            -v * 0.12 * Math.sin(a),
            0,
            0.035,
            0.118,
            0.027,
          ).rotation.z = side * v * (a - pi / 2)
        }
        orb(corner, gold, 0, 0, 0, 0.075, 0.075, 0.051)
      }
    }
    if (index === 0) bow(g, -w / 2 + 0.025, h / 2 + 0.07, 0.23, 0.74)
    const top = h / 2 + 0.22
    pipe(g, gold, [V(0, top, 0), V(0, top + 0.13, 0.22), V(0, top, 0.39)], 0.022)
    box(g, gold, 0, top, 0.39, 0.78, 0.094, 0.125)
    box(g, glow, 0, top - 0.051, 0.39, 0.72, 0.02, 0.12)
    const pos = V(0, top - 0.06, 0.44)
      .applyAxisAngle(V(0, 1, 0), yaw)
      .add(g.position)
    shine(scene, ...pos.toArray(), 1.15, 0xffbf72, 0.55)
    box(g, dark, 0, -h / 2 - 0.33, 0.08, 0.42, 0.137, 0.042)
    box(g, bright, 0, -h / 2 - 0.33, 0.111, 0.39, 0.111, 0.021)
    for (let n = 0; n <= index; n++)
      orb(g, dark, (n - index / 2) * 0.072, -h / 2 - 0.33, 0.13, 0.013, 0.031, 0.01, 6)
  })
  // A silk sash over the entrance and a gilded medallion facing back down the walk.
  const entrance = group(0, 2.14, 7.16, pi)
  circle(entrance, gold, 0, 0, 0, 1.14, 0.06)
  mesh(entrance, new T.CircleGeometry(1.14, 64), mosaic, 0, 0, -0.02)
  bow(entrance, 0, 0.15, 0.17, 1.23)
  let seed = 2404
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const blossom = [lit(0xffadc0), lit(0xffecd4), lit(0xea748a)]
  // Small sprays of blossom spill over the rail, with loose petals in the hall.
  const wood = lit(0x704634)
  const petalShape = new T.IcosahedronGeometry(1, 0)
  const pollen = new T.IcosahedronGeometry(0.026, 0)
  function flower(parent, x, y, z, scale) {
    const g = group(x, y, z, rand() * pi, parent)
    g.rotation.x = rand() * pi
    g.scale.setScalar(scale)
    const mat = blossom[Math.floor(rand() * 3)]
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * pi) / 5
      const petal = mesh(g, petalShape, mat, Math.sin(a) * 0.046, Math.cos(a) * 0.046, 0)
      petal.scale.set(0.039, 0.06, 0.019)
      petal.rotation.z = -a
    }
    mesh(g, pollen, bright, 0, 0, 0.02)
  }
  for (let i = 0; i < 4; i++) {
    const z = 3.2 - i * 4.2
    const tree = group(3.11, 0, z)
    for (const s of azimuth)
      for (let k = 0; k < 3; k++) {
        const end = V(-0.16 - rand() * 0.33, 2.7 + rand() * 0.92, s * (0.66 + rand() * 1.05))
        const mid = V(-0.18, 3.36 + rand() * 0.22, end.z * 0.45)
        pipe(tree, wood, [V(0.03, 3.04, 0.04), mid, end], 0.017, 10, 6)
        for (let j = 0; j < 6; j++) {
          const start = mid.clone().lerp(end, 0.18 + 0.16 * j)
          const tip = start.clone().add(V(rand() * 0.33 - 0.17, 0.42 * rand() - 0.23, s * rand() * 0.27))
          pipe(tree, wood, [start, tip], 0.008, 3, 4)
          for (let f = 0; f < 5; f++) {
            const at = tip.clone().lerp(start, rand() * 0.94)
            flower(tree, at.x + rand() * 0.105, at.y + rand() * 0.11, at.z, 0.51 + rand() * 0.76)
          }
        }
      }
  }
  for (let i = 0; i < 168; i++) {
    const p = mesh(decor, petalShape, blossom[i % 3], (rand() - 0.5) * 5.9, 0.016, rand() * 16 - 9.25)
    p.scale.set(0.026, 0.008, 0.048)
    p.rotation.y = rand() * pi
  }
  // Gathered silk swags along the balcony follow the open arches.
  const chiffon = new T.MeshPhongMaterial({
    color: 0xfba492,
    emissive: 0x693031,
    specular: 0xffdfcd,
    shininess: 16,
    side: T.DoubleSide,
    opacity: 0.61,
    transparent: true,
    depthWrite: false,
  })
  const drapes = []
  for (let i = 0; i < 4; i++) {
    if (i === 3) continue
    const cloth = new T.PlaneGeometry(1, 1, 16, 46)
    const p = cloth.attributes.position
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j),
        v = 0.5 - p.getY(j)
      const fold = Math.sin(21 * u + 2 * v)
      const w = 0.78 + 0.52 * Math.cos(v * pi * 2)
      p.setXYZ(
        j,
        2.8 - (0.35 + i * 0.045) * Math.sin(pi * v) + 0.093 * fold + u * 0.22,
        4.05 - 3.99 * v + u * 0.16 * Math.sin(v * 5),
        3.16 - 4.2 * i + u * w - 0.29 - 0.32 * Math.sin(pi * v * 1.65),
      )
    }
    cloth.computeVertexNormals()
    drapes.push({ mesh: mesh(scene, cloth, chiffon), rest: p.array.slice() })
  }
  // Batch static trim by material to keep draw calls low on phones.
  decor.updateMatrixWorld()
  decor.traverse((o) => {
    if (!o.isMesh) return
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(o.matrixWorld)
    if (o.matrixWorld.determinant() < 0) {
      for (const field of Object.values(geo.attributes)) {
        const data = field.array,
          k = field.itemSize
        for (let i = 0; i < data.length; i += k * 3)
          for (let j = 0; j < k; j++) {
            const a = data[i + j]
            data[i + j] = data[i + k + j]
            data[i + k + j] = a
          }
      }
    }
    if (!batches.has(o.material)) batches.set(o.material, [])
    batches.get(o.material).push(geo)
  })
  for (const [mat, parts] of batches) {
    const geometry = mergeGeometries(parts)
    const batch = mesh(scene, geometry, mat)
    batch.castShadow = !mat.isMeshBasicMaterial
    batch.receiveShadow = batch.castShadow
  }
  batches.clear()
  // Use the original four planes for ray picking, no ray tests against trim.
  for (const target of targets) {
    target.applyMatrix4(target.parent.matrixWorld)
    target.removeFromParent()
    target.updateMatrixWorld()
  }
  const petals = new T.InstancedMesh(
    petalShape,
    new T.MeshPhongMaterial({ color: 0xffc0cd, emissive: 0x7e2b38 }),
    48,
  )
  petals.frustumCulled = false
  scene.add(petals)
  const falling = Array.from({ length: petals.count }, () => [
    rand() * 6,
    rand() * 5,
    rand() * 16 - 9,
    rand() + 0.5,
  ])
  const dummy = new T.Object3D()
  const specks = new T.BufferGeometry()
  specks.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 340 }, () => [rand() * 6 - 3, rand() * 6, rand() * 16 - 9]).flat(),
      3,
    ),
  )
  const motes = new T.Points(
    specks,
    new T.PointsMaterial({
      color: 0xffecb9,
      size: 0.045,
      transparent: true,
      opacity: 0.91,
      blending: T.AdditiveBlending,
      map: halo,
      depthWrite: false,
    }),
  )
  scene.add(motes)
  const ray = new T.Raycaster()
  const puppy = companion(scene)
  const worlds = otherWorlds(loader, halo)
  let tavern
  let kind = 'classic',
    active = targets,
    generation = 0
  async function hang(mode, tone, images) {
    kind = mode
    const id = ++generation
    const [wall, light] = {
      rose: [0xffe7d7, 0xffffff],
      blue: [0x9abfee, 0xaabaff],
      gold: [0xffce8a, 0xffdaad],
      sage: [0x9ec1ab, 0xffecd7],
      lilac: [0xe1a8f6, 0xe3baff],
      night: [0x634282, 0x876aaa],
    }[tone]
    plaster.color.setHex(wall)
    skyMat.color.setHex(light)
    for (const t of targets) {
      t.material.map?.dispose()
      t.material.map = null
      t.material.color.setHex(0x5d3446)
      t.material.needsUpdate = true
    }
    await Promise.all(
      images.map(async (url, i) => {
        const map = await loader.loadAsync(url).catch(() => null)
        if (!map) return
        if (id !== generation) {
          map.dispose()
          return
        }
        map.colorSpace = T.SRGBColorSpace
        const ratio = map.image.width / map.image.height
        map.repeat.set(Math.min(1, 0.8 / ratio), Math.min(1, ratio / 0.8))
        map.offset.set((1 - map.repeat.x) / 2, (1 - map.repeat.y) / 2)
        map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
        const mat = targets[i].material
        mat.map = map
        mat.color.setHex(0xffffff)
        mat.needsUpdate = true
      }),
    )
  }
  function pick(x, y) {
    ray.setFromCamera(new T.Vector2(x, y), camera)
    if (puppy.dog.visible && ray.intersectObject(puppy.dog, true).length) return { dog: true }
    const hit = ray.intersectObjects(active, false)[0]
    if (hit) return { index: active.indexOf(hit.object) }
    if (ray.ray.direction.y < -0.04) {
      const point = ray.ray.at(-camera.position.y / ray.ray.direction.y, new T.Vector3())
      if (Math.abs(point.x) < 3.4 && point.z >= -9.5 && point.z <= 7.5) return { point }
    }
    return null
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    camera.aspect = w / h
    camera.fov = T.MathUtils.clamp(69 / camera.aspect ** 0.32, 55, 84)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8, Math.sqrt(1750000 / (w * h))))
    renderer.setSize(w, h, false)
  }
  function draw(pos, t) {
    camera.position.set(pos.x, 1.64 + pos.bob, pos.z)
    camera.rotation.set(pos.pitch, pos.yaw, 0, 'YXZ')
    if (kind === 'tavern') {
      tavern ??= createTavern(halo)
      active = []
      tavern(renderer, pos, t, pos.quartet)
      return
    }
    if (kind !== 'classic') {
      const world = worlds.draw(kind, t, targets)
      active = world.frames
      renderer.render(world.scene, camera)
      return
    }
    active = targets
    puppy.step(t)
    for (let i = 0; i < falling.length; i++) {
      const [x, y, z, s] = falling[i]
      dummy.position.set(
        x - 2.9 + 0.48 * Math.sin(t * 0.53 + y),
        5 - ((y + t * 0.28 * s) % 5),
        z + 0.34 * Math.sin(t * 0.37 + x),
      )
      dummy.rotation.set(t * s + x, y + t * 0.83, t * 0.85 * s)
      dummy.scale.set(0.025 * s, 0.047 * s, 0.007)
      dummy.updateMatrix()
      petals.setMatrixAt(i, dummy.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
    motes.position.set(0.24 * Math.sin(t * 0.28), 0.22 * Math.cos(t * 0.41), 0.3 * Math.sin(t * 0.17))
    for (const { mesh, rest } of drapes) {
      const p = mesh.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const h = rest[3 * i + 1]
        p.setX(i, rest[3 * i] + Math.sin(1.1 * t + h * 2) * 0.103 * Math.sin((pi * (4.05 - h)) / 3.99))
      }
      p.needsUpdate = true
    }
    renderer.render(scene, camera)
  }
  resize()
  return {
    resize,
    draw,
    pick,
    camera,
    hang,
    dog(visible) {
      puppy.dog.visible = visible
    },
    enter(mode) {
      kind = mode
    },
  }
}

import * as T from 'three'
import { pi, v, brass, ebony, linen, box, oval, cyl, arc, group, joint, rod, mesh } from './model.js'
const dark = 0x211c28,
  shirt = 0x353044,
  sides = [-1, 1]
const { sin, cos } = Math
const ease = (x) => T.MathUtils.smoothstep(x, 0, 1)

// A two-link arm. The pole keeps the elbow on the correct side as the hand
// follows a bow, a fingerboard or a fork. All targets are in seated local space.
function arm(g, side, coat, skin) {
  const a = v(0.184 * side, 1.005, 0.018)
  const upper = joint(g),
    lower = joint(g),
    palm = joint(g)
  for (const [part, r, tip] of [
    [upper, 0.061, 0.047],
    [lower, 0.047, 0.037],
  ]) {
    cyl(part, coat, 0, 0.5, 0, tip, 1, r, 14)
    oval(part, coat, 0, 0, 0, r, 0.17, r)
  }
  cyl(lower, coat === shirt ? linen : coat, 0, 0.961, 0, 0.038, 0.085)
  oval(palm, skin, 0, 0, 0, 0.039, 0.041, 0.06)
  oval(palm, skin, -side * 0.03, 0.017, 0.009, 0.016, 0.02, 0.035)
  const up = v(0, 1, 0)
  function place(part, from, to) {
    const dir = to.clone().sub(from)
    part.position.copy(from)
    part.scale.y = dir.length()
    part.quaternion.setFromUnitVectors(up, dir.normalize())
  }
  return (hand, spread = 0.42) => {
    const d = hand.clone().sub(a)
    const half = d.length() / 2
    d.normalize()
    const pole = v(side * spread, -1, -0.21)
    pole.addScaledVector(d, -pole.dot(d)).normalize()
    const elbow = a
      .clone()
      .lerp(hand, 0.5)
      .addScaledVector(pole, Math.sqrt(Math.max(0.002, 0.285 ** 2 - half ** 2)))
    place(upper, a, elbow)
    place(lower, elbow, hand)
    palm.position.copy(hand)
    palm.quaternion.copy(lower.quaternion)
  }
}

function portrait(torso, { woman, hair, skin, glasses, rose, bun }) {
  const head = joint(torso, 0, 0.73, 0.042)
  // Rounded cheeks taper to the chin.
  const shape = new T.SphereGeometry(1, 32, 24),
    p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      jaw = 1 + Math.min(y, 0) * (woman ? 0.24 : 0.14)
    p.setXYZ(i, p.getX(i) * 0.157 * jaw, y * 0.185, p.getZ(i) * 0.156 * jaw + Math.max(0, -y) * 0.028)
  }
  shape.computeVertexNormals()
  mesh(head, shape, skin)
  const eyes = joint(head, 0, -0.014, 0)
  const accent = rose ? 0x472536 : hair === 0xebbf78 ? 0xffda99 : 0x633732
  for (const s of sides) {
    oval(head, skin, s * 0.15, -0.024, 0.001, 0.026, 0.039, 0.022)
    const eye = group(eyes, s * 0.069, 0, 0.137)
    eye.rotation.y = s * 0.44
    oval(eye, 0x311922, 0, 0, 0, 0.013, 0.019, 0.008)
    oval(eye, linen, -0.003, 0.006, 0.007, 0.004)
    if (woman)
      arc(eye, ebony, 0.003, [
        v(-s * 0.009, 0.009, 0.006),
        v(s * 0.007, 0.016, 0.005),
        v(s * 0.022, 0.019, 0),
      ])
    arc(head, hair, 0.005, [
      v(s * 0.037, 0.024, 0.152),
      v(s * 0.069, 0.036, 0.14),
      v(s * 0.101, 0.028, 0.119),
    ])
    if (woman) {
      oval(head, brass, s * 0.156, -0.058, 0.02, 0.01)
      oval(head, linen, s * 0.156, -0.074, 0.021, 0.012, 0.016, 0.012)
    }
    if (glasses) {
      const frame = group(head, s * 0.072, -0.01, 0.159)
      frame.rotation.y = s * 0.22
      const path = new T.CurvePath()
      const pts = [
        [-0.056, 0.02],
        [-0.043, 0.036],
        [0.044, 0.036],
        [0.063, 0.022],
        [0.052, -0.028],
        [0.03, -0.036],
        [-0.031, -0.036],
        [-0.05, -0.026],
      ]
      path.add(
        new T.CatmullRomCurve3(
          pts.map(([x, y]) => v(s * x, y, 0)),
          true,
        ),
      )
      mesh(frame, new T.TubeGeometry(path, 32, 0.005, 6, true), 0x41313a)
      rod(head, 0x41313a, v(s * 0.132, 0.003, 0.145), v(s * 0.162, 0.007, 0), 0.0045)
    }
  }
  if (glasses) arc(head, 0x43343c, 0.005, [v(-0.019, -0.006, 0.17), v(0, 0, 0.178), v(0.019, -0.006, 0.17)])
  oval(head, skin, 0, -0.043, 0.15, 0.019, 0.019, 0.022)
  const mouth = joint(head, 0, -0.084, 0.15)
  arc(mouth, woman ? 0x9d3542 : 0x803836, 0.005, [
    v(-0.042, 0.01, -0.006),
    v(0, -0.005, 0.001),
    v(0.042, 0.01, -0.006),
  ])
  oval(mouth, 0x661f29, 0, 0, 0, 0.031, 0.006, 0.004)
  oval(mouth, linen, 0, 0.003, 0.003, 0.025, 0.002, 0.002)
  // Swept hair with a side part, long locks and highlights.
  oval(head, hair, 0, 0.046, -0.056, 0.177, 0.172, 0.157)
  oval(head, hair, -0.032, 0.139, 0.063, 0.148, 0.063, 0.089).rotation.z = 0.35
  oval(head, hair, 0.1, 0.121, 0.042, 0.084, 0.056, 0.102).rotation.z = -0.61
  for (const s of sides) {
    oval(head, hair, s * 0.147, 0.064, 0.014, 0.034, 0.094, 0.083).rotation.x = 0.29
    if (woman && !bun) {
      oval(head, hair, s * 0.144, -0.154, -0.088, 0.06, 0.27, 0.104).rotation.x = 0.19
      arc(head, hair, 0.032, [
        v(s * 0.118, 0.127, 0.086),
        v(s * 0.161, 0.027, 0.049),
        v(s * 0.177, -0.17, -0.008),
        v(s * 0.184, -0.366, 0.084),
      ])
      arc(head, accent, 0.005, [
        v(s * 0.122, 0.131, 0.105),
        v(s * 0.172, 0.027, 0.078),
        v(s * 0.203, -0.165, 0.012),
        v(s * 0.19, -0.355, 0.101),
      ])
    }
  }
  if (woman && !bun) oval(head, hair, 0, -0.163, -0.144, 0.179, 0.309, 0.083).rotation.x = 0.16
  if (bun) oval(head, hair, 0, 0.096, -0.202, 0.093, 0.096, 0.091)
  if (!woman)
    for (let i = 0; i < 4; i++)
      oval(head, hair, 0.05 - i * 0.037, 0.166, 0.042, 0.043, 0.062, 0.109).rotation.z = 0.46
  return (t, nod, turn, talk, bite) => {
    head.rotation.set(nod, turn, 0.038 * sin(2 * t), 'YXZ')
    eyes.scale.y = 1 - 0.95 * Math.pow(Math.max(0, cos(t * 1.81)), 190)
    mouth.scale.y = 1 + talk * (0.9 + 0.76 * sin(17 * t) + 0.33 * sin(25 * t)) + bite * 1.7
    head.updateMatrix()
    return head.matrix
  }
}

function seated(parent, x, z, yaw, options) {
  const { woman, skin, rose, glasses, player, cello } = options
  const g = group(parent, x, 0, z)
  g.rotation.y = yaw
  const coat = player ? dark : rose ? 0x78233f : shirt
  const seat = 0x321f25
  for (const s of sides) {
    for (const f of sides) rod(g, seat, v(s * 0.203, 0.01, f * 0.21), v(s * 0.172, 0.47, f * 0.17), 0.019)
    rod(g, seat, v(s * 0.179, 0.42, -0.187), v(s * 0.179, 0.953, -0.224), 0.021)
    const knee = v(s * (cello ? 0.214 : 0.11), 0.477, 0.354)
    const ankle = v(knee.x, 0.086, 0.298)
    rod(g, dark, v(s * 0.092, 0.53, 0), knee, 0.094)
    oval(g, dark, knee.x, knee.y, knee.z, 0.092, 0.092, 0.092)
    rod(g, dark, knee, ankle, 0.067)
    oval(g, ebony, ankle.x, 0.053, 0.355, 0.069, 0.054, 0.142)
  }
  box(g, seat, 0, 0.436, 0, 0.406, 0.072, 0.409)
  box(g, seat, 0, 0.886, -0.215, 0.392, 0.145, 0.038)
  box(g, brass, 0, 0.94, -0.195, 0.367, 0.005, 0.004)
  oval(g, coat, 0, 0.579, 0, 0.198, 0.12, 0.157)
  const body = joint(g, 0, 0.56, 0)
  cyl(body, coat, 0, 0.236, 0.012, 0.196, 0.394, 0.156).scale.z = 0.69
  oval(body, coat, 0, 0.413, 0.014, 0.225, 0.104, 0.139)
  cyl(body, skin, 0, 0.54, 0.023, 0.066, 0.188, 0.076)
  if (woman) {
    oval(body, skin, 0, 0.486, 0.055, 0.105, 0.041, 0.077)
    for (let i = -7; i <= 7; i++) {
      const a = i * 0.16
      oval(body, rose ? linen : brass, 0.124 * sin(a), 0.479 - 0.084 * cos(a), 0.027 + 0.126 * cos(a), 0.009)
    }
    if (rose) oval(body, brass, 0, 0.376, 0.154, 0.012, 0.019, 0.008)
  } else {
    cyl(body, linen, 0, 0.487, 0.022, 0.088, 0.083, 0.096)
    box(body, linen, 0, 0.369, 0.128, 0.101, 0.225, 0.026)
    for (const s of sides) box(body, coat, s * 0.075, 0.364, 0.139, 0.08, 0.246, 0.02).rotation.z = -s * 0.29
    if (glasses) {
      box(body, 0x304b89, 0, 0.346, 0.145, 0.033, 0.246, 0.022)
      oval(body, 0x314e88, 0, 0.47, 0.15, 0.024, 0.028, 0.017)
    } else for (const s of sides) oval(body, ebony, s * 0.026, 0.466, 0.149, 0.031, 0.023, 0.013)
  }
  const face = portrait(body, options)
  return { g, body, face, right: arm(g, -1, coat, skin), left: arm(g, 1, coat, skin) }
}

export function dinner(parent) {
  const couple = group(parent, -0.79, 0, 0.04)
  const people = [true, false].map((rose) => {
    const side = rose ? 1 : -1
    const { g, body, face, right, left } = seated(couple, -side * 0.663, 0, side * 1.41, {
      rose,
      woman: rose,
      glasses: !rose,
      skin: rose ? 0xd79770 : 0xefb18b,
      hair: rose ? 0x271923 : 0x603526,
    })
    const fork = joint(g)
    rod(fork, linen, v(0, 0, -0.075), v(0, 0, 0.104), 0.005)
    for (let j = -1; j <= 1; j++) rod(fork, linen, v(0.007 * j, 0, 0.09), v(0.008 * j, 0, 0.135), 0.002)
    const morsel = joint(fork, 0, 0.005, 0.12)
    oval(morsel, 0xe6a044, 0, 0, 0, 0.022, 0.015, 0.02)
    return (time) => {
      // Offset their turns so one can take a bite while listening.
      const t = (time + (rose ? 0 : 6)) % 12
      const speak = ease(t / 0.42) * ease((4.9 - t) / 0.42)
      const lift = ease((t - 7.1) / 1.35) * ease((10.1 - t) / 1.1)
      const bite = ease((t - 8.15) / 0.32) * ease((9.06 - t) / 0.29)
      const nod = 0.08 * sin(4 * time) * ease(t - 5) * (1 - lift)
      body.rotation.x = 0.049 + 0.083 * lift + speak * 0.032 * sin(2.2 * t)
      const head = face(
        time + side,
        0.027 + nod + 0.18 * lift + 0.13 * ease(t - 6) * ease(8 - t),
        side * ((rose ? 0.04 : -0.28) + 0.054 * sin(t * 1.76)),
        speak,
        bite,
      )
      body.updateMatrix()
      const hand = v(
        0.151 + 0.048 * speak * sin(3 * t),
        0.788 + speak * (0.072 + 0.048 * sin(5 * t)),
        0.347 + 0.032 * speak * sin(4 * t),
      )
      left(hand)
      // The fork tip follows the mouth in the tilted head's local frame.
      const lips = v(0, -0.084, 0.164).applyMatrix4(head).applyMatrix4(body.matrix)
      const target = v(-0.05 * side, 0.798, 0.394).lerp(lips, lift)
      const grip = target.clone().add(v(-0.099, 0.063 - 0.123 * lift, -0.07 + 0.145 * lift).setLength(0.12))
      right(grip)
      fork.position.copy(grip)
      fork.quaternion.setFromUnitVectors(v(0, 0, 1), target.sub(grip).normalize())
      morsel.visible = t > 7.14 && t < 8.65
    }
  })
  return (t) => people.forEach((animate) => animate(t))
}

// Instrument coordinates are in violin metres. The neck points along +Y,
// and +Z is the face of the soundboard. The cello uses the same family of curves.
function strings(g, cello, viola, roll) {
  const inst = group(g)
  if (cello) {
    inst.position.set(0, 0.572, 0.368)
    inst.rotation.set(-0.315, 0.08, -0.135)
    inst.scale.setScalar(2.08)
    rod(g, brass, v(-0.077, 0, 0.55), v(-0.041, 0.303, 0.458), 0.009)
  } else {
    inst.position.set(0.087, 1.092, 0.26)
    inst.rotation.set(-pi / 2 + 0.09, 0.03, pi + 0.32, 'YXZ')
    inst.rotateY(roll)
    if (viola) inst.scale.setScalar(1.09)
  }
  const shape = new T.Shape()
  shape.moveTo(0, -0.183)
  shape.bezierCurveTo(-0.115, -0.183, -0.132, -0.097, -0.091, -0.054)
  shape.bezierCurveTo(-0.053, -0.064, -0.04, 0.038, -0.085, 0.046)
  shape.bezierCurveTo(-0.113, 0.117, -0.076, 0.176, 0, 0.176)
  shape.bezierCurveTo(0.076, 0.176, 0.113, 0.117, 0.085, 0.046)
  shape.bezierCurveTo(0.04, 0.038, 0.053, -0.064, 0.091, -0.054)
  shape.bezierCurveTo(0.132, -0.097, 0.115, -0.183, 0, -0.183)
  const depth = cello ? 0.058 : 0.027
  const shell = new T.ExtrudeGeometry(shape, {
    depth: depth * 2,
    bevelSegments: 2,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    curveSegments: 8,
  })
  mesh(inst, shell, 0x8c3316, 0, 0, -depth)
  const top = group(inst, 0, 0, depth + 0.007)
  mesh(top, new T.ShapeGeometry(shape), 0xcf6421)
  box(top, 0x66311b, 0, 0.26, -0.012, 0.03, 0.19, 0.031)
  box(top, ebony, 0, 0.183, 0.015, 0.033, 0.275, 0.013)
  box(top, ebony, 0, -0.12, 0.012, 0.038, 0.109, 0.017)
  box(top, 0xffc885, 0, -0.026, 0.016, 0.058, 0.032, 0.03)
  for (let i = 0; i < 4; i++) {
    const x = 0.006 * (i - 1.5)
    rod(top, linen, v(x, -0.133, 0.02), v(x, -0.024, 0.033), 0.001)
    rod(top, linen, v(x, -0.024, 0.033), v(x, 0.33, 0.024), 0.001)
    oval(top, ebony, (i % 2 === 0 ? 1 : -1) * 0.022, 0.318 + i * 0.013, -0.012, 0.012, 0.006, 0.008)
  }
  oval(top, 0x9e4519, 0, 0.379, -0.009, 0.021, 0.025, 0.023)
  for (const s of sides)
    arc(top, ebony, 0.003, [
      v(s * 0.036, -0.063, 0.003),
      v(s * 0.048, -0.061, 0.003),
      v(s * 0.038, 0.016, 0.003),
      v(s * 0.052, 0.021, 0.003),
    ])
  if (!cello) oval(top, ebony, -0.04, -0.131, 0.012, 0.046, 0.032, 0.014)
  const bow = joint(top, 0, 0.004, 0.036)
  rod(bow, linen, v(-0.32, 0, 0), v(0.33, 0, 0), 0.0036)
  arc(bow, 0x572b1b, 0.005, [v(-0.382, 0, 0.023), v(-0.1, 0, 0.014), v(0.332, 0, 0.02)])
  box(bow, ebony, -0.311, 0, 0.012, 0.058, 0.013, 0.023)
  box(bow, linen, 0.329, 0, 0.01, 0.009, 0.008, 0.02)
  if (cello) bow.scale.x = 0.6
  inst.updateMatrix()
  top.updateMatrix()
  const local = inst.matrix.clone().multiply(top.matrix)
  return (stroke, t) => {
    bow.position.x = (cello ? 0.093 : 0.15) * stroke + (cello ? 0.022 : 0.023)
    bow.rotation.y = 0.023 * sin(3 * t)
    const right = v(-0.316 * bow.scale.x, 0, 0.009)
      .applyQuaternion(bow.quaternion)
      .add(bow.position)
      .applyMatrix4(local)
    const left = v(
      0.019,
      (cello ? 0.217 : 0.248) + 0.018 * sin(2.4 * t) + 0.003 * sin(28 * t),
      -0.003,
    ).applyMatrix4(local)
    return { right, left }
  }
}

export function performers(stage, paper, shadow) {
  const players = [
    [-1.27, -1.61, 1.23, 0xe8ae84, 0xe9bc80],
    [0.16, -2.56, 0.32, 0xc58362, 0x462b29],
    [1.168, -2.49, -0.48, 0xe8a882, 0x372320],
    [1.958, -1.34, -1.48, 0xffbf92, 0xebbf78],
  ].map(([x, z, yaw, skin, hair], i) => {
    const cello = i === 2
    const { g, body, face, left, right } = seated(stage, x, z, yaw, {
      woman: i !== 2,
      bun: i === 1,
      player: true,
      skin,
      hair,
      cello,
    })
    for (const side of sides) {
      shadow(g, side * (cello ? 0.214 : 0.11), 0.004, 0.353, 0.403, 0.568)
      for (const z of [-0.21, 0.21]) shadow(g, side * 0.203, 0.004, z, 0.282, 0.254)
    }
    const play = strings(g, cello, i === 1, [-0.65, -0.44, 0, -0.73][i])
    const stand = group(
      g,
      cello ? -0.275 : i === 1 ? -0.14 : 0.025,
      0,
      cello ? 0.825 : i === 3 ? 0.68 : i === 1 ? 0.71 : 1.033,
    )
    if (i === 3) stand.rotation.y = -0.82
    if (i === 0) stand.rotation.y = 0.83
    cyl(stand, ebony, 0, 0.416, 0.03, 0.013, 0.79)
    for (let j = 0; j < 3; j++)
      rod(stand, ebony, v(0, 0.124, 0), v(0.197 * sin(j * 2.094), 0.011, 0.197 * cos(j * 2.094)), 0.011)
    shadow(stand, 0, 0.004, 0, 0.83, 0.632)
    const desk = group(stand, 0, i === 3 ? 0.828 : 0.881, 0)
    desk.rotation.x = 0.46
    box(desk, ebony, 0, 0, 0, 0.418, 0.274, 0.012)
    box(desk, ebony, 0, -0.141, -0.02, 0.43, 0.016, 0.069)
    mesh(desk, new T.PlaneGeometry(0.386, 0.261), paper, 0, 0, -0.008).rotation.y = pi
    return (time) => {
      const t = time + i * 0.081
      // One bow change per approximate beat of the original instrumental.
      const beat = (t * pi * 88) / 60 + 0.14 * sin(t * 2.3)
      const stroke = sin(cello ? beat * 0.5 : beat + 0.12 * sin(beat * 2 + i))
      const hands = play(stroke, t)
      right(hands.right, 1.06)
      left(hands.left, 0.38)
      body.rotation.z = 0.043 * sin(beat * 0.5 + i)
      body.rotation.x = 0.022 + 0.028 * cos(beat * 0.5)
      face(t + i, 0.136 + 0.065 * sin(beat * 0.5), 0.086 * cos(t * 0.93 + i), 0, 0)
    }
  })
  return (t) => players.forEach((play) => play(t))
}

import * as T from 'three'
export function companion(scene) {
  const dog = new T.Group()
  scene.add(dog)
  dog.visible = false
  const tan = new T.MeshStandardMaterial({ color: 0xbd7540 })
  const brown = new T.MeshStandardMaterial({ color: 0x74402c })
  const nose = new T.MeshStandardMaterial({ color: 0x21151a })
  const cream = new T.MeshStandardMaterial({ color: 0xffdaa0 })
  function oval(parent, m, x, y, z, a, b, c) {
    const mesh = new T.Mesh(new T.SphereGeometry(1, 16, 10), m)
    mesh.scale.set(a, b, c)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  oval(dog, tan, 0, 0.34, 0, 0.17, 0.18, 0.39)
  oval(dog, cream, 0, 0.36, 0.24, 0.146, 0.16, 0.19)
  const head = new T.Group()
  dog.add(head)
  head.position.set(0, 0.55, 0.32)
  oval(head, tan, 0, 0, 0, 0.193, 0.19, 0.19)
  oval(head, cream, 0, -0.05, 0.18, 0.112, 0.074, 0.11)
  oval(head, nose, 0, -0.024, 0.27, 0.055, 0.035, 0.035)
  oval(head, new T.MeshStandardMaterial({ color: 0xe83c72 }), 0, -0.13, -0.045, 0.182, 0.05, 0.154)
  const legs = []
  for (const side of [-1, 1]) {
    oval(head, brown, 0.17 * side, 0.105, -0.04, 0.091, 0.16, 0.047).rotation.z = -side * 0.46
    oval(head, nose, 0.092 * side, 0.032, 0.156, 0.036, 0.043, 0.032)
    oval(head, cream, 0.087 * side, 0.049, 0.183, 0.009, 0.011, 0.007)
    for (const end of [-1, 1]) {
      const leg = new T.Group()
      dog.add(leg)
      leg.position.set(0.11 * side, 0.29, 0.235 * end)
      oval(leg, tan, 0, -0.11, 0, 0.051, 0.142, 0.068)
      oval(leg, cream, 0, -0.243, 0.019, 0.056, 0.046, 0.078)
      legs.push({ leg, phase: side * end })
    }
  }
  const tail = oval(dog, brown, 0, 0.47, -0.426, 0.029, 0.19, 0.031)
  tail.rotation.x = -0.65
  return {
    dog,
    step(t) {
      if (!dog.visible) return
      dog.position.set(
        0.95 * Math.sin(t * 0.65),
        0.011 * Math.abs(Math.sin(6 * t)),
        1.88 + 0.56 * Math.sin(t * 1.3),
      )
      dog.rotation.y = Math.atan2(0.62 * Math.cos(t * 0.65), 0.73 * Math.cos(t * 1.3))
      head.rotation.z = 0.1 * Math.cos(t * 3)
      tail.rotation.z = 0.6 * Math.sin(t * 8)
      for (const { leg, phase } of legs) leg.rotation.x = phase * 0.47 * Math.sin(6 * t)
    },
  }
}

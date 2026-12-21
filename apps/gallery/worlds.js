import * as T from 'three'
import beach from '../../private/gallery/images/beach.webp'

const pi = Math.PI
export function otherWorlds(loader, halo) {
  const worlds = new Map()
  function setup(kind) {
    if (worlds.has(kind)) return worlds.get(kind)
    const scene = new T.Scene(),
      floaters = [],
      frames = []
    const world = { scene, floaters, frames }
    worlds.set(kind, world)
    const coast = kind === 'beach',
      future = kind === 'future'
    const color = coast ? 0xffb38e : future ? 0xc77670 : 0x211733
    scene.background = new T.Color(color)
    scene.fog = new T.FogExp2(color, coast ? 0.022 : 0.045)
    scene.add(new T.HemisphereLight(0xffeee3, 0x76415a, 1.65))
    const sun = new T.DirectionalLight(0xffce8e, 2.3)
    sun.position.set(-4, 7, 2)
    scene.add(sun)
    const material = (color) => new T.MeshStandardMaterial({ color })
    const gold = new T.MeshStandardMaterial({
      color: 0xffcb70,
      emissive: 0x7a3410,
      metalness: 0.24,
      roughness: 0.3,
    })
    function mesh(parent, geo, mat, x, y, z) {
      const o = new T.Mesh(geo, mat)
      o.position.set(x, y, z)
      parent.add(o)
      return o
    }
    const box = (g, m, x, y, z, w, h, d) => mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z)
    function light(x, y, z, size, color) {
      const s = new T.Sprite(
        new T.SpriteMaterial({
          map: halo,
          color,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
      s.position.set(x, y, z)
      s.scale.setScalar(size)
      scene.add(s)
    }
    const ground = material(coast ? 0xffc596 : future ? 0x713949 : 0x261533)
    box(scene, ground, 0, -0.06, 0, 100, 0.12, 100)
    if (coast) {
      const map = loader.load(beach, () => window.dispatchEvent(new Event('resize')))
      map.colorSpace = T.SRGBColorSpace
      const backdrop = new T.MeshBasicMaterial({ map, fog: false })
      map.repeat.set(-3, 1.84)
      map.offset.set(0.77, -0.42)
      map.wrapS = T.MirroredRepeatWrapping
      const sea = mesh(scene, new T.SphereGeometry(46, 96, 64), backdrop, 0, 2, 0)
      sea.material.side = T.BackSide
      sea.rotation.y = 0.55
      const water = new T.ShaderMaterial({
        uniforms: { clock: { value: 0 } },
        vertexShader: `varying vec3 pos;
        void main(){pos=(modelMatrix * vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
        fragmentShader: `varying vec3 pos;uniform float clock;
        void main(){
          float x=pos.x,z=pos.z;
          float ripple=sin(z*16.+x*2.+clock*1.7)+sin(z*24.-x*2.-clock*1.3)+sin(x*5.+z*10.+clock);
          float edge=-z+.76*x+.43*sin(.76*x)+.12*sin(x*3.)+.08*ripple+.26*sin(clock)-4.;
          float wave=sin(edge*4.-clock*1.2+.21*ripple);
          vec3 sand=mix(vec3(.85,.50,.30),vec3(1.,.78,.56),smoothstep(0.,4.,-edge));
          vec3 surf=mix(vec3(.18,.71,.71),vec3(.16,.35,.55),smoothstep(1.,22.,edge));
          surf+=vec3(.12,.07,.04)*ripple*.3+vec3(.14)*smoothstep(.9,1.,wave);
          surf+=vec3(1.,.54,.15)*exp(-abs(x*.45))*(.55+.28*ripple);
          gl_FragColor=vec4(mix(sand,surf,smoothstep(-.75,1.,edge))+.36*exp(-abs(edge)*7.),1.);
        }`,
      })
      world.water = water
      mesh(scene, new T.PlaneGeometry(100, 100), water, 0, 0.014, 0).rotation.x = -pi / 2
      for (let j = 0; j < 5; j++) {
        const trunk = new T.Group()
        scene.add(trunk)
        trunk.position.set(-3.65, 0, 6 - j * 3.2)
        trunk.rotation.z = 0.18 * Math.sin(2 * j)
        mesh(trunk, new T.CylinderGeometry(0.086, 0.16, 4.8, 12), material(0x673e2e), 0, 2.4, 0)
        for (let a = 0; a < 10; a++) {
          const leaf = new T.Group()
          trunk.add(leaf)
          leaf.position.y = 4.8
          leaf.rotation.y = a * 2.4
          const g = new T.PlaneGeometry(0.62, 3.4, 4, 20),
            p = g.attributes.position
          for (let k = 0; k < p.count; k++) {
            const t = T.MathUtils.clamp(p.getY(k) / 3.4 + 0.5, 0, 1)
            p.setXYZ(
              k,
              p.getX(k) * Math.sin(t * pi) ** 0.6,
              Math.sin(t * pi) * 0.63 - t * (0.6 + (a % 3) * 0.4),
              t * 3.2,
            )
          }
          g.computeVertexNormals()
          mesh(
            leaf,
            g,
            new T.MeshStandardMaterial({ color: a % 2 ? 0x456644 : 0x32503a, side: T.DoubleSide }),
            0,
            0,
            0,
          )
        }
      }
    } else {
      const points = new T.BufferGeometry()
      points.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          Array.from({ length: 3600 }, (_, i) =>
            i % 3 === 1 ? Math.random() * 12 : Math.random() * 52 - 26,
          ),
          3,
        ),
      )
      scene.add(
        new T.Points(
          points,
          new T.PointsMaterial({
            color: 0xffdea0,
            size: 0.21,
            map: halo,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        ),
      )
      function frame(x, y, z, yaw, w, h, picture) {
        const f = new T.Group()
        scene.add(f)
        f.position.set(x, y, z)
        f.rotation.y = yaw
        for (const side of [-1, 1]) {
          box(f, gold, side * (w / 2 + 0.04), 0, 0, 0.083, h + 0.14, 0.089)
          box(f, gold, 0, side * (h / 2 + 0.04), 0, w + 0.16, 0.083, 0.089)
        }
        if (picture) {
          const plane = mesh(
            f,
            new T.PlaneGeometry(w, h),
            new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: T.DoubleSide }),
            0,
            0,
            0,
          )
          frames.push(plane)
          light(x, y, z - 0.2, 5, 0xff9877)
          floaters.push({ f, y })
        }
      }
      for (let i = 0; i < 4; i++) frame(...dreamStops[i].coords, 1.58, 1.975, true)
      if (future) {
        for (let i = 0; i < 10; i++)
          for (const side of [-1, 1]) frame(side * 3, 1.98, -i * 3.15 - 2, side * -1.08, 1.9, 2.5, false)
        for (let i = 0; i < 6; i++) frame(0, 3, -11 - i * 4, 0, 5, 6, false)
      }
    }
    return world
  }
  function draw(kind, time, images) {
    const w = setup(kind)
    w.floaters.forEach(({ f, y }, i) => {
      f.position.y = y + 0.082 * Math.sin(time + i)
      const mat = w.frames[i].material
      const map = images[i]?.material.map
      if (mat.map !== map) {
        mat.map = map
        mat.needsUpdate = true
      }
      mat.visible = !!map
      mat.opacity = kind === 'future' ? 0.47 + Math.sin(time * 0.6) * 0.2 : 1
    })
    if (w.water) w.water.uniforms.clock.value = time
    return w
  }
  return { draw }
}
export const dreamStops = [
  [-1.96, 1.93, 2, 0.46],
  [1.96, 1.93, 0.2, -0.46],
  [-1.88, 2, -3.6, 0.52],
  [0.32, 1.94, -7.7, 0],
].map((coords) => {
  const [x, y, z, yaw] = coords
  return { coords, x, y, z, yaw }
})

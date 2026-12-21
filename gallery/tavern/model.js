import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI,
  v = (x, y, z) => new T.Vector3(x, y, z)
export const brass = 0xd19850,
  ebony = 0x20151b,
  linen = 0xffecd5
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 16, 12),
  post = new T.CylinderGeometry(1, 1, 1, 12)
const up = v(0, 1, 0)
export function put(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function group(parent, ...xyz) {
  return put(parent, new T.Group(), ...xyz)
}
export function joint(parent, ...xyz) {
  const g = group(parent, ...xyz)
  g.userData.moving = true
  return g
}
export function mesh(parent, geometry, color, ...xyz) {
  const obj = put(parent, new T.Mesh(geometry, color.isMaterial ? color : paint), ...xyz)
  if (!color.isMaterial) obj.userData.paint = color
  return obj
}
export function box(g, c, x, y, z, w, h, d) {
  const o = mesh(g, cube, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function oval(g, c, x, y, z, w, h = w, d = w) {
  const o = mesh(g, sphere, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function cyl(g, c, x, y, z, r, h, r2 = r, n = 24) {
  return mesh(g, new T.CylinderGeometry(r, r2, h, n), c, x, y, z)
}
export function line(o, a, b, r) {
  const dir = b.clone().sub(a)
  o.position.lerpVectors(a, b, 0.5)
  o.scale.set(r, dir.length(), r)
  o.quaternion.setFromUnitVectors(up, dir.normalize())
}
export function rod(g, c, a, b, r) {
  const o = mesh(g, post, c)
  line(o, a, b, r)
  return o
}
export function arc(g, c, r, points) {
  return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points), 12, r, 6, false), c)
}
export function ring(g, c, x, y, z, r, t) {
  const o = mesh(g, new T.TorusGeometry(r, t, 6, 32), c, x, y, z)
  o.rotation.x = pi / 2
  return o
}
export function flat(color) {
  return new T.MeshBasicMaterial({ color })
}
export function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
const paint = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x18110c, shininess: 32 })
// Bake the small parts of each rigid assembly into a single draw call. Only
// articulated joints, glass, lights and printed surfaces need independent meshes.
export function assemble(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    parts = []
  function collect(g) {
    for (const obj of [...g.children]) {
      if (obj.userData.moving) {
        assemble(obj)
        continue
      }
      if (obj.material === paint) {
        const geo = obj.geometry.clone()
        geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, obj.matrixWorld))
        if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
        geo.deleteAttribute('uv')
        const color = new T.Color(obj.userData.paint)
        const rgb = new Float32Array(geo.attributes.position.count * 3)
        for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
        geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
        parts.push(geo)
        obj.removeFromParent()
      } else collect(obj)
    }
  }
  collect(root)
  if (parts.length) root.add(new T.Mesh(mergeGeometries(parts), paint))
}

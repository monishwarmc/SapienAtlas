import * as T from 'three'
import { type View, type Part, matches } from './body'
export function include(p: Part, v: View) {
  if (p.sex && p.sex !== v.sex) return false
  if (
    !v.layers?.some((s) =>
      v.zone === 'Heart' && s === 'heart' ? matches(p, v.sex, 'heart') : p.systems.includes(s),
    )
  )
    return false
  const margin = v.cam.span * 0.83
  return p.lo[1] < v.cam.focus[1] + margin && p.lo[1] + p.size[1] > v.cam.focus[1] - margin
}
export function sections(scene: T.Scene) {
  const geometry = new T.BufferGeometry()
  const coords = new Float32Array(120000 * 6)
  const attr = new T.BufferAttribute(coords, 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', attr)
  const mesh = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({ color: '#ffdea1', depthWrite: false, transparent: true, opacity: 0.94 }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 12
  scene.add(mesh)
  const cuts = new Map<T.Mesh, Float32Array>()
  let prev = '',
    offset = 0
  const pp = new T.Vector3(),
    qq = new T.Vector3(),
    rr = new T.Vector3(),
    lp = new T.Plane(),
    inv = new T.Matrix4()
  function contour(o: T.Mesh, plane: T.Plane) {
    const p = o.geometry.attributes.position,
      f = o.geometry.index!.array
    const data: number[] = []
    o.updateMatrixWorld()
    lp.copy(plane).applyMatrix4(inv.copy(o.matrixWorld).invert())
    const edge = (a: T.Vector3, b: T.Vector3, da: number, db: number) => {
      if (da > 0 === db > 0) return
      const w = da / (da - db)
      data.push(a.x + w * (b.x - a.x), a.y + w * (b.y - a.y), a.z + w * (b.z - a.z))
    }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    if (lp.intersectsBox(o.geometry.boundingBox!))
      for (let i = 0; i < f.length; i += 3) {
        pp.fromBufferAttribute(p, f[i])
        qq.fromBufferAttribute(p, f[i + 1])
        rr.fromBufferAttribute(p, f[i + 2])
        const a = lp.distanceToPoint(pp),
          b = lp.distanceToPoint(qq),
          c = lp.distanceToPoint(rr)
        if (a > 0 === b > 0 && a > 0 === c > 0) continue
        edge(pp, qq, a, b)
        edge(qq, rr, b, c)
        edge(rr, pp, c, a)
      }
    return new Float32Array(data)
  }
  return (group: T.Group, plane: T.Plane, key: string, v: View) => {
    mesh.visible = v.sys !== 'surface' && v.cut !== 'off'
    if (!mesh.visible) return
    if (prev !== key) {
      cuts.clear()
      prev = key
    }
    offset = 0
    for (const o of group.children)
      if (o.visible && o instanceof T.Mesh) {
        let points = cuts.get(o)
        if (
          !points ||
          o.userData.part.move ||
          o.scale.x !== 1 ||
          o.userData.part.systems[0] === 'vascular'
        ) {
          points = contour(o, plane)
          cuts.set(o, points)
        }
        if (offset + points.length >= coords.length) break
        for (let j = 0; j < points.length; j += 3) {
          pp.fromArray(points, j).applyMatrix4(o.matrixWorld).addScaledVector(plane.normal, -0.00003)
          pp.toArray(coords, offset)
          offset += 3
        }
      }
    geometry.setDrawRange(0, offset / 3)
    attr.clearUpdateRanges()
    attr.addUpdateRange(0, Math.max(3, offset))
    attr.needsUpdate = true
  }
}

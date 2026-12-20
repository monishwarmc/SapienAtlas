import * as T from 'three'
import type { Anchor } from './body'

// Representative fine hairs follow the actual forearm mesh. Work in local metres.
// Only nearby arm triangles are sampled. No hairs are scattered on a palm or garment.
export function fineHairs(scene: T.Scene) {
  const material = new T.LineBasicMaterial({
    color: 0x452618,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  })
  const lines = new T.LineSegments(new T.BufferGeometry(), material)
  lines.matrixAutoUpdate = false
  lines.visible = false
  scene.add(lines)
  let prev = ''
  const pt = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  const n = new T.Vector3(),
    s = new T.Vector3(),
    down = new T.Vector3(),
    rt = new T.Vector3()
  const end = new T.Vector3(),
    last = new T.Vector3()
  function scatter(skin: T.Mesh, anchor: Anchor) {
    const verts = skin.geometry.attributes.position,
      indices = skin.geometry.index
    const count = indices ? indices.count : verts.count
    const points: number[] = []
    pt.fromArray(anchor.pos).divideScalar(skin.parent!.scale.x)
    for (let i = 0; i < count; i += 3) {
      const ia = indices ? indices.getX(i) : i
      a.fromBufferAttribute(verts, ia)
      if (a.distanceToSquared(pt) > 0.02 || Math.abs(a.x) < 0.22) continue
      const ib = indices ? indices.getX(i + 1) : i + 1,
        ic = indices ? indices.getX(i + 2) : i + 2
      skin.getVertexPosition(ia, a)
      skin.getVertexPosition(ib, b)
      skin.getVertexPosition(ic, c)
      b.sub(a)
      c.sub(a)
      n.crossVectors(b, c)
      const area = n.length() * 0.5
      n.normalize()
      down
        .set(anchor.pos[0] < 0 ? -0.43 : 0.43, -1, 0.2)
        .projectOnPlane(n)
        .normalize()
      rt.crossVectors(down, n)
      let seed = i + 8421
      const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
      const hairs = Math.min(70, Math.floor(area * 35000 + rand()))
      for (let j = 0; j < hairs; j++) {
        let u = rand(),
          v = rand()
        if (u + v > 1) {
          u = 1 - u
          v = 1 - v
        }
        s.copy(a).addScaledVector(b, u).addScaledVector(c, v)
        const h = s.y * skin.parent!.scale.x
        if (h < 0.484 || h > 0.681 || s.distanceToSquared(pt) > 0.0144) continue
        s.addScaledVector(n, 0.000025)
        const len = 0.0015 + rand() * 0.005,
          drift = (rand() - 0.5) * 1.1,
          curve = (rand() - 0.5) * 0.45
        last.copy(s)
        for (let seg = 1; seg <= 4; seg++) {
          const t = seg / 4
          end
            .copy(s)
            .addScaledVector(down, len * t)
            .addScaledVector(rt, len * (drift * t + curve * t * t))
            .addScaledVector(n, len * (0.35 * t - 0.29 * t * t))
          points.push(last.x, last.y, last.z, end.x, end.y, end.z)
          last.copy(end)
        }
      }
    }
    lines.geometry.dispose()
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    lines.geometry = g
  }
  return (model: T.Object3D | undefined, anchor: Anchor | null, span: number, mag: number) => {
    lines.visible = false
    if (!model?.visible || !anchor || !anchor.region.includes('forearm') || span > 0.36 || mag > 0.94)
      return
    const skin = model.getObjectByName('Skin') as T.Mesh | undefined
    if (!skin) return
    const key = [model.id, anchor.pos].join()
    if (key !== prev) {
      scatter(skin, anchor)
      prev = key
    }
    skin.updateWorldMatrix(true, false)
    lines.matrix.copy(skin.matrixWorld)
    lines.matrixWorldNeedsUpdate = true
    material.opacity =
      0.44 *
      (1 - T.MathUtils.smoothstep(span, 0.057, 0.35)) *
      (1 - T.MathUtils.smoothstep(mag, 0.56, 0.94))
    lines.visible = true
  }
}

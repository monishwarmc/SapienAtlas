import * as T from 'three'
// One indexed ribbon mesh for all supplementary hairline fibres.
// Nine rest points per strand. Each point stores xyz, half width and colour weight.
export function hairline(bytes: ArrayBuffer) {
  const src = new Float32Array(bytes)
  if (src.length % 45) throw Error('Invalid guide buffer')
  const num = src.length / 5
  const positions = new Float32Array(num * 6)
  const rgb = new Float32Array(num * 6)
  const indices = new Uint32Array((num / 9) * 8 * 6)
  let at = 0
  for (let i = 0; i < num; ++i) {
    const j = i * 5
    const a = i % 9 === 0 ? j : j - 5,
      b = i % 9 === 8 ? j : j + 5
    const x = src[b] - src[a],
      y = src[b + 1] - src[a + 1]
    const k = (src[j + 3] * 0.69) / (Math.hypot(x, y) || 1)
    for (const side of [-1, 1]) {
      const n = i * 6 + (side > 0 ? 3 : 0)
      positions[n] = src[j] - side * y * k
      positions[n + 1] = src[j + 1] + side * x * k
      positions[n + 2] = src[j + 2]
      const w = src[j + 4]
      rgb[n] = w * 0.029
      rgb[n + 1] = w * 0.014
      rgb[n + 2] = w * 0.009
    }
    if (i % 9 === 8) continue
    const r = i * 2
    indices.set([r, r + 2, r + 1, r + 1, r + 2, r + 3], at)
    at += 6
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  g.setAttribute('color', new T.BufferAttribute(rgb, 3))
  g.setIndex(new T.BufferAttribute(indices, 1))
  g.computeVertexNormals()
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.78 })
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Hairline'
  mesh.raycast = () => {}
  return mesh
}

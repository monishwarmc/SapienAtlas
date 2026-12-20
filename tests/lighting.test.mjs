import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (n) => readFileSync('public/assets/' + n)
test('Each atlas vertex has four material channels', () => {
  const list = JSON.parse(readFileSync('core/parts.json', 'utf8'))
  assert.equal(
    list.reduce((n, m) => n + 4 * m.vertices, 0),
    read('relief.bin').length,
  )
})
for (const name of ['female', 'male', 'female-lite', 'male-lite'])
  test(name + ' lighting and guide data match geometry', () => {
    const glb = read(name + '.glb')
    const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)))
    const count = ['Skin', 'Fabric'].reduce((acc, n) => {
      const node = json.nodes.find((item) => item.name === n)
      const prim = json.meshes[node.mesh].primitives[0]
      return acc + json.accessors[prim.attributes.POSITION].count
    }, 0)
    assert.equal(read(name + '-light.bin').length, count * 4)
    const raw = read(name + '-fibres.bin')
    const buf = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
    assert.equal(buf.length % 45, 0)
    assert.ok(buf.length / 45 > 1000)
    assert.ok(buf.every(Number.isFinite))
  })

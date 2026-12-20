import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const code = await build({
  stdin: {
    contents:
      "export {construct} from './core/field'; export {initial,phase,identify,parts} from './core/body';export {samples,links,byId} from './core/study'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  minify: true,
})
const { construct, initial, phase, samples, identify, parts, links, byId } = await import(
  'data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].contents).toString('base64')
)
for (const item of samples)
  test('3D field geometry and time steps ' + item.id, () => {
    const scene = construct({ ...initial(), sample: item.id, region: item.at })
    assert.ok(scene.tissue.children.length && scene.cell.children.length)
    assert.ok(scene.timers.length)
    const tags = scene.markers.map((m) => m.label)
    assert.equal(scene.active.id,item.id)
    assert.ok(scene.sites.length>12)
    assert.equal(scene.cell.parent,scene.active.p)
    assert.equal(scene.inside.parent,scene.cell)
    assert.ok(scene.sites.every(s=>byId(s.id)))
    assert.ok(tags.includes(item.cell))
    if(item.org) assert.ok(scene.inside.children.length)
    if(item.id==='melanin')assert.ok(scene.sites.some(s=>s.id==='skin'))
    if (item.id === 'rbc')
      assert.ok(!item.org && !tags.includes('Nucleus') && !tags.includes('Mitochondria'))
    const geos = new Set()
    for (const t of [0, 0.155, item.seconds * 0.38, item.seconds * 0.89, item.seconds, 29.97]) {
      for (const fn of scene.timers) fn(t, phase(t, item.seconds))
      scene.root.updateMatrixWorld(true)
      scene.root.traverse((o) => {
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
        if (!o.isMesh) return
        geos.add(o.geometry)
        if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite))
      })
    }
    for (const g of geos) {
      assert.ok(g.attributes.position.count > 2)
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      if (g.index) assert.ok(g.index.array.every((n) => n < g.attributes.position.count))
      g.dispose()
    }
    scene.dispose()
  })

test('Facial landmarks select distinct tissues, and fabric stays covered',()=>{
  const entries=[
    [[.0176,.935,.078],'Cornea','cornea'],[[0,.917,.084],'Skin','oil'],
    [[.025,.913,.07],'Skin','melanin'],[[0,.883,.078],'Hair','hair'],
    [[0,.895,.072],'Skin','squamous'],[[.275,.409,.04],'Skin','touch'],
    [[.254,.462,.05],'Skin','touch'],[[.186,.58,.051],'Skin','skin'],
    [[.02,.627,.06],'Skin','fat'],[[.112,.008,.031],'Skin','sweat']
  ]
  for(const [pos,mesh,id] of entries)assert.equal(links(identify(pos,mesh,1))[0],id)
  assert.deepEqual(links(identify([0,.5,.07],'Fabric',1)),[])
})
test('organ mesh determines local cell independently of skin',()=>{
  for(const [id,want] of Object.entries({FMA7205:'podocyte',FMA7274:'cardiac',FMA7370:'gas',FMA24475:'bone',FMA72662:'cortex',FMA7197:'liver',FMA7394:'airway',FMA7148:'gastric',FMA15900:'bladder'})) {
    const candidates=links('',parts.find(p=>p.id===id))
    assert.equal(candidates[0],want,id)
  }
})
test('A new focal cell does not move its neighbours',()=>{
  for(const id of ['melanin','skin','cortex','gas','gut','thick','rbc']){
    const v={...initial(),sample:id,habitat:id}
    const a=construct(v,true)
    const chosen=a.sites.find(s=>s.id!==id)||a.sites[1]
    const b=construct({...v,sample:chosen.id,cellIndex:chosen.index},true)
    assert.equal(b.active.index,chosen.index)
    assert.deepEqual(a.sites.map(s=>[s.id,...s.p.position]),b.sites.map(s=>[s.id,...s.p.position]))
    a.dispose();b.dispose()
  }
})

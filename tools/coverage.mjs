import { build } from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const out = await build({
  stdin: {
    contents: "export * from './core/study';export * from './core/body'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const { links, info, samples, systems, parts, sources, regions } = await import(
  'data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64')
)
const csv = (name, rows) =>
  fs.writeFileSync(
    'docs/' + name + '.csv',
    rows
      .map((row) => row.map((i) => JSON.stringify(String(i ?? '')).replaceAll('\\"', '""')).join(','))
      .join('\r\n') + '\r\n',
  )
const header = [
  'Reference',
  'Label',
  'Systems',
  'Reference body',
  'Geometry source',
  '3D faces',
  'Function text',
  '3D motion',
  'Sample pathways',
  'Expert review',
  'Fragment',
]
const rows = parts.map((p) => [
  p.id,
  p.name,
  p.systems.join(' & '),
  p.sex || 'shared',
  p.source,
  p.faces,
  info(p) ? 'specific or related' : 'system only',
  p.move ||
    (p.systems[0] === 'vascular' && /artery|aorta/i.test(p.name)
      ? 'arterial pulse'
      : /jejunum|duodenum|ileum|esophagus/i.test(p.name)
        ? 'rhythmic scale'
        : 'static'),
  links('', p).join(' | ') || 'missing',
  'pending',
  '#structure/' + p.id,
])
const sites = Object.keys(regions).map((n) => [
  'surface',
  n,
  'surface',
  'both',
  'landmark on synthetic skin',
  'shared',
  'navigation only',
  'surface',
  links(n).join(' | ') || 'missing',
  'pending',
  '#region/' + encodeURIComponent(n),
])
const bin = fs.readFileSync('public/assets/atlas.bin')
let offset = 0
for (const p of parts) {
  assert.equal(p.start, offset)
  for (const sys of p.systems) assert.ok(systems[sys])
  for (let i = 0; i < p.faces * 3; i++)
    assert.ok(bin.readUInt16LE(p.start + p.vertices * 6 + 2 * i) < p.vertices)
  offset += 6 * (p.faces + p.vertices)
}
assert.equal(offset, bin.length)
assert.equal(new Set(parts.map((p) => p.id)).size, parts.length)
for (const s of samples) {
  assert.ok(sources[s.ref])
  const p = parts.find((p) => p.id === s.at)
  assert.ok(p || regions[s.at])
  assert.ok(links(p ? '' : s.at, p).includes(s.id), s.id)
}
for (const p of parts)
  if (/hepatic duct|biliary tree/i.test(p.name)) assert.deepEqual(links('',p),['bile'],p.name)
assert.deepEqual(links('Left palm'), ['touch', 'thick', 'sweat'])
assert.deepEqual(links('Chest'), ['fibro', 'skin', 'fat', 'melanin'])
assert.deepEqual(links('Pelvic covering'), [])
assert.equal(samples.find((s) => s.id === 'rbc').org, '')
csv('Coverage', [header, ...sites, ...rows])
csv('Pathways', [
  [
    'Key',
    'Example anchor',
    'Tissue',
    'Cell label',
    'Mechanism',
    'Steps',
    'Organelle',
    'Source',
    'Details',
    'Expert review',
    'Fragment',
  ],
  ...samples.map((k) => [
    k.id,
    k.at,
    k.tissue,
    k.cell,
    k.fn,
    k.steps.join(' → '),
    k.org || 'none shown',
    sources[k.ref],
    k.detail,
    'pending',
    '#cell/' + k.id,
  ]),
])
console.log({
  parts: parts.length,
  sites: sites.length,
  study: samples.length,
  cellLabels: new Set(samples.map((k) => k.cell)).size,
  bodyAnimation: parts.filter((p) => p.move).length,
  partLinks: parts.filter((p) => links('', p).length).length,
  notes: parts.filter((p) => info(p)).length,
  sources: parts.reduce((x, p) => ({ ...x, [p.source]: (x[p.source] || 0) + 1 }), {}),
})

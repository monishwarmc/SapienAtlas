import { build } from 'esbuild'
import fs from 'node:fs'
const site = process.argv.includes('--site')
const outDir = process.env.SAPIENATLAS_OUT || 'dist'
if(site){
  fs.mkdirSync(outDir+'/assets',{recursive:true})
  for(const f of fs.readdirSync('public/assets')){
    const src='public/assets/'+f, dest=outDir+'/assets/'+f
    if(f==='male.glb'||f==='female.glb'){
      const data=fs.readFileSync(src)
      for(let i=0;i<3;i++)fs.writeFileSync(dest+'.'+i,data.subarray(Math.floor(data.length*i/3),Math.floor(data.length*(i+1)/3)))
    }else fs.copyFileSync(src,dest)
  }
}
const test = site || process.argv.includes('--test')
const [code, css] = (
  await Promise.all([
    build({
      stdin: {
        contents:
          "import React from 'react';import{createRoot}from'react-dom/client';import Atlas from './app/Atlas';createRoot(document.getElementById('root')).render(<Atlas/>)",
        resolveDir: process.cwd(),
        loader: 'tsx',
      },
      define: { 'process.env.NODE_ENV': '"production"' },
      jsx: 'automatic',
      bundle: true,
      write: false,
      minify: true,
    }),
    Promise.resolve(fs.readFileSync('app/style.css', 'utf8')),
  ])
).map((x, i) => (i ? x : x.outputFiles[0].text))
let out =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SapienAtlas · Interactive human anatomy</title><meta name="author" content="Monishwar M C"><meta name="description" content="Explore 3D anatomy from the body to tissues, cells and organelles."><style>' +
  css.replace(
    '/assets/inter.woff2',
    'data:font/woff2;base64,' + fs.readFileSync('public/assets/inter.woff2').toString('base64'),
  ) +
  '</style></head><body><div id="root"></div>'
if(site) out += '<meta name="sapienatlas-static" content="1">'
const notices = ['docs/NOTICES.md', ...fs.readdirSync('docs/licenses').map((n) => 'docs/licenses/' + n)]
  .map((f) => fs.readFileSync(f, 'utf8'))
  .join('\n\n')
out +=
  '<template id="source-notices"><pre>' +
  notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
  '</pre></template>'
const high = process.argv.includes('--hd')
if (high) out += '<meta id="portable-high">'
for (const name of test
  ? []
  : [
      'male-lite.glb',
      'female-lite.glb',
      'atlas.bin',
      'relief.bin',
      'male-lite-light.bin',
      'female-lite-light.bin',
      'male-lite-fibres.bin',
      'female-lite-fibres.bin',
    ])
  out +=
    '<script type="application/octet-stream" id="packed-' +
    name +
    '">' +
    fs.readFileSync('public/assets/' + (high ? name.replace('-lite', '') : name)).toString('base64') +
    '</script>'
out += '<script>' + code.replaceAll('</script', '<\\/script') + '</script></body></html>'
fs.writeFileSync(
  site ? outDir+'/index.html' : test ? 'public/preview.html' : high ? '../SapienAtlas-HD.html' : '../SapienAtlas.html',
  out,
)

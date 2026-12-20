import { readFileSync as file } from 'node:fs'
import assert from 'node:assert/strict'
import { Script } from 'node:vm'
import { join } from 'node:path'
const root = process.argv[2]||'..'
for(const mode of ['','-HD']){
  const name='SapienAtlas'+mode+'.html'
  const html=file(join(root,name),'utf8')
  assert.ok(html.includes('name="author" content="Monishwar M C"'))
  assert.ok(html.includes('<title>SapienAtlas'))
  assert.ok(!html.includes('AnatoVerse'))
  assert.equal(html.includes('id="portable-high"'),!!mode)
  const keys=[...html.matchAll(/id="packed-([^"]+)">([A-Za-z0-9+/=]+)<\/script>/g)]
  assert.equal(keys.length,8)
  for(const [,key,data] of keys){
    const src=file('public/assets/'+(mode?key.replace('-lite',''):key))
    assert.ok(src.equals(Buffer.from(data,'base64')),key)
  }
  new Script(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')))
  console.log(name,'verified eight embedded assets, authorship, title and script syntax')
}

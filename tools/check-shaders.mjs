// Expand the exact shader chunks for validation on OpenGL ES 3.
import {build} from 'esbuild'
import fs from 'node:fs'
import * as T from 'three'
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js'
const result=await build({entryPoints:['core/materials.ts'],bundle:true,write:false,format:'esm'})
const shader=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const all={}
function capture(name,code,micro=false) {
  const pair=all[name]={}
  const gl={createProgram:()=>1,createShader:type=>type,VERTEX_SHADER:'vert',FRAGMENT_SHADER:'frag',shaderSource:(k,v)=>pair[k]=v,compileShader(){},attachShader(){},linkProgram(){}}
  const p={precision:'highp',shaderType:'MeshStandardMaterial',shaderName:name,defines:{STANDARD:''},envMapCubeUVHeight:null,toneMapping:T.NoToneMapping,outputColorSpace:T.SRGBColorSpace,
    numDirLights:3,numHemiLights:1,numDirLightShadows:0,numSpotLightShadows:0,numSpotLights:0,numPointLights:0,numSpotLightMaps:0,numSpotLightShadowsWithMaps:0,numPointLightShadows:0,numRectAreaLights:0,numLightProbes:0,numClippingPlanes:0,numClipIntersection:0,
    fog:micro,useFog:micro,instancing:micro, ...code}
  new WebGLProgram({getContext:()=>gl},'',p,{})
}
function test(name,fn,...args){
  const m=new T.MeshStandardMaterial()
  fn(m,...args)
  const code={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
  m.onBeforeCompile(code)
  capture(name,code,name==='micro')
}
for(const sex of ['male','female']){
 test('skin'+sex,shader.textureSkin,sex)
 test('fabric'+sex,shader.fabric,sex)
 test('eye'+sex,shader.eye,false,sex)
 test('cornea'+sex,shader.eye,true,sex)
}
for(const s of ['heart','muscular','skeletal','lung','artery','nervous','digestive'])test(s,shader.organMaterial,{id:s==='heart'?'FMA7274':'-',systems:[s],name:s})
test('micro',shader.microMaterial)
const field=fs.readFileSync('core/field.ts','utf8')
capture('lens',{vertexShader:field.match(/vertexShader:\s*'([^']+)'/)[1],fragmentShader:field.match(/fragmentShader:\s*\x60([^\x60]+)\x60/)[1],defines:{}})
fs.writeFileSync(process.argv[2]||'shaders.json',JSON.stringify(all))

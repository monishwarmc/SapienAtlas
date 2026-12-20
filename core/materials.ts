import * as T from 'three'
import type { Part, Sex } from './body'

// The fourth channel depends on the mesh. On the body it estimates thickness.
// On the cardiac wall it encodes proximity to the reference coronary geometry.
// All detail follows rest coordinates even during respiratory motion.
const noise = `
float atlasHash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float tissueNoise(vec3 p) {
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(atlasHash(i),atlasHash(i+vec3(1,0,0)),f.x),mix(atlasHash(i+vec3(0,1,0)),atlasHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(atlasHash(i+vec3(0,0,1)),atlasHash(i+vec3(1,0,1)),f.x),mix(atlasHash(i+vec3(0,1,1)),atlasHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float falloff(vec2 p){return exp(-dot(p,p));}
float softLight(vec3 ray, vec3 axis,float radius){
 return smoothstep(1.-radius,1.-radius*.13,dot(normalize(axis),ray));
}
`
const frag = 'varying vec3 atlasP; varying vec4 visibility;\n'
function shade(
  m: T.MeshStandardMaterial,
  code: string,
  base: string,
  finish: string,
  rough = '',
  bump = '',
) {
  m.customProgramCacheKey = () => code
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec4 atlasAO;\n' +
      frag +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n atlasP=position;visibility=atlasAO;',
      )
    s.fragmentShader =
      frag +
      noise +
      s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + base + '\n')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough + '\n')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + bump + '\n')
        .replace('#include <opaque_fragment>', finish + '\n#include <opaque_fragment>')
  }
}
const relief = `
vec3 du=normalize(dFdx(-vViewPosition)+1.e-8);
vec3 dv=normalize(dFdy(-vViewPosition)+1.e-8);
normal=normalize(normal-clamp(dFdx(relief),-.105,.105)*du-clamp(dFdy(relief),-.105,.105)*dv);
`
export function textureSkin(m: T.MeshStandardMaterial, sex: Sex) {
  const male = sex === 'male'
  m.roughness = 0.704
  if (m.normalMap) m.normalScale.multiplyScalar(0.59)
  shade(
    m,
    'dermis7-' + sex,
    `
 vec3 mp=atlasP;
 vec3 coord=mp/${male ? '1.81' : '1.68'};
 vec2 face=vec2(abs(coord.x),coord.y)*1000.;
 float facing=smoothstep(.045,.076,coord.z);
 float px=length(fwidth(mp));
 float details=1.-smoothstep(.00032,.0013,px);
 float grain=(tissueNoise(mp*1423.)-.5)*details;
 float fine=(tissueNoise(mp*367.)-.5)*(1.-smoothstep(.001,.005,px));
 float broad=tissueNoise(mp*21.)-.5;
 float flushTone=tissueNoise(mp*81.)-.5;
 float head=smoothstep(845.,856.,face.y);
 float eyebrow=falloff((face-vec2(18.,944.))/vec2(12.5,3.3))*facing;
 float eyelid=falloff((face-vec2(17.6,${male ? '935.3' : '934.2'}))/vec2(9.8,3.26))*facing;
 float cheek=falloff((face-vec2(21.,920.))/vec2(12.,10.))*facing;
 float nose=falloff((face-vec2(1.,916.))/vec2(6.,10.))*facing;
 float lips=falloff((face-vec2(1.,${male ? '893.9' : '895.1'}))/vec2(12.,4.))*facing;
 float ear=head*smoothstep(.036,.048,abs(coord.x))*(1.-smoothstep(944.,961.,face.y));
 float pore=pow(clamp(.36-grain,0.,1.),6.)*details;
 float speck=smoothstep(.257,.41,grain+.18*flushTone)*details;
 float zoomIn=1.-smoothstep(.000022,.000107,px);
 float poreField=tissueNoise(mp*4280.+2.14*grain);
 float ridged=abs(tissueNoise(mp*vec3(960.,1770.,2317.)+vec3(1.13*fine))-.5);
 float microCrease=(1.-smoothstep(.005,.054,ridged))*zoomIn;
 float speckles=tissueNoise(mp*11200.+2.*poreField)-.5;
 float relief=.14*grain+.067*fine-.24*pore+zoomIn*(.225*poreField+.13*speckles)-.19*microCrease;
 diffuseColor.rgb*=1.+zoomIn*(.34*(poreField-.5)+.152*speckles)-.21*microCrease;
 diffuseColor.rgb*=vec3(1.015,.997,.992)*(1.+.117*grain+.128*fine-.44*pore)
 +vec3(.028,.077,.105)*broad+vec3(.042,.075,.097)*flushTone;
 diffuseColor.rgb*=1.-speck*vec3(.062,.092,.112);
 diffuseColor.rgb*=1.+vec3(.006,-.115,-.085)*(cheek+.6*nose+.72*ear);
 diffuseColor.rgb*=1.-vec3(.28,.38,.36)*eyelid-vec3(.23,.25,.254)*eyebrow;
 diffuseColor.rgb*=1.+vec3(.018,-.137,-.058)*lips;
 float hairline=977.35-.004*face.x*face.x-.0000100*pow(min(face.x,45.),4.);
 float roots=smoothstep(hairline-3.5+2.*fine,hairline+1.,face.y)*facing*(1.-smoothstep(32.,37.,face.x));
 diffuseColor.rgb*=1.-roots*.61;
 ${
   male
     ? `float beard=facing*smoothstep(865.,883.,face.y)*(1.-smoothstep(897.,911.,face.y))*(1.-lips)*(.45+.55*smoothstep(7.,24.,face.x));
 diffuseColor.rgb*=mix(vec3(1.),vec3(.908,.931,.94)-vec3(.076)*smoothstep(.18,.32,grain),beard);
 `
     : ''
 }
 float palm=smoothstep(.198,.216,abs(coord.x))*smoothstep(372.,397.,face.y)*(1.-smoothstep(480.,501.,face.y))*smoothstep(.08,.52,vNormal.z);
 if (palm>.001){
  float x=face.x-${male ? '258.' : '243.'}+.39*(face.y-462.);
  float y=face.y-462.;
  float crease=exp(-pow(abs((y+6.1-.21*x+.006*x*x)*2.1),2.))*smoothstep(-15.,-7.,x)*(1.-smoothstep(13.,18.,x));
  crease+=exp(-pow(abs((y+1.6+.19*x+.012*x*x)*2.2),2.))*smoothstep(-21.,-13.,x)*(1.-smoothstep(8.,14.,x));
  crease+=exp(-pow(abs((x-5.1-.049*y*y)*2.9),2.))*smoothstep(-7.,-1.,y)*(1.-smoothstep(13.,19.,y));
  float ridges=sin(y*21.+sin(x*.72)*2.3+cos(y*.42)+.32*flushTone)*(1.-smoothstep(.00015,.00048,px));
  diffuseColor.rgb*=1.+palm*(vec3(.18,.16,.11)-vec3(.191,.265,.232)*crease+vec3(.034)*ridges);
  relief+=palm*(-.071*crease+.024*ridges);
 }
 `,
    `
 vec3 viewDirAtlas=normalize(vViewPosition);
 float ndv=max(dot(normal,viewDirAtlas),0.);
 float softEdge=pow(1.-ndv,3.);
 float wrap=clamp(.3-dot(normal,directionalLights[0].direction),0.,1.);
 float softShadow=visibility.z*(directionalLights[0].direction.x<0.?1.:.16);
 float thin=1.-visibility.w;
 vec3 occlusion=1.-vec3(.38,.472,.515)*visibility.x-vec3(.18,.23,.263)*visibility.y-vec3(.43,.51,.55)*softShadow;
 outgoingLight*=max(vec3(.28,.2,.16),occlusion);
 outgoingLight+=diffuseColor.rgb*vec3(.205,.076,.046)*wrap*(1.-.6*visibility.y);
 outgoingLight+=vec3(.039,.009,.003)*pow(thin,2.)*(.22+.7*softEdge)*(.55+ear);
 outgoingLight+=vec3(.046,.036,.033)*softEdge*(1.-visibility.x)*(.54+.46*wrap);
 `,
    `roughnessFactor=clamp(roughnessFactor-.09*nose-.082*lips-.025*cheek+.037*fine,.36,.79);`,
    relief,
  )
}
export function fabric(m: T.MeshStandardMaterial, sex: Sex) {
  m.transparent = false
  m.opacity = 1
  m.depthWrite = true
  if (m.normalMap) m.normalScale.multiplyScalar(0.62)
  shade(
    m,
    'fabric-3-' + sex,
    `
 vec3 st=atlasP/${sex === 'male' ? '1.81' : '1.68'};
 float wrinkle=tissueNoise(st*vec3(41.,120.,48.))-.5;
 float band=1.-smoothstep(.001,.0026,abs(st.y-${sex === 'male' ? '.565' : '.581'}));
 diffuseColor.rgb*=1.+.16*wrinkle-.21*band;
 float relief=.21*wrinkle+.041*band;`,
    `
 outgoingLight*=1.-.42*visibility.z-.17*visibility.x;
 outgoingLight+=vec3(.029,.039,.043)*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
 `,
    '',
    relief,
  )
}
// The highlights represent two studio light panels reflected in the anterior eye surface.
export function eye(m: T.MeshStandardMaterial, outer: boolean, sex: Sex) {
  m.roughness = outer ? 0.12 : 0.43
  if (outer) {
    m.opacity = 0.41
    m.depthWrite = false
  }
  m.customProgramCacheKey = () => 'ocular7-' + outer + sex
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 localPos;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPos=position;')
    s.fragmentShader =
      'varying vec3 localPos;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
  vec2 pt=vec2(abs(localPos.x),localPos.y)*1000./${sex === 'male' ? '1.81' : '1.68'}-vec2(17.58,${sex === 'male' ? '935.32' : '934.22'});
  float radial=length(pt);
  float shadeLid=1.-.49*smoothstep(.0,2.36,pt.y+.028*pt.x*pt.x);
  float innerRing=1.-smoothstep(2.71,3.66,radial);
  float limbus=exp(-pow(abs((radial-3.15)*3.01),2.));
  ${
    outer
      ? `
  vec3 ray=reflect(vec3(0.,0.,-1.),normal);
  vec2 halfSize=abs(ray.xy-vec2(-.255,.335));
  float window1=(1.-smoothstep(.086,.124,halfSize.x))*(1.-smoothstep(.091,.137,halfSize.y))*smoothstep(.45,.7,ray.z);
  float window2=1.-smoothstep(.015,.053,length(ray.xy-vec2(.42,.22)));
  float tear=.24*exp(-pow(abs((pt.y+1.89-.027*pt.x*pt.x)*8.),2.));
  float sparkle=pow(max(0.,dot(normal,normalize(vec3(-.29,.154,1.)))),640.);
  outgoingLight=vec3(.016,.012,.009)+vec3(.79,.88,1.)*(window1*1.2+.45*window2+.72*sparkle+tear);
  diffuseColor.a=clamp(.044+.84*window1+.51*window2+.87*sparkle+.27*tear,.04,.95);
  `
      : `
  outgoingLight*=shadeLid*(1.-.64*limbus)*mix(vec3(1.24,1.23,1.19),vec3(.76,.72,.702),innerRing);
  outgoingLight*=.52+.48*smoothstep(1.05,1.39,radial);
  `
  }
  #include <opaque_fragment>`,
      )
  }
}
export function organMaterial(m: T.MeshStandardMaterial, p: Part) {
  const k = p.systems[0]
  const organ =
    p.id === 'FMA7274'
      ? 'heart'
      : /artery|vein|aorta|vena cava|coronary sinus|pulmonary trunk/i.test(p.name)
        ? 'vessel'
        : k === 'skeletal'
          ? 'bone'
          : /lung/i.test(p.name)
            ? 'lung'
            : k === 'muscular'
              ? 'muscle'
              : k === 'nervous'
                ? 'nerve'
                : 'tissue'
  m.roughness = organ === 'bone' ? 0.61 : organ === 'muscle' ? 0.49 : 0.37
  shade(
    m,
    'organ-7-' + organ,
    `
  vec3 q=atlasP*1.78;
  float pixelSize=length(fwidth(q));
  float fineFade=1.-smoothstep(.0006,.0025,pixelSize);
  float macro=tissueNoise(q*40.)-.5;
  float mids=tissueNoise(q*169.)-.5;
  float micro=(tissueNoise(q*921.)-.5)*fineFade;
  float tone=tissueNoise(q*384.+.6*mids)-.5;
  float filaments=tissueNoise(q*vec3(88.,1120.,369.)+3.*macro+1.2*mids)-.5;
  float relief=.14*micro+.15*tone+.13*mids+.067*filaments;
  float oil=.0;
  diffuseColor.rgb*=vec3(.89,.81,.799)+vec3(.26,.35,.34)*macro+.22*mids+.13*tone+.091*micro;
  ${
    organ === 'heart'
      ? `
   float lobules=tissueNoise(q*572.+vec3(mids));
   float band=visibility.w+.11*macro+.120*mids+.103*tone+.12*(lobules-.5)-.52*visibility.x;
   float fat=smoothstep(.55,.89,band);
   float film=smoothstep(.43,.61,band);
   float fibre=sin(1700.*q.y+580.*q.x+8.*macro+11.*mids+4.*tone);
   diffuseColor.rgb*=vec3(.916,.88,.748)*(.91+.23*filaments+.064*fibre*fineFade);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.61,.34,.16)*(1.+.48*mids+.37*tone+.17*micro),.36*film);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.61,.34,.141)*(.7+.49*lobules+.19*mids+.12*micro),fat);
   relief+=.26*fat+.14*film+.24*lobules*fat+.094*fibre*fineFade;
   oil=.45+.3*fat;
  `
      : organ === 'muscle'
        ? `
   diffuseColor.rgb*=vec3(.854,.73,.66)*(1.+.58*filaments);
   float sheath=smoothstep(.42,.66,mids+.25*macro+.36*filaments);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.45,.357),.53*sheath);
   relief+=.44*filaments;
  `
        : organ === 'lung'
          ? `
   float septum=abs(tissueNoise(q*149.+.6*macro)-.5);
   float lobule=1.-smoothstep(.005,.051,septum);
   diffuseColor.rgb*=vec3(.789,.683,.686)*(1.-.225*lobule+.19*micro-.23*abs(filaments));
   relief-=.063*lobule;
  `
          : organ === 'bone'
            ? `
   diffuseColor.rgb*=vec3(.948,.927,.86)*(1.-.24*visibility.y);
  `
            : organ === 'vessel'
              ? `
   diffuseColor.rgb*=vec3(.69,.73,.77);
   oil=.45;
  `
              : ''
  }
  `,
    `
   float dotN=max(dot(normal,normalize(vViewPosition)),0.);
   vec3 spec=reflect(-normalize(vViewPosition),normal);
   float sheen=softLight(spec,vec3(-.58,.79,.87),.054)+.64*softLight(spec,vec3(.85,.28,.32),.079);
   outgoingLight+=vec3(.079,.066,.057)*sheen*(.32+oil+.13*tone);
   outgoingLight+=diffuseColor.rgb*vec3(.116,.052,.031)*(1.-dotN);
   outgoingLight*=max(vec3(.32,.255,.23),1.-visibility.x*vec3(.58,.665,.707)-visibility.y*.18);
   outgoingLight+=vec3(.052,.035,.024)*pow(1.-dotN,3.)*(1.-visibility.x);
  `,
    `roughnessFactor=clamp(roughnessFactor+.106*mids+.052*tone-.031*oil,.296,.744);`,
    relief,
  )
}

// Coordinates stay local as the field scales. Small surface features soften
// when their projected size falls below the fragment sampling interval.
export function microMaterial(m: T.MeshStandardMaterial) {
  const coord = 'varying vec3 localCell;\n'
  m.customProgramCacheKey = () => 'explorer-micro-v1'
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      coord +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localCell=position;')
    s.fragmentShader =
      coord +
      noise +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    float footprint=length(fwidth(localCell));
    float detail=1.-smoothstep(.005,.045,footprint);
    float medium=tissueNoise(8.3*localCell);
    float fine=mix(.5,tissueNoise(localCell*54.+medium*1.87),detail);
    float grain=mix(.5,tissueNoise(localCell*173.+fine*2.8),1.-smoothstep(.002,.012,footprint));
    float fold=abs(tissueNoise(31.*localCell+vec3(2.1*medium+1.1*fine))-.5);
    float crest=(1.-smoothstep(.012,.089,fold))*detail;
    float relief=.29*medium+.48*fine+.26*grain+.14*crest;
    diffuseColor.rgb*=.47+.49*medium+.325*fine+.19*grain-.087*crest;
    diffuseColor.rgb+=vec3(.022,.004,.006)*grain;
   `,
        )
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + relief)
        .replace(
          '#include <opaque_fragment>',
          `
    float scatter=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
    vec3 reflection=reflect(-normalize(vViewPosition),normal);
    float gloss=softLight(reflection,vec3(-.43,.58,.49),.04)+.43*softLight(reflection,vec3(.82,.18,.07),.089);
    outgoingLight+=vec3(.19,.116,.076)*scatter+vec3(.094,.086,.076)*gloss;
    outgoingLight*=.79+.32*medium+.1*grain;
    diffuseColor.a*=1.+.86*scatter*(1.-diffuseColor.a);
    #include <opaque_fragment>`,
        )
  }
}

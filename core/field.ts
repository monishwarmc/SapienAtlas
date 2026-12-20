import * as T from 'three'
import {microMaterial} from './materials'
import {type View, type Vec, phase, pulse} from './body'
import {byId} from './study'
import {Software} from './software'
const {sin,cos,PI,sqrt}=Math,tau=PI*2
const smooth=(a:number,b:number,x:number)=>T.MathUtils.smoothstep(x,a,b)
type Step=(t:number,u:number)=>void
type Site={id:string,index:number,p:T.Group,body:T.Mesh,outer:T.MeshStandardMaterial,alpha:number}
const palette:Record<string,number>={
  skin:0xdf8369,thick:0xf29a6d,melanin:0xb66142,oil:0xf9b659,hair:0xbe6753,touch:0xe6a070,
  cornea:0x63c5d1,fat:0xf7af49,bone:0xe7b277,cartilage:0x77bab7,glia:0x57abbc,cortex:0xe29b65,
  tendon:0xd18b74,fibro:0xde8264,cardiac:0xc94b49,muscle:0xb14c4c,smooth:0xd37478,
  gas:0xef918a,surf:0xecab6b,endo:0xd38089,podocyte:0xc68ab1,tubule:0xc88774,
  beta:0x62b8ae,immune:0x78adcd,adrenal:0xe4af6f,rbc:0xd72c35,nerve:0xefae5d,bladder:0xc198b2,
  plexus:0x9c88c2,tooth:0xf3bf88,bile:0xc49a4f,duct:0xc08965,cervix:0xe298a1,growth:0xbe7397,pineal:0x9779b9,ependymal:0x78b4d1,
  liver:0xc96c65,airway:0x74b4b8,sweat:0x81ccc7,gut:0xde966f,goblet:0x69b4b3,colon:0x69b4b3,
}
const nearby:Record<string,string[]> = {
  skin:['skin','skin','melanin','skin','skin','skin'],melanin:['skin','skin','skin','skin','skin','melanin'],
  thick:['thick','thick','touch','thick','thick','thick'],touch:['thick','thick','touch','thick'],
  cortex:['glia','cortex','glia'],gas:['gas','surf','gas','gas'],surf:['gas','gas','surf'],
  gut:['gut','goblet','gut'],goblet:['gut','gut','goblet']
}
const has=(id:string,s:string)=>s.split(' ').includes(id)
function membrane(high:boolean,round:boolean,seed:number){
  const g=new T.SphereGeometry(1,high?64:16,high?44:10),pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const l=round?1:(Math.abs(x)**3.15+Math.abs(y)**3.15+Math.abs(z)**3.15)**(-1/3.15)
    const r=l*(1+.052*sin(4*x+2*z+seed)*sin(5*y+4*z)+.027*sin(9*z-5*y+3*x)+.013*cos(11*y+13*x+7*z))
    pos.setXYZ(i,x*r,y*r,z*r)
  }
  g.computeVertexNormals()
  return g
}
function disc(detail:number){
  const curve=Array.from({length:21},(_,i)=>{
    const a=PI*i/20,x=sin(a)
    return new T.Vector2(i===20?0:x,-cos(a)*(.14+.62*x*x))
  })
  return new T.LatheGeometry(curve,detail).rotateX(PI/2)
}
// The point seeds a stable 3D neighbourhood. The active cell and its detailed
// organelles are children of that same tissue, at fixed positions and scales.
export function construct(v:View,low=false){
  const primary=v.habitat||v.sample, sample=byId(v.sample)!, id=v.sample
  let seed=3435
  for(const ch of [v.sex,v.id,v.region,primary,...(v.anchor?.pos||[]).map(n=>n.toFixed(5))].join('|'))
    seed=(31*seed+ch.charCodeAt(0))>>>0
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const jitter=(n:number)=>(rand()-.5)*2*n
  const root=new T.Group(), tissue=new T.Group(),cell=new T.Group(),inside=new T.Group()
  root.add(tissue)
  const timers:Step[]=[], sites:Site[]=[],markers:{label:string,p:T.Object3D,level:number}[]=[]
  const mats=new Map<string,T.MeshStandardMaterial>(), geos=new Set<T.BufferGeometry>()
  function mat(color:number,alpha=1,rough=.45,independent=''){
    const key=[color,alpha,rough,independent].join()
    if(!mats.has(key)){
      const m=new T.MeshStandardMaterial({color,roughness:rough,transparent:alpha<1,opacity:alpha,depthWrite:alpha>=1})
      microMaterial(m);mats.set(key,m)
    }
    return mats.get(key)!
  }
  function put(parent:T.Object3D,geo:T.BufferGeometry,m:T.Material,pos:Vec=[0,0,0],scale:Vec=[1,1,1]){
    const obj=new T.Mesh(geo,m)
    geos.add(geo);obj.position.fromArray(pos);obj.scale.fromArray(scale)
    parent.add(obj);return obj
  }
  const sphere=new T.SphereGeometry(1,low?16:28,low?11:18)
  const unit=new T.SphereGeometry(1,low?6:9,low?4:6)
  const shapes=[0,1,2,3].map(i=>membrane(false,i<2,i*3.2))
  const flatDisc=disc(low?12:22)
  function blob(g:T.Object3D,pos:Vec,scale:Vec,color:number,alpha=1){
    return put(g,sphere,mat(color,alpha),pos,scale)
  }
  function strand(g:T.Object3D,points:Vec[],r:number,c:number,alpha=1,segments=18){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    return put(g,new T.TubeGeometry(path,low?Math.max(7,Math.ceil(segments*.8)):segments,r,low?5:8),mat(c,alpha))
  }
  function batch(g:T.Object3D,n:number,color:number,generate:(i:number)=>number[],alpha=1,geo:T.BufferGeometry=unit){
    const mesh=new T.InstancedMesh(geo,mat(color,alpha),n),tmp=new T.Object3D()
    geos.add(geo)
    for(let i=0;i<n;i++){
      const [x,y,z,a,b=a,c=a,rz=0,rx=0,ry=0]=generate(i)
      tmp.position.set(x,y,z);tmp.scale.set(a,b,c);tmp.rotation.set(rx,ry,rz)
      tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix)
      mesh.setColorAt(i,new T.Color().setScalar(.67+.5*rand()))
    }
    mesh.instanceMatrix.needsUpdate=true
    g.add(mesh);return mesh
  }
  function mark(parent:T.Object3D,label:string,pos:Vec,level:number){
    const p=new T.Object3D()
    p.position.fromArray(pos);parent.add(p);markers.push({p,label,level})
  }
  const blood=primary==='rbc',muscle=has(primary,'muscle cardiac smooth nerve')
  const connective=has(primary,'fibro tendon'), branch=has(primary,'glia cortex bone')
  const flat=has(primary,'gas endo capillary cornea squamous')
  const column=has(primary,'gut goblet colon airway tubule sweat cycle gastric ependymal tooth bile duct cervix')
  const radiusX=branch?4.15:muscle?6.85:connective?4.9:blood?2.9:flat?2.55:column?1.57:2.12
  const radiusY=branch?3.85:muscle?1.36:connective?1.39:blood?2.62:flat?1.93:column?2.98:1.78
  const selected=v.cellIndex||0
  const rowMax= Math.ceil(10/radiusY),colMax=Math.ceil(11/radiusX)
  const coords:number[][]=[[0,0]]
  for(let y=-rowMax;y<=rowMax;y++)for(let x=-colMax;x<=colMax;x++)if(x||y)coords.push([x,y])
  const choice=nearby[primary]||[primary]
  for(const [ix,iy] of coords){
    const i=sites.length,focused=i===selected
    const kind=i?choice[Math.abs(ix*3+iy*5+Math.round(rand()*3))%choice.length]:primary
    const p=new T.Group()
    const stagger=iy%2===0||column?0:.46
    const x=(ix+stagger)*radiusX+jitter(.09*radiusX),y=iy*radiusY+jitter(.1*radiusY)
    const z=sin(x*.46+y*.17)*.38+cos(y*.73)*.24+jitter(branch||blood?.98:.18)-.042*(x*x+y*y)
    p.position.set(i?x:0,i?y:0,i?z:0)
    p.rotation.set(jitter(.16),jitter(.2),jitter(muscle?.046:column?.09:.27))
    if(!i)p.rotation.set(.02,.03,0)
    if(blood)p.rotation.set(.37+jitter(.71),jitter(.84),jitter(PI))
    tissue.add(p)
    const rgb=palette[kind]||0xd48784
    const soft=has(kind,'oil fat rbc immune ovary egg sperm glia cortex bone cartilage melanin touch podocyte surf beta adrenal')
    const w=branch?.82:muscle?3.48:connective?2.27:column?.79:flat?1.32:1.1
    const h=branch?.77:muscle?.64:connective?.39:column?1.43:flat?.93:.94
    const d=branch?.71:muscle?.61:connective?.35:flat?.34:column?.76:.9
    const alpha=kind==='rbc'?1:kind==='fat'?.39:branch?.68:.64
    const outer=mat(rgb,alpha,kind==='rbc'?.27:.39,focused?'selected':String(i%5))
    const variant=Math.floor(rand()*2)
    const shell=kind==='rbc'?(focused?disc(56):flatDisc):focused?membrane(true,soft,variant*3.2):shapes[(soft?0:2)+variant]
    const body=put(p,shell,outer,[0,0,0],[w,h,d])
    body.userData.index=i
    if(!blood){
      const npos:Vec=kind==='fat'?[.84,.13,.26]:column?[.05,-.49,.06]:kind==='muscle'?[-.78,.37,.2]:[0,0,.03]
      const ns:Vec=kind==='fat'?[.115,.32,.185]:kind==='immune'?[.79,.74,.71]:
        connective||muscle?[.58,.216,.22]:flat?[.46,.37,.215]:[.415,.387,.373]
      if(!focused) put(p,shapes[0],mat(branch?0x644469:0x733e61),npos,ns)
      if(kind==='fat')put(p,shapes[1],mat(0xfbb747,.86,.24),[0,0,0],[.91,.825,.8])
      if(has(kind,'oil adrenal'))batch(p,12,0xffcd70,()=>[jitter(.61),jitter(.49),jitter(.41),.105+.167*rand()],.88)
      if(has(kind,'surf goblet colon beta sweat'))
        batch(p,19,kind==='beta'?0xf3d77e:0x8be2d3,()=>[jitter(.48),h*.55+jitter(.26),jitter(.37),.05+.09*rand()],.84)
      if(column&&has(kind,'gut airway tubule ependymal')){
        const cilia=kind==='airway'||kind==='ependymal'
        const fringe=batch(p,low?17:44,cilia?0x90ddc6:0xffc178,()=>[jitter(.69),h+.11,jitter(.44),.026,cilia?.38:.19,.026,jitter(.15)])
        if(cilia)timers.push(t=>{fringe.rotation.z=.075*sin(t*7+x*2.1)})
      }
      if(kind==='tooth'){
        strand(p,[[0,1.21,.35],[.06,1.89,.49],[-.15,2.56,.76],[.1,3.16,.68]],.081,0xfccc86)
      }
      if(kind==='growth'||kind==='cervix'){
        batch(p,32,kind==='growth'?0xf5bf85:0xb5eee6,()=>[jitter(.47),h*.51+jitter(.3),jitter(.42),.045+rand()*.076],.87)
      }
      if(branch||kind==='melanin'){
        const neuron=kind==='cortex'
        const count=kind==='bone'?11:kind==='melanin'?6:7
        for(let j=0;j<count;j++){
          const angle=neuron&&j===0?PI/2:tau*j/count+jitter(.18)
          const len=(kind==='melanin'?1.82:neuron&&!j?3.65:2.56)+jitter(.4)
          const ray=(r:number,off=0):Vec=>[r*cos(angle+off),r*sin(angle+off),.17+.29*sin(j+1.7*r)]
          const r=kind==='bone'?.025:kind==='melanin'?.048:neuron&&!j?.127:.068
          strand(p,[ray(.42),ray(.91,.05),ray(len*.62,-.087),ray(len,.14)],r,rgb,.96,15)
          if(!low||focused||branch)strand(p,[ray(len*.62,-.087),ray(len*.78,-.24),ray(len*.92,-.36)],r*.56,rgb,.96,8)
        }
      }
      if(muscle&&primary!=='smooth'){
        if(primary==='nerve')put(p,new T.CylinderGeometry(.195,.195,7.12,12).rotateZ(PI/2),mat(0xffb65c),[0,0,0])
        else{
          batch(p,22,0xf3b5a0,j=>[-3.15+j*.3,0,0,.019,.635,.616],.5)
          if(primary==='cardiac')strand(p,[[2.3,0,0],[2.96,.6,-.02],[3.63,1.14,0]],.33,rgb,.84)
        }
      }
      if(focused){
        cell.userData.npos=npos;cell.userData.ns=ns;cell.userData.dim=[w,h,d]
      }
    }
    sites.push({id:kind,index:i,p,body,outer,alpha})
    if(blood){
      // Follow one disc while plasma and other cells travel along the lumen.
      const radius=i?2.05+3.52*sqrt(rand()):0,angle=i*2.399963+rand()*.52
      const off=rand(), rate=18+rand()*11
      const roll=jitter(.27)
      timers.push(t=>{
        const z=i?-9+10.65*sin(t*tau/rate+off*tau):0
        const spin=t*.15+angle
        p.position.set(radius*cos(angle)+.16*sin(spin),radius*sin(angle)+.17*cos(spin),z)
        p.scale.setScalar(.995)
        p.rotation.z=roll*t+angle
        p.rotation.x=.49*sin(spin)+.35
      })
    }
    if(muscle||primary==='bladder')timers.push((t,u)=>{
      const q=primary==='cardiac'?pulse(t):primary==='nerve'?0:.5-.5*cos(u*tau)
      p.scale.set(1-.115*q,1+.091*q,1+.042*q)
    })
  }
  const active=sites[selected]||sites[0]
  if(primary==='cortex'||primary==='glia'){
    // A pulse follows a branching projection, with the selected soma held fixed.
    for(let j=0;j<6;j++){
      const theta=j*tau/6+.21
      const branch=new T.CatmullRomCurve3(Array.from({length:14},(_,k)=>new T.Vector3(
        k*.41*cos(theta)+.17*sin(k*1.3),k*.42*sin(theta)+.23*cos(k),.39+.22*sin(k*.8))))
      put(active.p,new T.TubeGeometry(branch,45,.031,6),mat(0xf0bb79,.91))
      const bead=blob(active.p,[0,0,0],[.07,.066,.063],0xffdc72)
      timers.push(t=>bead.position.copy(branch.getPoint((phase(t,3.2)+j*.251)%1)))
    }
  }
  active.p.add(cell);cell.add(inside)
  const dims=(cell.userData.dim||[1,1,.8]) as Vec
  const nuc=(cell.userData.npos||[0,0,0]) as Vec,ns=(cell.userData.ns||[.4,.37,.37]) as Vec
  const axis=has(primary,'muscle cardiac nerve')?-.21:connective?.22:-.06
  tissue.rotation.z=axis+jitter(.075)
  if(!blood){
    batch(tissue,low?85:175,branch?0x447d8b:palette[primary]||0x9f595c,()=>{
      const x=jitter(16),y=jitter(13),z=-2.55-rand()*4-.034*(x*x+y*y)
      return [x,y,z,.86+rand(),.49+rand(),.63+rand()*.5,jitter(.8)]
    },.87,shapes[0])
  }
  const surround=has(primary,'cortex glia nerve cornea cartilage bone')?0x0b2932:blood?0x460e1b:0x401927
  if(blood){
    const wall=new T.CylinderGeometry(7.6,7.6,85,80,60,true).rotateX(PI/2)
    const p=wall.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,x)
      const r=1+.026*sin(a*14+sin(z*.65))+.012*cos(2*z+9*a)+.008*sin(33*a+z)
      p.setXYZ(i,x*r+.4*sin(z*.21),y*r+.24*cos(z*.4),z)
    }
    wall.computeVertexNormals()
    const wm=mat(0x993446,1,.31,'vessel wall');wm.side=T.DoubleSide
    put(tissue,wall,wm,[0,0,-5])
    batch(tissue,135,0xbe4452,i=>{
      const a=i*2.399963;return [7.35*cos(a),7.35*sin(a),jitter(24),.19,.46,1.42,a]
    },.73)
  }
  const strands=connective?66:branch?9:blood?0:primary==='hair'?29:has(primary,'skin thick melanin touch')?0:12
  for(let i=0;i<strands;i++){
    const j=(i-strands/2)*24/strands
    const pts=Array.from({length:15},(_,k):Vec=>{
      const x=(k-7)*1.92
      if(primary==='hair')return [j*.084-2.68+.17*sin(x*.29),x,-.11+jitter(.14)]
      return [x,j+.32*sin(x*.73+i*.129)+jitter(.09),-1.15-.031*x*x+jitter(.33)]
    })
    strand(tissue,pts,primary==='hair'?.096:connective?.094:.053, primary==='hair'?0x502b23:branch?0x698ea3:i%2?0xf7a27c:0xce7966,.68,41)
  }
  if(has(primary,'gas surf capillary endo liver podocyte plexus')){
    for(let i=0;i<3;i++){
      const path=new T.CatmullRomCurve3(Array.from({length:14},(_,j)=>new T.Vector3((j-7)*2,1.1+(i-1)*3.5+.65*sin(j+i),-.83-.21*cos(j))))
      put(tissue,new T.TubeGeometry(path,54,.46,11),mat(0xc54150,.39))
      for(let j=0;j<9;j++){
        const r=put(tissue,flatDisc,mat(0xdb3440),[0,0,0],[.31,.31,.31])
        timers.push(t=>{r.position.copy(path.getPoint((phase(t,14)+j/9)%1));r.rotation.y=t*.6+j})
      }
    }
  }
  if(primary==='hair')mark(tissue,'Hair shaft',[-2.24,2.3,.25],2)
  if(primary==='nerve')mark(tissue,'Node of Ranvier',[3.44,0,.7],2)
  if(primary==='cardiac')mark(tissue,'Intercalated disc',[3.36,.1,.6],2)
  if(connective)mark(tissue,'Collagen fibres',[-2.4,1.7,-1],2)
  if(has(primary,'gas surf podocyte'))mark(tissue,'Capillary',[2.65,1.65,-.4],2)
  if(primary==='liver')mark(tissue,'Sinusoid',[-2.7,1.1,-.26],2)
  mark(active.p,sample.cell,[0,dims[1]*.53,dims[2]*.86],2)
  const otherSite=sites.filter(a=>a.id!==id).sort((a,b)=>a.p.position.distanceToSquared(active.p.position)-b.p.position.distanceToSquared(active.p.position))[0]
  if(otherSite)mark(otherSite.p,byId(otherSite.id)!.cell,[0,0,.69],2)
  const motes=batch(root,low?250:750,branch?0x83e9f2:0xffcb8c,()=>[jitter(13),jitter(10),jitter(7),.005+.022*rand()],.56)
  timers.push((t)=>{motes.position.set(.22*sin(t*.41),.27*cos(t*.53),.25*sin(t*.57))})

  let organSpan=.92
  const organ=sample.org
  const nucleus=organ==='Nucleus'?inside:new T.Group()
  if(!blood){
    if(nucleus!==inside)cell.add(nucleus)
    nucleus.position.fromArray(nuc)
    nucleus.scale.fromArray(ns)
    const envelope=mat(0x985b9c,.68,.3,'nuclear envelope')
    const nucleusMesh=put(nucleus,membrane(true,true,9),envelope)
    batch(nucleus,low?100:270,0xd192c6,()=>{
      const r=Math.pow(rand(),.333)*.89,a=tau*rand(),b=Math.acos(jitter(1))
      return [r*cos(a)*sin(b),r*sin(a)*sin(b),r*cos(b),.009+.019*rand()]
    },.7)
    const nucleolus=blob(nucleus,[.15,.13,.38],[.285,.27,.26],0x622657)
    blob(nucleus,[.06,.2,.59],[.094,.084,.068],0xe2a8c9,.73)
    batch(nucleus,low?48:140,0xe1a6cb,(i)=>{
      const y=1-2*i/(low?48:140),a=i*2.39996,r=sqrt(1-y*y)
      return [r*cos(a),y,r*sin(a),.031]
    },.9)
    if(nucleus===inside){
      for(let i=0;i<14;i++){
        const a=i*.54
        strand(inside,Array.from({length:28},(_,j):Vec=>{
          const u=j*.24
          return [(.41+.37*sin(3*u+i))*cos(u+a),(.5+.28*cos(5*u+i))*sin(u+a),.32*sin(u*3+i)+.16*cos(a)]
        }),.009+i%3*.004,i%2?0xe392c1:0x9664b9,.91,115)
      }
      mark(nucleus,'Nucleolus',[.22,.12,.66],4)
      mark(nucleus,'Nuclear envelope',[-.76,.51,.46],4)
      organSpan=Math.max(...ns)*2.88
    }
    timers.push((t)=>{nucleolus.scale.y=.269+.009*sin(t*1.6)})
    nucleusMesh.name='Nuclear envelope'
    mark(cell,'Nucleus',[nuc[0]-.12,nuc[1],nuc[2]+ns[2]],3)
    if(id==='fat')mark(cell,'Lipid droplet',[-.47,.25,.67],3)
    if(id==='oil')mark(cell,'Lipid droplets',[-.49,.31,.45],3)
    if(id==='bone')mark(cell,'Cell process',[.98,.18,.22],3)
    if(id==='tooth')mark(cell,'Odontoblast process',[0,1.52,.49],3)
    if(id==='touch'){
      strand(cell,[[-2,-1.48,0],[-.88,-1,0],[0,-.87,.3],[.38,-.63,.41]],.098,0xe3ba63)
      mark(cell,'Sensory ending',[.24,-.71,.41],3)
    }
    if(id==='podocyte'){
      for(let i=0;i<14;i++){
        const x=-.93+i*.14
        strand(cell,[[x*.8,-.38,.24],[x,-.82,.25],[x+.051,-1,.51],[x+.066,-1.06,.79]],.057,i%2?0xc386ab:0xf8b587)
      }
      mark(cell,'Foot processes',[-.68,-1,.65],3)
    }
    if(id==='melanin'){
      const pigment=batch(cell,85,0x693722,()=>[jitter(.77),jitter(.66),jitter(.43),.024,.045,.026,jitter(PI)])
      timers.push((t)=>{pigment.rotation.z=sin(t*.3)*.12})
      mark(cell,'Melanosomes',[.56,.39,.44],3)
    }
    if(id==='muscle'||id==='cardiac'){
      batch(cell,low?13:31,0xd97969,i=>[0,jitter(.43),jitter(.33),3.32,.042,.049],.8)
      const calcium=batch(cell,74,0xffdb81,()=>[jitter(2.4),jitter(.26),.31+jitter(.09),.023])
      timers.push((t,u)=>{calcium.position.y=.18*(id==='cardiac'?pulse(t):sin(tau*u))})
      mark(cell,'Myofibrils',[1.1,.26,.39],3)
    }
    if(id==='nerve'){
      const axon=put(cell,new T.CylinderGeometry(.16,.16,6.91,16).rotateZ(PI/2),mat(0xd6ae6b,.42))
      mark(axon,'Axon',[1.1,.16,.15],3)
    }
    if(id==='gas')mark(cell,'Thin cytoplasm',[.87,.22,.26],3)
    if(has(id,'surf sweat beta colon goblet cervix growth duct bile plexus')){
      const pack=batch(cell,35,0xffdc9b,()=>[jitter(.29),jitter(.16),jitter(.29),.036+.033*rand()])
      timers.push((t,u)=>{pack.position.y=dims[1]*(.25+.99*smooth(.23,.84,u));pack.scale.setScalar(1-smooth(.8,1,u))})
      mark(cell,'Secretory granules',[.45,dims[1]*.64,.38],3)
    }
    if(id!=='fat'){
      const s=has(id,'skin thick cornea hair squamous')
      const n=low?180:420
      batch(cell,n,0xfbc692,()=>{
        const a=rand()*tau,r=.42+.52*rand()
        return [r*dims[0]*cos(a),r*dims[1]*sin(a),jitter(.43*dims[2]),.008+rand()*.015]
      },.88)
      const count=s?24:9
      for(let k=0;k<count;k++){
        const a=k*tau/count
        strand(cell,Array.from({length:25},(_,j):Vec=>{
          const t=j*.13+a,r=.58+.29*k/count+.076*sin(4*t+a*5)
          return [dims[0]*r*cos(t),dims[1]*r*sin(t),.36*dims[2]*cos(t*2+k)]
        }),s?.011:.007,s?0xe9ad7e:0xec986f,.7,36)
      }
      if(s)mark(cell,'Filaments',[-dims[0]*.67,dims[1]*.47,.31],3)
    }
    const mc:Vec=muscle?[.53,.21,.28]:flat?[.66,.16,.14]:[dims[0]*.54,dims[1]*.29,dims[2]*.42]
    if(id!=='fat'){
      const n=has(id,'gastric cardiac tubule')?19:7
      batch(cell,n,0xff9b5a,i=>{
        const a=i*tau/n+.9
        return [.72*dims[0]*cos(a),.69*dims[1]*sin(a),jitter(.38*dims[2]),.13,.052,.062,a+PI*.5]
      },.88,sphere)
    }
    if(organ==='Mitochondrion'){
      inside.position.fromArray(mc); inside.rotation.z=.32
      const shell=mat(0xf38b43,.48,.24,'mitochondrial coat')
      put(inside,shapes[0],shell,[0,0,0],[.223,.102,.108])
      blob(inside,[0,0,-.028],[.21,.093,.074],0x913548,.49)
      for(let j=0;j<5;j++){
        strand(inside,Array.from({length:48},(_,k):Vec=>{
          const a=(k/47-.5)*2
          return [.193*a,.068*Math.tanh(sin(k*.99+.19*j)*2)*sqrt(1-a*a),.017*j-.029+.007*cos(k)]
        }),.0078,0xffad59,.91,99)
      }
      batch(inside,84,0xffda8d,()=>[jitter(.157),jitter(.058),jitter(.054),.0032])
      organSpan=.54
      mark(inside,'Cristae',[.05,.046,.044],4)
      mark(inside,'Outer membrane',[-.135,-.076,.015],4)
    }else if(organ==='Motile cilium'){
      inside.position.set(.1,1.41,.62)
      for(let i=0;i<10;i++)for(let j=0;j<2;j++){
        const a=i*tau/9,r=i===9?0:.118,x=r*cos(a)+.019*j,z=r*sin(a)
        strand(inside,[[x,-.25,z],[x+.016,.025,z],[x+.1,.29,z]],.0083,i===9?0xffc88a:0x80e2d3)
      }
      timers.push((t)=>{inside.rotation.z=.18*sin(7*t)})
      mark(inside,'Microtubule doublet',[.16,.15,.02],4);organSpan=.74
    }else if(organ==='Lamellar body'){
      inside.position.set(.49,.37,.41)
      for(let i=1;i<12;i++) put(inside,new T.TorusGeometry(.016*i,.0055,7,42),mat(i%2?0x65e3d1:0xffcf76),[0,0,.004*i])
      mark(inside,'Surfactant layers',[.1,.075,.04],4);organSpan=.49
    }else if(organ!=='Nucleus'){
      inside.position.fromArray(mc)
      for(let i=0;i<7;i++){
        const h=i*.031-.1
        strand(inside,[[-.21,h,.006],[-.126,h-.032,.008],[.015,h,.015],[.16,h-.018,.006],[.203,h+.013,.013]],.013,i%2?0xdc9491:0x94b9cc)
      }
      if(organ==='Rough ER'){
        batch(inside,72,0xffce76,()=>[jitter(.196),jitter(.11),.033,.006])
        mark(inside,'Ribosomes',[.14,.1,.036],4)
      }
      mark(inside,organ,[-.098,-.06,.035],4);organSpan=.59
    }
    if(organ!=='Nucleus') mark(inside,organ,[0,0,.054],3)
  }else{
    mark(active.p,'Biconcave disc',[.67,.21,.39],3)
    const carriers=batch(cell,low?80:245,0xff8059,()=>{
      const a=rand()*tau,r=rand()*.84
      return [r*cos(a),r*sin(a),jitter(.121),.014+rand()*.02]
    },.84)
    timers.push(t=>{carriers.rotation.z=t*.045})
  }
  const dust=batch(root,low?70:250,0xf5c794,()=>[jitter(3),jitter(2.7),jitter(1.65),rand()*.008],.73)
  timers.push(t=>{dust.rotation.z=.05*t})
  function dispose(){
    root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
    for(const g of [...geos,sphere,unit,flatDisc,...shapes])g.dispose()
    mats.forEach(m=>m.dispose())
  }
  return {root,tissue,cell,inside,sample,sites,active,timers,markers,mats,organSpan,surround,dispose}
}

// Two projection scales share the canvas. Only the optical handoff at the
// surface uses compositing. All deeper travel is a perspective camera dolly.
export function microscope(canvas:HTMLCanvasElement, renderer:T.WebGLRenderer|Software){
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.021,85)
  const warm=new T.DirectionalLight(0xffd8ab,2.28),back=new T.DirectionalLight(0x83eaff,3.6)
  const bounce=new T.DirectionalLight(0xff806e,.78)
  warm.position.set(-3,4,3);back.position.set(3,2,-3);bounce.position.set(-2,-3,2)
  sc.add(warm,back,bounce,new T.HemisphereLight(0xffeeff,0xc87865,.81))
  const dt=new T.DepthTexture(1,1)
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:dt})
  const uniforms={field:{value:target.texture},depthMap:{value:dt},stepSize:{value:new T.Vector2()},focus:{value:5},mixIn:{value:0},aperture:{value:1}}
  const film=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D field,depthMap;
      uniform vec2 stepSize;
      uniform float focus,mixIn,aperture;
      void main(){
        float dp=texture2D(depthMap,st).r;
        float z=(85.*.021)/(85.-dp*(85.-.021));
        vec2 c=st-.5;
        float radius=dot(c,c);
        float blur=clamp(abs(z-focus)/max(focus,.05)*3.3-.33,0.,1.);
        float defocus=aperture*(.15+blur*3.35+radius*3.);
        vec3 raw=texture2D(field,st).rgb;
        vec3 acc=raw*1.8;
        vec2 v=vec2(.19,.0);
        for(int i=0;i<10;i++){
          v=mat2(-.73736,.67549,-.67549,-.73736)*v;
          vec3 f=texture2D(field,st+stepSize*defocus*v*sqrt(float(i)+.5)*1.73).rgb;
          acc+=f+.13*max(f-.57,vec3(0.));
        }
        vec3 col=acc/11.8;
        col+=max(vec3(0.),raw-col)*.16;
        col=col*(1.22+.07*mixIn)/(1.+.31*col);
        col*=1.-smoothstep(.02,.50,radius)*.65;
        col+=vec3(.003,.005,.009);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
        gl_FragColor=vec4(col+grain*.008,mixIn);
        #include <colorspace_fragment>
      }`})
  const comp=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),film)
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
  quad.frustumCulled=false;comp.add(quad)
  let field:ReturnType<typeof construct>|undefined,key='',lastSpace=''
  const labels:HTMLSpanElement[]=[],aim=new T.Vector3(),goal=new T.Vector3(),q=new T.Vector3(),u=new T.Vector3()
  const ray=new T.Raycaster()
  let frameHeight=10
  function clear(){
    labels.splice(0).forEach(e=>e.remove())
    if(field){sc.remove(field.root);field.dispose();field=undefined}
  }
  function draw(v:View,t:number,mag:number,anchor:T.Vector3,normal:T.Vector3,show:boolean,delta:number,reduced:boolean,graphics:string){
    if(!v.sample||mag<.003){
      if(field)clear()
      key='';lastSpace=''
      return
    }
    if(mag<.21){labels.forEach(el=>el.hidden=true); return}
    const space=[v.habitat||v.sample,v.region,v.id,v.sex,v.anchor?.pos].join()
    const k=[space,v.sample,v.cellIndex,graphics].join()
    const low=renderer instanceof Software||graphics==='Eco'
    if(k!==key||!field){
      clear();field=construct(v,low);key=k
      sc.add(field.root)
      sc.background=new T.Color(field.surround)
      sc.fog=new T.Fog(field.surround,0,32)
      for(const mark of field.markers){
        const el=document.createElement('span')
        el.className='fieldTag';el.textContent=mark.label;el.hidden=true
        canvas.parentElement!.appendChild(el);labels.push(el)
      }
    }
    const {sites,active,timers,markers,inside,organSpan,sample}=field
    for(const act of timers)act(t,phase(t,sample.seconds))
    field.root.updateMatrixWorld(true)
    const aspect=canvas.clientWidth/canvas.clientHeight
    const entry=smooth(.24,.81,mag),cellular=smooth(1,2,mag),internal=smooth(2,3,mag)
    const [yaw,pitch]=v.orbit||[0,0], [panX,panY]=v.pan||[0,0]
    const spanAtCell=has(v.sample,'cardiac muscle nerve')?5.6:has(v.sample,'cortex glia bone')?4.8:3.87
    const dest=mag<=2 ? spanAtCell*Math.pow(12.8/spanAtCell,2-mag)
      : spanAtCell*Math.pow(organSpan/spanAtCell,mag-2)
    frameHeight=dest*Math.max(1,.88/aspect)
    const d=frameHeight/(2*Math.tan(cam.fov*PI/360))
    goal.setFromMatrixPosition(active.p.matrixWorld).lerp(q.setFromMatrixPosition(inside.matrixWorld),internal)
    if(space!==lastSpace||reduced||aim.distanceToSquared(goal)<1.e-8) aim.copy(goal)
    else aim.lerp(goal,1-Math.exp(-delta*8.8))
    lastSpace=space
    canvas.dataset.travelling=aim.distanceToSquared(goal)>1e-8?'yes':'no'
    const ax=.19*(1-cellular)+.045+pitch-normal.y*(1-entry)*.22
    const ay=-yaw+.115*(1-cellular)+normal.x*(1-entry)*.26
    const dir=u.set(sin(ay)*cos(ax),sin(ax),cos(ay)*cos(ax))
    cam.position.copy(aim).addScaledVector(dir,d)
    cam.lookAt(aim)
    cam.aspect=aspect
    // Leave the anatomy visible above the transport controls on a small display.
    const lift=Math.min(.094,59/canvas.clientHeight)
    cam.setViewOffset(canvas.clientWidth,canvas.clientHeight,
      canvas.clientHeight*(panX-(1-entry)*anchor.x*aspect*.5),
      canvas.clientHeight*(lift+panY+(1-entry)*anchor.y*.5),canvas.clientWidth,canvas.clientHeight)
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    ;(sc.fog as T.Fog).near=Math.max(.05,d-frameHeight*.24)
    ;(sc.fog as T.Fog).far=d+Math.max(.92,frameHeight*.87)
    for(const a of sites){
      const vq=q.setFromMatrixPosition(a.p.matrixWorld).sub(aim)
      const proj=vq.dot(dir)
      const dist=sqrt(Math.max(0,vq.lengthSq()-proj*proj))
      a.p.visible=a===active||!(proj>.41&&dist<Math.min(1.94,.3+.42*frameHeight)&&Math.abs(yaw)+Math.abs(pitch)>.62)
      if(a!==active&&mag>1.8&&dist>frameHeight*(1+aspect)*.91+3.7)a.p.visible=false
      a.outer.opacity=a===active&&a.id!=='rbc'?a.alpha*(1-.68*smooth(1.12,2.15,mag))*(1-.96*internal):a.alpha
      a.body.visible=a.outer.opacity>.018
    }
    const ne=inside.getObjectByName('Nuclear envelope') as T.Mesh|undefined
    if(ne)(ne.material as T.Material).opacity=.71-.49*internal
    const stage=mag<1.58?2:mag<2.57?3:4
    canvas.dataset.cell=active.id;canvas.dataset.site=String(active.index)
    if(renderer instanceof Software){
      renderer.focus=d
      renderer.render(sc,cam,entry)
    } else{
      const scale=graphics==='Eco'?.8:1
      const w=Math.round(canvas.width*scale),h=Math.round(canvas.height*scale)
      if(target.width!==w||target.height!==h) target.setSize(w,h)
      renderer.setRenderTarget(target);renderer.render(sc,cam);renderer.setRenderTarget(null)
      uniforms.mixIn.value=entry;uniforms.focus.value=d
      uniforms.stepSize.value.set(1/w,1/h)
      uniforms.aperture.value=low?.49:1
      renderer.autoClear=false;renderer.render(comp,ortho);renderer.autoClear=true
    }
    const used:{x:number,y:number}[]=[]
    markers.forEach(({p,level},i)=>{
      const el=labels[i]
      el.hidden=!show||level!==stage||entry<.93
      if(el.hidden)return
      p.getWorldPosition(q).project(cam)
      const x=(q.x+1)*.5*canvas.clientWidth,y=(1-q.y)*.5*canvas.clientHeight
      if(Math.abs(q.x)>.89||Math.abs(q.z)>1||y<84||y>canvas.clientHeight-165||used.some(b=>Math.abs(x-b.x)<150&&Math.abs(y-b.y)<35)){el.hidden=true;return}
      used.push({x,y})
      el.style.left=x+'px';el.style.top=y+'px'
      el.classList.toggle('rightTag',q.x<0)
    })
  }
  function pick(x:number,y:number){
    if(!field)return
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-2*(y-r.top)/r.height),cam)
    const hit=ray.intersectObjects(field.sites.filter(s=>s.p.visible).map(s=>s.body),false)[0]
    if(hit)return field.sites[hit.object.userData.index]
  }
  function pan(v:View,dx:number,dy:number){
    const [x,y]=v.pan||[0,0],clamp=T.MathUtils.clamp
    v.pan=[clamp(x-dx/canvas.clientHeight,-1.15,1.15),clamp(y-dy/canvas.clientHeight,-1.15,1.15)]
  }
  return {draw,pick,pan,clear:()=>{clear();quad.geometry.dispose();film.dispose();target.dispose()}}
}

import * as T from 'three'

// A software rasterizer for browsers without WebGL. It consumes the same Three.js
// triangles, skin maps, morph targets, section planes and camera as the GPU path.
export class Software {
  ctx: CanvasRenderingContext2D
  out: HTMLCanvasElement
  layer: CanvasRenderingContext2D
  px=1
  w=0
  h=0
  image!:ImageData
  z!:Float32Array
  table = new WeakMap<T.Texture,ImageData>()
  buf=new Float32Array(0)
  light='Cinema'
  focus=0
  pattern = new Float32Array(512*512)
  bokeh=document.createElement('canvas')
  blur=this.bokeh.getContext('2d')!
  constructorPattern(){
    let seed=123477
    const rnd=()=> ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5
    for(let z=0;z<6;z++){
      const step=1<<z,w=512/step,noise=Float32Array.from({length:w*w},()=>rnd())
      for(let y=0;y<512;y++)for(let x=0;x<512;x++){
        const i=x>>z,j=y>>z,a=(i+1)%w,b=(j+1)%w,u=x/step-i,v=y/step-j
        const q=(noise[j*w+i]*(1-u)+noise[j*w+a]*u)*(1-v)+(noise[b*w+i]*(1-u)+noise[b*w+a]*u)*v
        this.pattern[y*512+x]+=q*(z===0?.095:z===2?.13:.082)
      }
    }
  }
  constructor(public canvas:HTMLCanvasElement){
    this.ctx=canvas.getContext('2d',{alpha:true})!
    this.out=document.createElement('canvas')
    this.layer=this.out.getContext('2d')!
    this.constructorPattern();canvas.dataset.renderer='software'
  }
  setPixelRatio(r:number){this.px=r}
  setSize(w:number,h:number,_css=false){
    this.w=this.canvas.width=this.out.width=Math.max(1,Math.round(w*this.px))
    this.h=this.canvas.height=this.out.height=Math.max(1,Math.round(h*this.px))
    this.bokeh.width=this.w;this.bokeh.height=this.h;this.z=new Float32Array(this.w*this.h)
    this.image=this.layer.createImageData(this.w,this.h)
  }
  clear(){this.ctx.clearRect(0,0,this.w,this.h)}
  dispose(){this.out.width=this.out.height=1;this.table=new WeakMap()}
  read(map:T.Texture){
    let im=this.table.get(map)
    if(!im){
      const img=map.image as HTMLImageElement
      const c=document.createElement('canvas')
      c.width=Math.min(img.width,3072); c.height=Math.min(img.height,3072)
      const ctx=c.getContext('2d',{willReadFrequently:true})!
      ctx.drawImage(img,0,0,c.width,c.height)
      im=ctx.getImageData(0,0,c.width,c.height)
      this.table.set(map,im)
    }
    return im
  }
  render(scene:T.Scene,camera:T.Camera,opacity=1){
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    const micro=!!(camera as T.PerspectiveCamera).isPerspectiveCamera
    const pattern=this.pattern
    const w=this.w,h=this.h, pixels=this.image.data,depth=this.z
    depth.fill(Infinity)
    const bg=scene.background as T.Color|null
    if(bg?.isColor) {
      const c=bg.clone().convertLinearToSRGB()
      new Uint32Array(pixels.buffer).fill((255<<24)|(Math.floor(c.b*255)<<16)|(Math.floor(c.g*255)<<8)|Math.floor(c.r*255))
    } else pixels.fill(0)
    const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const frustum=new T.Frustum().setFromProjectionMatrix(vp)
    const mv=new T.Matrix4(),mm=new T.Matrix4(),normal=new T.Matrix3(),projection=new T.Matrix4()
    const draws:T.Mesh[]=[],edges:T.LineSegments[]=[]
    scene.traverseVisible(o=>{
      if(o instanceof T.LineSegments){edges.push(o);return}
      if(!(o instanceof T.Mesh)||!o.material||o.material.opacity<.01 || (o.frustumCulled&&!frustum.intersectsObject(o))) return
      o.userData.d=-o.matrixWorld.elements[12]*camera.matrixWorldInverse.elements[2]-o.matrixWorld.elements[13]*camera.matrixWorldInverse.elements[6]-o.matrixWorld.elements[14]*camera.matrixWorldInverse.elements[10]
      draws.push(o)
    })
    draws.sort((a,b)=>Number((a.material as T.Material).transparent)-Number((b.material as T.Material).transparent)||a.renderOrder-b.renderOrder||b.userData.d-a.userData.d)
    const tmpColor=new T.Color()
    for(const o of draws){
      const m=o.material as T.MeshStandardMaterial,geo=o.geometry
      if(!m.color)continue
      const {position:pos,normal:n,atlasAO:ao,uv,color:vc}=geo.attributes
      const count=pos.count, ind=geo.index?.array, size=ind?.length||count
      const image=m.map?this.read(m.map):null, tex=image?.data, tw=image?.width||0,th=image?.height||0
      const part=o.userData.part, skin=o.name==='Skin',eye=o.name==='Eyes', shine=o.name==='Cornea',hair=/Hair|Brows|Lashes|Strands/.test(o.name)
      const plane=m.clippingPlanes?.[0]
      const morph=geo.morphAttributes.position
      const morph1=morph?.[0]?.array, morph2=morph?.[1]?.array
      const inhale=o.morphTargetInfluences?.[0]||0,blink=o.morphTargetInfluences?.[1]||0
      if(this.buf.length<count*10)this.buf=new Float32Array(count*10)
      const buf=this.buf
      const verts=pos.array,norms=n?.array, uvs=uv?.array,vis=ao?.array, vcc=vc?.array
      const instance=o instanceof T.InstancedMesh?o:undefined
      const soft=this.light==='Soft',side=this.light==='Side',film=this.light==='Cinema'
      const lr=side?.84:film?-.72:-.51,ly=film?.46:.56,lz=side?.24:film?.52:.65
      for(let ii=0;ii<(instance?.count||1);ii++){
        if(instance){
          instance.getMatrixAt(ii,mm)
          mm.premultiply(o.matrixWorld)
        }else mm.copy(o.matrixWorld)
        tmpColor.copy(m.color)
        if(instance?.instanceColor){
          const a=instance.instanceColor.array
          tmpColor.r*=a[ii*3];tmpColor.g*=a[ii*3+1];tmpColor.b*=a[ii*3+2]
        }
        tmpColor.convertLinearToSRGB()
        const R=tmpColor.r,G=tmpColor.g,B=tmpColor.b
        const M=mm.elements
        mv.multiplyMatrices(camera.matrixWorldInverse,mm)
        const P=projection.multiplyMatrices(camera.projectionMatrix,mv).elements
        const N=normal.getNormalMatrix(mv).elements
        for(let i=0,j=0,k=0;i<count;i++,j+=3,k+=10){
          let x=verts[j],y=verts[j+1],z=verts[j+2]
          if(morph1){x+=morph1[j]*inhale;y+=morph1[j+1]*inhale;z+=morph1[j+2]*inhale}
          if(morph2&&blink){x+=morph2[j]*blink;y+=morph2[j+1]*blink;z+=morph2[j+2]*blink}
          const wt=micro?(P[3]*x+P[7]*y+P[11]*z+P[15]):1
          buf[k]=(.5+.5*(P[0]*x+P[4]*y+P[8]*z+P[12])/wt)*w
          buf[k+1]=(.5-.5*(P[1]*x+P[5]*y+P[9]*z+P[13])/wt)*h
          buf[k+2]=micro?wt:P[2]*x+P[6]*y+P[10]*z+P[14]
          if(plane){
            const v=plane.normal
            buf[k+8]=v.x*(M[0]*x+M[4]*y+M[8]*z+M[12])+v.y*(M[1]*x+M[5]*y+M[9]*z+M[13])+v.z*(M[2]*x+M[6]*y+M[10]*z+M[14])+plane.constant
          }
          if(tex){buf[k+6]=uvs[i*2]*(tw-1);buf[k+7]=uvs[i*2+1]*(th-1)}
          else if(micro||part){
            const freq=micro?167:3148
            buf[k+6]=(x+z*.48)*freq;buf[k+7]=(y-z*.91)*freq
          }
          const nx=norms?norms[j]:0,ny=norms?norms[j+1]:0,nz=norms?norms[j+2]:1
          let a=N[0]*nx+N[3]*ny+N[6]*nz,b=N[1]*nx+N[4]*ny+N[7]*nz,c=N[2]*nx+N[5]*ny+N[8]*nz
          const inv=(m.side===2&&c<0?-1:1)/Math.sqrt(a*a+b*b+c*c+1e-9)
          a*=inv;b*=inv;c*=inv
          const lit=Math.max(0,lr*a+ly*b+lz*c)
          const edge=Math.max(0,.89*a+.31*b-(film?.16:.37)*c)
          const rim=edge*edge*edge*(skin?1.58:1)
          const oc=vis?Math.max(.45,1-(vis[i*4]*.29+vis[i*4+1]*.16+vis[i*4+2]*(film?.33:.2))/255):1
          const spec=Math.max(0,-.365*a+.273*b+.891*c)
          const hl=(shine?1.8:micro?.34:skin?.083:part?.21:.05)*Math.pow(spec,shine?180:32)
          const v=oc*((soft?.68:film?.43:.56)+(soft?.44:.59)*lit+.14*Math.max(0,c))
          const fat=part?.id==='FMA7274'&&vis?Math.max(0,(vis[i*4+3]-151)/104):0
          const fog=micro?Math.max(.19,Math.min(1,1-(wt-this.focus-1)*.075)):1
          const scatter=micro?.54*Math.pow(1-Math.abs(c),2.1):0
          const eyelight=shine?Math.pow(Math.max(0,-.19*a+.185*b+.964*c),205)+.55*Math.pow(Math.max(0,.178*a+.083*b+.98*c),436):0
          const r=v*(film?1.065:1),g=v*(.9+.109*lit),bl=v*(.99-.063*lit)
          buf[k+3]=((vcc?R*Math.sqrt(vc.getX(i)):R)*r+.28*rim+hl+scatter+fat*.22)*fog
          buf[k+4]=((vcc?G*Math.sqrt(vc.getY(i)):G)*g+.48*rim+hl+scatter*.68+fat*.31)*fog
          buf[k+5]=((vcc?B*Math.sqrt(vc.getZ(i)):B)*bl+.59*rim+hl+scatter*.44+fat*.14)*fog
          buf[k+9]=shine?Math.min(1,.036+eyelight*1.6):micro?Math.min(1,m.opacity+scatter*m.opacity*(1-m.opacity)*1.77):m.opacity
        }
        for(let t=0;t<size;t+=3){
          const a=(ind?ind[t]:t)*10,b=(ind?ind[t+1]:t+1)*10,c=(ind?ind[t+2]:t+2)*10
          const ax=buf[a],ay=buf[a+1],bx=buf[b],by=buf[b+1],cx=buf[c],cy=buf[c+1]
          const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
          if((area>=0&&m.side===0)||Math.abs(area)<.0005|| (micro&&(buf[a+2]<.02||buf[b+2]<.02||buf[c+2]<.02)))continue
          const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5))
          const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5))
          if(x1<x0||y1<y0)continue
          const du=(cy-ay)/area,dv=(ay-by)/area,eu=(ax-cx)/area,ev=(bx-ax)/area
          for(let y=y0;y<=y1;y++){
            let u=du*(x0+.5-ax)+eu*(y+.5-ay),v=dv*(x0+.5-ax)+ev*(y+.5-ay)
            for(let x=x0,xp=y*w+x;x<=x1;x++,u+=du,v+=dv,xp++){
              const f=1-u-v
              if(u<-.000001||v<-.000001||f<-.000001)continue
              const z=buf[a+2]*f+buf[b+2]*u+buf[c+2]*v
              if(z>=depth[xp]||(plane&&buf[a+8]*f+buf[b+8]*u+buf[c+8]*v<0))continue
              const j=xp*4
              let r=buf[a+3]*f+buf[b+3]*u+buf[c+3]*v,g=buf[a+4]*f+buf[b+4]*u+buf[c+4]*v,bl=buf[a+5]*f+buf[b+5]*u+buf[c+5]*v
              let al=shine||micro?buf[a+9]*f+buf[b+9]*u+buf[c+9]*v:m.opacity
              if(tex){
                const tx=buf[a+6]*f+buf[b+6]*u+buf[c+6]*v,ty=buf[a+7]*f+buf[b+7]*u+buf[c+7]*v
                const it=(Math.max(0,Math.min(tw-1,tx+.5)|0)+tw*(Math.max(0,Math.min(th-1,ty+.5)|0)))*4
                if(hair){al*=tex[it+3]/255;if(al<Math.max(.02,m.alphaTest))continue}
                r*=tex[it];g*=tex[it+1];bl*=tex[it+2]
                if(skin){
                  const detail=pattern[((Math.floor(ty*4)&511)<<9)+(Math.floor(tx*4)&511)]
                  const shade=1+detail*.22
                  r*=shade;g*=shade;bl*=shade
                }
                if(eye){r*=1.16;g*=1.14;bl*=1.12}
              }else if(micro||part){
                const tx=buf[a+6]*f+buf[b+6]*u+buf[c+6]*v,ty=buf[a+7]*f+buf[b+7]*u+buf[c+7]*v
                const detail=pattern[((Math.floor(ty)&511)<<9)+(Math.floor(tx)&511)]
                const q=1+(micro?1.22:.95)*detail
                r*=q*253;g*=q*248;bl*=q*255
              }else{r*=255;g*=255;bl*=255}
              if(shine){r=213;g=235;bl=255}
              const noise=(((Math.imul(xp,2654435761)>>>23)/512)-.5)*(part?16:micro?12:skin?7:4)
              if(m.depthWrite)depth[xp]=z
              const old=pixels[j+3]*(1-al)/255,alpha=old+al,fac=al/(alpha+1.e-6)
              pixels[j]=pixels[j]*(1-fac)+(r+noise)*fac
              pixels[j+1]=pixels[j+1]*(1-fac)+(g+noise)*fac
              pixels[j+2]=pixels[j+2]*(1-fac)+(bl+noise)*fac
              pixels[j+3]=255*alpha
            }
          }
        }
      }
    }
    this.layer.putImageData(this.image,0,0)
    for(const o of edges){
      const p=projection.multiplyMatrices(vp,o.matrixWorld).elements,mat=o.material as T.LineBasicMaterial
      const a=o.geometry.attributes.position
      if(!a)continue
      this.layer.beginPath()
      for(let j=0;j<Math.min(a.count,o.geometry.drawRange.count);j++){
        const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
        const u=w*(.5+.5*(p[0]*x+p[4]*y+p[8]*z+p[12])),v=h*(.5-.5*(p[1]*x+p[5]*y+p[9]*z+p[13]))
        if(j%2)this.layer.lineTo(u,v);else this.layer.moveTo(u,v)
      }
      this.layer.lineWidth=.8;this.layer.strokeStyle=mat.color.getStyle();this.layer.globalAlpha=mat.opacity;this.layer.stroke();this.layer.globalAlpha=1
    }
    if(!micro||opacity>=1)this.clear()
    this.ctx.globalAlpha=opacity
    // Blur beyond a shallow focal field. Composite in the scratch buffer so the
    // surface-to-tissue handoff uses exactly the same opacity at every pixel.
    if(micro&&w*h>100000){
      const blur=this.blur
      blur.clearRect(0,0,w,h)
      blur.filter='blur('+Math.max(2,h*.006)+'px)'
      blur.drawImage(this.out,-3,-3,w+6,h+6)
      blur.filter='none'
      const x=w*.5,y=h*.43
      const feather=blur.createRadialGradient(x,y,.145*Math.min(w,h),x,y,.56*Math.min(w,h))
      feather.addColorStop(0,'rgba(0,0,0,0)')
      feather.addColorStop(.48,'rgba(0,0,0,.24)')
      feather.addColorStop(1,'rgba(0,0,0,.91)')
      blur.globalCompositeOperation='destination-in'
      blur.fillStyle=feather;blur.fillRect(0,0,w,h)
      blur.globalCompositeOperation='source-over'
      this.layer.drawImage(this.bokeh,0,0)
    }
    this.ctx.drawImage(this.out,0,0)
    this.ctx.globalAlpha=1
  }
}

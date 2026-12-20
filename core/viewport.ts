import { fineHairs } from './fineHairs'
import { microscope } from './field'
import {Software} from './software'
import { sections, include } from './section'
import { textureSkin, fabric, eye, organMaterial } from './materials'
import { hairline } from './fibres'
import { sectionAxis } from './body'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { asset } from './files'
import {
  type Settings,
  type View,
  type Sex,
  type Anchor,
  type Vec,
  parts,
  index,
  identify,
  center,
  matches,
  chooseColor,
  inhale,
  pulse,
  blink,
} from './body'
type Callbacks = {
  select: (a: Anchor, auto?: boolean) => void
  choose: (id:string,cellIndex:number, dive:boolean) => void
  under: (a:Anchor,ids:string[])=>void
  load: (s: string) => void
  move: (dz: number) => void
  update: (t: number) => void
}
export function mount(
  canvas: HTMLCanvasElement,
  tag: HTMLElement,
  cb: Callbacks,
  read: () => { view: View; pref: Settings; t: number; play: boolean },
) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
  const render = context ? new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}) : new Software(canvas)
  if(render instanceof T.WebGLRenderer){
    render.localClippingEnabled=true
    canvas.dataset.renderer='webgl2'
  }
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.005, 10),
    scene = new T.Scene()
  const section = sections(scene)
  const lens = microscope(canvas, render)
  const hairs = fineHairs(scene)
  const point = new T.Vector3(),
    dir = new T.Vector3(),
    look = new T.Vector3(0, 0.5, 0.025)
  let smoothSpan = 1.14,
    mag = 0,
    prevNow = 0,
    prior: View | undefined,
    frames = 0,
    started = 0

  const sky = new T.HemisphereLight(0xfffaff, 0xffe6dc, 1.29)
  const key = new T.DirectionalLight(0xfff3e8, 2.25),
    fill = new T.DirectionalLight(0xd5eaff, 0.95),
    rim = new T.DirectionalLight(0xdcefff, 2.5)
  key.position.set(-3, 5, 4)
  fill.position.set(3, 1, 2)
  rim.position.set(2, 3, -4)
  scene.add(sky, key, fill, rim)
  const models = new Map<Sex, T.Group>(),
    anatomy = new T.Group(),
    loaded = new Map<string, T.Mesh>(),
    pending = new Set<string>()
  const plane = new T.Plane(),
    ray = new T.Raycaster(),
    dirs = new T.Vector3(),
    target = new T.Vector3(),
    offset = new T.Vector3()
  const temp = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  let disposed = false,
    drawKey = '',
    width = 0,
    height = 0,
    px = 0,
    raf = 0,
    last = 0,
    lastTime = 0,
    wait = 'initial',
    error = false
  let partsBuffer: ArrayBuffer | undefined
  let reliefBuffer: ArrayBuffer | undefined
  const offsets = new Map<string, number>()
  let countBytes = 0
  for (const part of parts) {
    offsets.set(part.id, countBytes)
    countBytes += part.vertices * 4
  }
  const gl = context!,
    dbg = gl?.getExtension('WEBGL_debug_renderer_info')
  const software = !gl || !!(dbg && /swiftshader|llvmpipe/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)))
  const lite =
    !!document.getElementById('packed-atlas.bin') ||
    read().pref.graphics === 'Eco' ||
    (read().pref.graphics !== 'High' && (software || window.innerWidth < 900))
  canvas.dataset.quality = lite && !document.getElementById('portable-high') ? 'lite' : 'full'
  let frame = '',
    fence: WebGLSync | null = null

  const ghost = new T.Group()
  const ghostMat = new T.MeshBasicMaterial({
    color: 0x94c6dc,
    transparent: true,
    opacity: 0.079,
    depthWrite: false,
  })
  scene.add(anatomy, ghost)
  const release = (obj: T.Object3D) => {
    obj.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        for (const m of [o.material].flat()) {
          for (const v of Object.values(m)) if (v instanceof T.Texture) v.dispose()
          m.dispose()
        }
      }
    })
  }
  function announce() {
    const msg = error ? 'Could not load the model' : pending.size ? 'Preparing 3D view…' : ''
    if (wait !== msg && !disposed) {
      wait = msg
      cb.load(msg)
    }
  }
  async function load(name: Sex | 'atlas') {
    if (error || pending.has(name) || (name === 'atlas' ? partsBuffer : models.has(name))) return
    pending.add(name)
    announce()
    try {
      if (name === 'atlas') {
        ;[partsBuffer, reliefBuffer] = await Promise.all([pendingAtlas??=asset('atlas.bin'), asset('relief.bin')])
        if (reliefBuffer.byteLength !== countBytes) throw new Error('Relief data do not match the atlas')
      } else {
        const stem = name + (lite ? '-lite' : '')
        const [parsed, visibility, guide] = await Promise.all([
          asset(stem + '.glb').then((bytes) => new GLTFLoader().parseAsync(bytes, '')),
          asset(stem + '-light.bin'),
          asset(stem + '-fibres.bin'),
        ])
        const model = parsed.scene
        let off = 0
        for (const id of ['Skin', 'Fabric']) {
          const geo = (model.getObjectByName(id) as T.Mesh).geometry
          const len = geo.getAttribute('position').count * 4
          geo.setAttribute(
            'atlasAO',
            new T.BufferAttribute(new Uint8Array(visibility, off, len), 4, true),
          )
          off += len
        }
        if (off !== visibility.byteLength) throw Error('Light map size does not match model')
        model.add(hairline(guide))
        if (disposed) {
          release(model)
          return
        }
        model.scale.setScalar(1 / (name === 'male' ? 1.81 : 1.68))
        model.visible = false
        model.traverse((o) => {
          if (!(o instanceof T.Mesh)) return
          const mat = o.material as T.MeshStandardMaterial
          if (mat.map) mat.map.anisotropy = 8
          if (o.name === 'Skin') textureSkin(mat, name)
          if (o.name === 'Fabric') fabric(mat, name)
          if (o.name === 'Cornea' || o.name === 'Eyes') eye(mat, o.name === 'Cornea', name)
          if (o.name === 'Brows') mat.opacity = 0.94
          if (o.name === 'Lashes') mat.opacity = name === 'male' ? 0.43 : 0.62
          if (o.name === 'Hair') {
            mat.alphaTest = 0.32
            mat.roughness = 0.73
          }
          o.userData.sex = name
        })
        scene.add(model)
        models.set(name, model)
        const outline = new T.Group()
        outline.name = name
        outline.scale.copy(model.scale)
        for (const n of ['Skin', 'Fabric']) {
          const m = model.getObjectByName(n) as T.Mesh
          const g = new T.Mesh(m.geometry, ghostMat)
          g.renderOrder = 4
          outline.add(g)
        }
        outline.visible = false
        ghost.add(outline)
      }
    } catch (e) {
      console.error(e)
      error = true
    } finally {
      pending.delete(name)
      drawKey = ''
      announce()
    }
  }
  function prepare(v: View, pref: Settings) {
    const anatomyOn = v.sys !== 'surface'
    load(v.sex)
    if (v.compare && !anatomyOn) load(v.sex === 'male' ? 'female' : 'male')
    if (anatomyOn) load('atlas')
    anatomy.visible = anatomyOn
    ghost.visible =
      anatomyOn &&
      v.context &&
      !v.isolated &&
      v.cut === 'off' &&
      !(v.sys === 'heart' && v.cam.span < 0.29)
    for (const o of ghost.children) o.visible = o.name === v.sex
    for (const [sex, g] of models) g.visible = !anatomyOn && (sex === v.sex || v.compare)
    key.position.set(
      pref.light === 'Side' ? 4 : -3,
      pref.light === 'Soft' ? 2 : 5,
      pref.light === 'Side' ? 1 : 4,
    )
    fill.position.x = pref.light === 'Side' ? -3 : 3
    rim.intensity = pref.light === 'Side' ? 1.7 : 1.56
    fill.intensity = pref.light === 'Soft' ? 1 : 0.68
    key.intensity = pref.light === 'Soft' ? 1.53 : 2.07
    sky.intensity = pref.light === 'Side' ? 0.94 : pref.light === 'Soft' ? 1.84 : 1.19
    if (render instanceof Software) render.light=pref.light
    if (pref.light==='Cinema') {
      key.color.set(0xffe2c7); key.position.set(-4.2,3.8,3.7); key.intensity=3.15
      rim.color.set(0xb1e3ff); rim.position.set(3.2,2.3,-3.6);rim.intensity=4.65
      fill.color.set(0xaccfff); fill.intensity=.39; sky.intensity=.61
    } else {
      key.color.set(0xfff3e8);rim.color.set(0xdcefff);fill.color.set(0xd5eaff)
    }
    if (!anatomyOn || !partsBuffer || !reliefBuffer) return
    const selected = index.get(v.id)
    const axis = sectionAxis(v.cut)
    plane.normal.set(0, 0, 0).setComponent(axis, -(v.side || 1))
    plane.constant =
      ((selected && !v.zone ? center(selected)[axis] : v.cam.focus[axis]) + v.depth) * (v.side || 1)
    for (const item of parts) {
      const show =
        (v.isolated
          ? item.id === v.id
          : v.zone
            ? include(item, v)
            : matches(item, v.sex, v.sys) || v.id === item.id) && !v.hide.includes(item.id)
      let obj = loaded.get(item.id)
      if (!show) {
        if (obj) obj.visible = false
        continue
      }
      if (!obj) {
        const count = item.vertices * 3,
          V = new Uint16Array(partsBuffer, item.start, count),
          I = new Uint16Array(partsBuffer, item.start + 2 * count, item.faces * 3)
        const g = new T.BufferGeometry(),
          P = new Float32Array(count),
          mid = center(item)
        for (let i = 0; i < count; i++) P[i] = item.size[i % 3] * (V[i] / 65535 - 0.5)
        g.setAttribute('position', new T.BufferAttribute(P, 3))
        g.setIndex(new T.BufferAttribute(I, 1))
        g.computeVertexNormals()
        const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.69, metalness: 0 })
        g.setAttribute(
          'atlasAO',
          new T.BufferAttribute(
            new Uint8Array(reliefBuffer, offsets.get(item.id)!, item.vertices * 4),
            4,
            true,
          ),
        )
        organMaterial(m, item)
        obj = new T.Mesh(g, m)
        obj.position.fromArray(mid)
        obj.name = item.id
        obj.userData = { part: item, mid }
        loaded.set(item.id, obj)
        anatomy.add(obj)
      }
      obj.visible = true
      const m = obj.material as T.MeshStandardMaterial
      m.color.set(chooseColor(item))
      m.emissive.set(item.id === v.id && !v.isolated ? 0x432309 : 0x000000)
      m.opacity = v.opacity * (v.id && v.id !== item.id && !v.isolated ? 0.43 : 1)
      m.transparent = m.opacity < 0.99
      m.depthWrite = !m.transparent
      m.clippingPlanes = v.cut === 'off' ? null : [plane]
      if (m.userData.clipped !== (v.cut !== 'off')) {
        m.needsUpdate = true
        m.userData.clipped = v.cut !== 'off'
      }
    }
  }
  function pose(t: number, v: View) {
    const r = inhale(t),
      q = pulse(t),
      eye = blink(t)
    for (const [sex, g] of models) {
      if (!g.visible) continue
      g.position.copy(offset).multiplyScalar(v.compare ? (sex === 'male' ? -1 : 1) * 0.321 : 0)
      for (const o of g.children)
        if (o instanceof T.Mesh) {
          if (o.morphTargetInfluences) {
            o.morphTargetInfluences[0] = r
            o.morphTargetInfluences[1] = eye
          }
          if (o.name === 'Eyes' || o.name === 'Cornea')
            o.position.x = 0.00038 * Math.sin(2.4 * t + 0.85 * Math.sin(4.3 * t))
        }
    }
    if (!anatomy.visible) return
    for (const o of ghost.children)
      if (o.visible)
        for (const g of o.children)
          if (g instanceof T.Mesh && g.morphTargetInfluences) g.morphTargetInfluences[0] = r
    for (const o of anatomy.children)
      if (o.visible) {
        const { mid, part: p } = o.userData
        if (!p.move) {
          if (p.systems[0] === 'vascular' && /artery|aorta/i.test(p.name))
            o.scale.set(1 + 0.012 * q, 1, 1 + 0.012 * q)
          if (/jejunum|duodenum|ileum|esophagus/i.test(p.name))
            o.scale.x = 1 + 0.012 * Math.sin(t * 0.8 + mid[1] * 200)
          continue
        }
        o.position.fromArray(mid)
        if (p.move === 'heart') {
          const valve = /valve/i.test(p.name)
          o.scale.set(1 - 0.084 * q, 1 - 0.06 * q, 1 - 0.082 * q)

          const heart = center(index.get('FMA7274')!)
          o.position.x = heart[0] + (mid[0] - heart[0]) * o.scale.x
          o.position.y = heart[1] + (mid[1] - heart[1]) * o.scale.y + 0.002 * q
          o.position.z = heart[2] + (mid[2] - heart[2]) * o.scale.z
          if (valve) o.rotation.z = (1 - q) * 0.48
        } else if (p.move === 'lung') {
          o.position.y -= 0.0035 * r
          o.position.z += 0.0016 * r
          o.scale.set(1 + 0.035 * r, 1 + 0.056 * r, 1 + 0.052 * r)
        } else if (p.move === 'dia') {
          o.position.y -= 0.008 * r
          o.scale.y = 1 - 0.063 * r
        } else if (p.move === 'rib') {
          o.position.z += 0.003 * r
          o.position.y += 0.0022 * r
          o.scale.x = 1 + 0.02 * r
        }
      }
  }
  function cameraUpdate(v: View, w: number, h: number) {
    const { yaw, pitch, focus, span } = v.cam
    const bh = Math.max(span, (span * (v.compare && v.sys === 'surface' ? 1.34 : 0.595)) / (w / h))
    const bw = (bh * w) / h
    camera.left = -bw / 2
    camera.right = bw / 2
    camera.top = bh / 2
    camera.bottom = -bh / 2
    camera.updateProjectionMatrix()
    dirs.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    target.fromArray(focus)
    camera.position.copy(target).addScaledVector(dirs, 2.5)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    offset.set(Math.cos(yaw), 0, -Math.sin(yaw))
    canvas.dataset.span = String(bh)
    const ruler = canvas.parentElement?.querySelector('.ruler')
    if (ruler) {
      const metres = (bh * (v.sex === 'male' ? 1.81 : 1.68) * 100) / h
      const label =
        '≈ ' +
        (read().pref.units === 'Metric'
          ? metres < 0.1
            ? Math.round(metres * 1000) + ' mm'
            : Math.round(metres * 100) + ' cm'
          : (metres * 39.37).toFixed(1) + ' in')
      if (ruler.textContent !== label) ruler.textContent = label
    }
  }
  function surfacePoint(anchor: Anchor) {
    const node = (loaded.get(anchor.mesh) || models.get(anchor.sex)?.getObjectByName(anchor.mesh)) as
      T.Mesh | undefined
    if (!node || !anchor.tri.length || anchor.quality !== canvas.dataset.quality)
      return temp.fromArray(anchor.pos)
    const { tri, b: weight } = anchor
    node.getVertexPosition(tri[0], a)
    node.getVertexPosition(tri[1], b)
    node.getVertexPosition(tri[2], c)
    temp
      .set(0, 0, 0)
      .addScaledVector(a, weight[0])
      .addScaledVector(b, weight[1])
      .addScaledVector(c, weight[2])
    return node.localToWorld(temp)
  }
  function marker(v: View, pref: Settings) {
    if (
      !pref.labels ||
      v.hide.includes(v.id) ||
      v.level >= 2 ||
      (!v.id && !v.anchor) ||
      (v.isolated && !v.anchor) ||
      (!v.anchor?.tri.length && !!v.region && v.cam.span < 0.225)
    ) {
      tag.hidden = true
      return
    }
    if (v.anchor) surfacePoint(v.anchor)
    else if (v.id && loaded.has(v.id)) temp.copy(loaded.get(v.id)!.position)
    else {
      tag.hidden = true
      return
    }
    temp.project(camera)
    tag.hidden = Math.abs(temp.x) > 0.99 || Math.abs(temp.y) > 0.99
    tag.style.left = canvas.offsetLeft + canvas.clientWidth * (0.5 + 0.5 * temp.x) + 'px'
    tag.style.top = canvas.offsetTop + canvas.clientHeight * (0.5 - 0.5 * temp.y) + 'px'
    tag.classList.toggle('leftward', temp.x > 0.1)
  }
  function tick(now: number) {
    if (disposed) return
    raf = requestAnimationFrame(tick)
    const { view: v, pref, play } = read()
    if (fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return
      gl.deleteSync(fence)
      fence = null
    }
    if (now - last < (!gl ? 45 : pref.graphics === 'Eco' ? 46 : 14)) return
    if (play && !pref.reduced && last) cb.update(Math.min(0.5, (now - last) / 1000) * pref.speed)
    last = now
    const t = read().t
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const travelling=Math.abs((v.level>=2 ? v.mag||1:0)-mag)>.033 || active.size>0
    const ratio = !gl && travelling && pref.graphics!=='High' ? Math.min(.75,Math.sqrt(204000/(w*h))) : !gl ? Math.min(pref.graphics==='High'?1.35:pref.graphics==='Eco'?.66:1,Math.sqrt((pref.graphics==='High'?1350000:800000)/(w*h))) :
      pref.graphics === 'Eco'
        ? 0.76
        : software && pref.graphics !== 'High'
          ? 0.92
          : Math.min(devicePixelRatio, pref.graphics === 'High' ? 2 : 1.45)
    if (!w || !h) return
    if (width !== w || height !== h || ratio !== px) {
      width = w
      height = h
      px = ratio
      render.setPixelRatio(px)
      render.setSize(w, h, false)
      drawKey = ''
    }
    if (pref.auto && play && !pref.reduced && v.level < 2) v.cam.yaw += (t - lastTime) * 0.23
    lastTime = t
    const k = [
      v.sex,
      v.compare,
      v.sys,
      v.id,
      v.isolated,
      v.hide.join(','),
      v.context,
      v.cut,
      v.zone,
      v.layers?.join(),
      v.side,
      v.zone ? v.cam.focus.join() : '',
      v.opacity,
      v.depth,
      pref.light,
    ].join('|')
    if (drawKey !== k) {
      drawKey = k
      prepare(v, pref)
      frame = ''
    }
    const dt = Math.min(gl?.13:.23, (now - prevNow) * 0.001)
    prevNow = now
    const blend = pref.reduced ? 1 : 1 - Math.exp(-dt * (mag>0 ? 6.9 : 9.3))
    const goal = v.level >= 2 ? v.mag || 1 : 0
    if (goal > 0) prior = v
    const advancing = Math.abs(goal-mag)
    const rate=goal>mag ? (mag<.78 ? 1.25 : 1.72) : 2.6
    mag += pref.reduced ? goal-mag : Math.sign(goal-mag)*Math.min(dt*rate,advancing*(1-Math.exp(-dt*9.8)))
    if (Math.abs(goal - mag) < 0.003) mag = goal
    if (!mag) prior = undefined
    const fieldView = prior || v
    const fkey = JSON.stringify([
      k,
      v.cam,
      v.anchor,
      t,
      pref.labels,
      pref.units,
      v.level,
      mag,
      v.orbit,
      v.sample,v.cellIndex,v.habitat,v.pan,width,height,px,
      look.toArray(),
      smoothSpan,
    ])
    if (frame === fkey && !(mag>.21&&canvas.dataset.travelling==='yes')) return
    frame = fkey
    pose(t, v)
    if (fieldView.anchor) point.copy(surfacePoint(fieldView.anchor))
    else if (fieldView.id && loaded.has(fieldView.id)) point.copy(loaded.get(fieldView.id)!.position)
    else point.fromArray(fieldView.cam.focus)
    // The anchor is the centre of projection throughout the inward flight.
    // Continue through the last few millimetres before the tissue fills the lens.
    const entry=fieldView.entrySpan || .052
    const toward=T.MathUtils.smoothstep(mag,0,.39)
    const span=T.MathUtils.lerp(v.cam.span,entry*Math.exp(-Math.min(.9,mag)*5.35),toward)
    smoothSpan = Math.exp(Math.log(smoothSpan) + (Math.log(span) - Math.log(smoothSpan)) * blend)
    if (Math.abs(smoothSpan - span) < 0.00002) smoothSpan = span
    target.fromArray(v.cam.focus)
    if (mag>0)target.lerp(point,T.MathUtils.smoothstep(mag,0,.26))
    look.lerp(target,blend)
    if (mag>.25) look.lerp(point,T.MathUtils.smoothstep(mag,.25,.43))
    if (look.distanceToSquared(target) < 0.0000000001) look.copy(target)
    cameraUpdate({ ...v, cam: { ...v.cam, focus: look.toArray() as Vec, span: smoothSpan } }, w, h)
    section(anatomy, plane, k, v)
    hairs(models.get(v.sex), v.anchor, smoothSpan, mag)
    if (mag < .82) render.render(scene, camera)
    dir.fromArray(fieldView.anchor?.normal || [0, 0, 1]).transformDirection(camera.matrixWorldInverse)
    lens.draw(fieldView, t, mag, point.project(camera), dir, pref.labels, dt, pref.reduced, pref.graphics)
    if (!started) started = now
    if (now - started > 900) {
      canvas.dataset.fps = ((1000 * frames) / (now - started)).toFixed(1)
      frames = 0
      started = now
    }
    frames++
    canvas.dataset.mag = mag.toFixed(3)
    canvas.dataset.sample = fieldView.sample
    canvas.dataset.rendered = String(now)
    if (software && gl) {
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    }
    marker(v, pref)
  }
  function pick(x: number, y: number, auto = false) {
    if (read().view.level >= 2) {
      if (mag<.79 || mag>2.48) return
      const target=lens.pick(x,y)
      if(target && (!auto || mag<1.38))cb.choose(target.id,target.index,!auto)
      return
    }
    if (mag > 0.2) return
    const { view: v } = read(),
      r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2((2 * (x - r.left)) / r.width - 1, 1 - (2 * (y - r.top)) / r.height),
      camera,
    )
    const objs: T.Object3D[] = []
    if (v.sys === 'surface') {
      for (const g of models.values()) if (g.visible) objs.push(...g.children)
    } else for (const o of anatomy.children) if (o.visible) objs.push(o)
    const hit = ray
      .intersectObjects(objs, false)
      .find((it) => v.sys === 'surface' || v.cut === 'off' || plane.distanceToPoint(it.point) >= 0)
    if (!hit || !hit.face) return
    const obj = hit.object as T.Mesh,
      { face } = hit,
      tri = [face.a, face.b, face.c],
      sex = obj.userData.sex || v.sex
    obj.getVertexPosition(face.a, a)
    obj.getVertexPosition(face.b, b)
    obj.getVertexPosition(face.c, c)
    const p = obj.worldToLocal(hit.point.clone())
    T.Triangle.getBarycoord(p, a, b, c, temp)
    const pos = (
      v.sys === 'surface' ? p.multiplyScalar(obj.parent!.scale.x) : hit.point
    ).toArray() as Vec
    const hitAnchor: Anchor= {
        normal: face.normal.clone().transformDirection(obj.matrixWorld).toArray() as Vec,
        sex,
        quality: canvas.dataset.quality,
        mesh: obj.name,
        pos,
        b: temp.toArray() as Vec,
        tri,
        region: v.sys === 'surface' ? identify(pos, obj.name, face.normal.z) : obj.userData.part.name,
      }
    cb.select(hitAnchor,auto)
    if(!auto && v.sys==='surface') traceUnder(hitAnchor,ray.ray.direction.clone())
  }
  // Resolve the actual ray against the source triangles, not a hard-coded organ
  // based on the height of a click. Bounding boxes discard unrelated meshes.
  let pendingAtlas:Promise<ArrayBuffer>|undefined
  async function traceUnder(anchor:Anchor,direction:T.Vector3) {
    try{
      const data=partsBuffer || await (pendingAtlas??=asset('atlas.bin'))
      if(disposed || read().view.anchor!==anchor)return
      const probe=new T.Ray(new T.Vector3(...anchor.pos).addScaledVector(direction,-.007),direction)
      const box=new T.Box3(),hit=new T.Vector3()
      const results:{id:string,d:number,sys:string}[]=[]
      for(const p of parts){
        if(p.sex && p.sex!==anchor.sex) continue
        box.min.fromArray(p.lo);box.max.copy(box.min).add(temp.fromArray(p.size))
        if(!probe.intersectsBox(box))continue
        const V=new Uint16Array(data,p.start,p.vertices*3),I=new Uint16Array(data,p.start+p.vertices*6,p.faces*3)
        const vert=(q:T.Vector3,i:number)=>q.set(p.lo[0]+p.size[0]*V[i*3]/65535,p.lo[1]+p.size[1]*V[i*3+1]/65535,p.lo[2]+p.size[2]*V[i*3+2]/65535)
        let closest=Infinity
        for(let i=0;i<I.length;i+=3){
          if(probe.intersectTriangle(vert(a,I[i]),vert(b,I[i+1]),vert(c,I[i+2]),false,hit)) closest=Math.min(closest,probe.origin.distanceTo(hit))
        }
        if(closest<Infinity)results.push({id:p.id,d:closest,sys:p.systems[0]})
      }
      const seen=new Set<string>()
      cb.under(anchor,results.sort((a,b)=>a.d-b.d).filter(p=>{if(seen.has(p.sys))return false;seen.add(p.sys);return true}).slice(0,6).map(x=>x.id))
    }catch{ /* The surface remains usable if the optional internal atlas is unavailable. */ }
  }
  let previousWheel = -Infinity, cursorX = 0,cursorY=0
  const active = new Map<number, [number, number]>()
  let dragged = 0
  const pair = () => {
    const [f, g] = [...active.values()]
    return f && g ? Math.hypot(f[0] - g[0], f[1] - g[1]) : 0
  }
  function down(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId)
    active.set(e.pointerId, [e.clientX, e.clientY])
    if (active.size === 2) {
      const [p, q] = [...active.values()]
      pick((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, true)
    }
    dragged = active.size > 1 ? 50 : 0
  }
  function move(e: PointerEvent) {
    const old = active.get(e.pointerId)
    if (!old) return
    const { view: v, pref } = read(),
      d = pair(),
      dx = e.clientX - old[0],
      dy = e.clientY - old[1]
    active.set(e.pointerId, [e.clientX, e.clientY])
    dragged += Math.abs(dx) + Math.abs(dy)
    if (d && pair()) {
      const delta=Math.log(d/pair())
      if(v.level>=2) lens.pan(v,dx*.5,dy*.5)
      else if(!v.zone)panBody(v,dx*.5,dy*.5)
      if(Math.abs(delta)>.001) cb.move(delta)
      return
    }
    if (dragged < 4) return
    if (v.level >= 2) {
      if(e.shiftKey || e.buttons===2){lens.pan(v,dx,dy);return}
      const [h, j] = v.orbit || [0, 0]
      v.orbit = [h + dx * 0.009, T.MathUtils.clamp(j + dy * 0.009, -1.65, 1.65)]
      return
    }
    if (e.shiftKey || e.buttons === 2) {
      panBody(v,dx,dy)
    } else {
      v.cam.yaw -= dx * 0.009 * (pref.invert ? -1 : 1)
      v.cam.pitch = T.MathUtils.clamp(v.cam.pitch + dy * 0.009, -1.54, 1.54)
    }
  }
  function panBody(v:View,dx:number,dy:number){
    const u=(camera.top-camera.bottom)/height
    target.fromArray(v.cam.focus).addScaledVector(offset,-dx*u).addScaledVector(temp.setFromMatrixColumn(camera.matrixWorld,1),dy*u)
    v.cam.focus=target.toArray() as Vec
  }
  function up(e: PointerEvent) {
    if (active.has(e.pointerId) && dragged < 5 && e.type !== 'pointercancel') pick(e.clientX, e.clientY)
    active.delete(e.pointerId)
    if (dragged >= 5) cb.update(0)
  }
  const wheel = (e: WheelEvent) => {
    e.preventDefault()
    const { view: v } = read()
    const now=performance.now()
    const moved=Math.hypot(e.clientX-cursorX,e.clientY-cursorY)>14
    if(e.deltaY<0 && (moved||now-previousWheel>340||(!v.anchor && !v.id && !v.level))) {
      pick(e.clientX,e.clientY,true)
      cursorX=e.clientX;cursorY=e.clientY
    }
    previousWheel=now
    cb.move(T.MathUtils.clamp(e.deltaY * (e.deltaMode ? 16 : 1) * 0.002, -0.43, 0.43))
  }
  const menu = (e: Event) => e.preventDefault()
  function centre(){
    const r=canvas.getBoundingClientRect()
    if(!read().view.level)pick(r.left+r.width*.5,r.top+r.height*.5,true)
  }
  canvas.addEventListener('focus-centre',centre)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', wheel, { passive: false })
  canvas.addEventListener('contextmenu', menu)
  raf = requestAnimationFrame(tick)
  return () => {
    disposed = true
    cancelAnimationFrame(raf)
    canvas.removeEventListener('focus-centre',centre)
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', up)
    canvas.removeEventListener('wheel', wheel)
    canvas.removeEventListener('contextmenu', menu)
    lens.clear()
    scene.traverse((o) => {
      if (o instanceof T.LineSegments) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
    release(scene)
    render.dispose()
  }
}

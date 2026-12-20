'use client'
import { useEffect, useState, useRef, useMemo } from 'react'
import {
  PersonStanding,
  Bone,
  BicepsFlexed,
  HeartPulse,
  Brain,
  Wind,
  Droplet,
  Waves,
  Eye,
  Network,
  FlaskConical,
  Dna,
  Disc3,
  CircleDot,
  Activity,
  Orbit,
  Moon,
  Sun,
  Settings2,
  Maximize,
  PanelLeftClose,
  PanelLeftOpen,
  Hand,
  ScanFace,
  Plus,
  Minus,
  RotateCcw,
  ArrowLeft,
  ChevronRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Play,
  Sparkles,
  Search,
  Info,
  X,
  Focus,
  Compass,
  Target,
  Microscope,
  SlidersHorizontal,
  ArrowUpRight,
  Link2,
  Box,
  CircleHelp,
  Check,
  Layers,
  UserRound,
  ArrowRight,
  Crosshair,
  Menu,
  Rotate3D,
  MapPin,
  PanelRight,
  type LucideIcon,
} from 'lucide-react'
import { mount } from '../core/viewport'
import {
  type Sex,
  type View,
  type Part,
  type Settings,
  type Anchor,
  type Vec,
  systems,
  parts,
  short,
  index,
  regions,
  initial,
  prefs,
  home,
  center,
  matches,
  phase,
} from '../core/body'
import { type Study, samples, byId, links, info, sources, organelles } from '../core/study'
import { zones, sectionLayers, crossPose, sectionAxis } from '../core/body'
import { include } from '../core/section'
import { ScanLine, Undo2, Redo2, Slice, ArrowUp, ChevronLeft, FlipHorizontal2 } from 'lucide-react'
import { Controls, Graph, Modal, Tutor } from './Instruments'
function progress(s: Study, t: number) {
  let p = phase(t, s.seconds)
  return s.id === 'cardiac'
    ? p < 0.1
      ? p * 2.5
      : p < 0.42
        ? 0.25 + (0.25 * (p - 0.1)) / 0.32
        : 0.5 + ((p - 0.42) * 0.5) / 0.58
    : p
}

const icons: Record<string, LucideIcon> = {
  surface: PersonStanding,
  skeletal: Bone,
  muscular: BicepsFlexed,
  heart: HeartPulse,
  vascular: Network,
  respiratory: Wind,
  digestive: Waves,
  nervous: Brain,
  urinary: Droplet,
  reproductive: Dna,
  endocrine: FlaskConical,
  lymphatic: CircleDot,
  joints: Disc3,
  senses: Eye,
  organs: Layers,
}
const tours = [
  ['Forearm to fibre', 'Find skin, connective tissue and muscle.', 'muscle'],
  ['Inside the heart', 'Follow a contracting cardiomyocyte.', 'cardiac'],
  ['A breath of air', 'Trace gases across an alveolus.', 'gas'],
  ['Inside a kidney', 'Follow a filtrate through the glomerulus.', 'podocyte'],
]
const quizzes = [
  ['Which type of skin lacks hair follicles?', ['Palm', 'Forearm', 'Scalp'], 0, 'thick'],
  [
    'Which cell releases pulmonary surfactant?',
    ['Type I pneumocyte', 'Type II pneumocyte', 'Enterocyte'],
    1,
    'surf',
  ],
  ['Which mature blood cell lacks a nucleus?', ['Lymphocyte', 'Monocyte', 'Erythrocyte'], 2, 'rbc'],
  ['Where are podocyte foot processes found?', ['Glomerulus', 'Alveolus', 'Jejunum'], 0, 'podocyte'],
] as const
const categories = ['Systems', 'Regions', 'Structures', 'Tissues', 'Cells', 'Organelles', 'Functions']
const names = ['Body', 'Structure', 'Tissue', 'Cell', 'Organelle']
const reference = 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/'
function Button({
  icon: Icon,
  label,
  action,
  active = false,
}: {
  icon: LucideIcon
  label: string
  action: () => void
  active?: boolean
}) {
  return (
    <button
      className={'ic' + (active ? ' selected' : '')}
      title={label}
      aria-label={label}
      onClick={action}
    >
      <Icon size={18} />
    </button>
  )
}
const format = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
const sysName = (sys: string) => (sys === 'pelvic' ? 'Pelvic anatomy' : systems[sys]?.[0] || 'Surface')
function urlOf(v: View) {
  return v.level > 1 && v.sample
    ? ['', '', 'tissue', 'cell', 'organelle'][v.level] + '/' + v.sample
    : v.id
      ? 'structure/' + v.id
      : v.region
        ? 'region/' + encodeURIComponent(v.region)
        : 'system/' + v.sys
}
type Saved = { label: string; v: View; t: number }
function portrait(){
  return {...initial(),cam:{...home(),yaw:-.34,focus:[0,.891,.032] as Vec,span:.282}}
}
const entryAt=(v:View)=>v.id?Math.min(.047,Math.max(.006,Math.max(...(index.get(v.id)?.size||[.08]))*.5)):
  /eye|Lips|cheek|Nose|finger|Face/.test(v.region)?.022:.056
export default function Atlas() {
  const ref = useRef({ view: portrait(), pref: { ...prefs }, t: 0, play: true }),
    canvas = useRef<HTMLCanvasElement>(null),
    tag = useRef<HTMLDivElement>(null),
    search = useRef<HTMLInputElement>(null)
  const future = useRef<View[]>([]),
    hist = useRef<View[]>([]),
    lastUI = useRef(0)
  const [, bump] = useState(0),
    refresh = () => bump((x) => x + 1)
  const [wide, setWide] = useState(false)
  const [siteFilter, filterSites] = useState('')
  const [tab, setTab] = useState('Systems'),
    [other, setOther] = useState('podocyte'),
    [filter, filterBy] = useState(''),
    [query, setQuery] = useState(''),
    [popup, modal] = useState(''),
    [mobile, panel] = useState(''),
    [layers, openLayers] = useState(false),
    [saving, saved] = useState<Saved[]>([]),
    [toast, tell] = useState(''),
    [loading, busy] = useState('Preparing 3D view…'),
    [quiz, question] = useState(0),
    [answer, guess] = useState(-1),
    [limit, more] = useState(70),
    [ready, setReady] = useState(0)
  const { view: v, t, play, pref: f } = ref.current
  const portable=typeof document!=='undefined' && !!document.getElementById('source-notices')
  const part = index.get(v.id),
    s = byId(v.sample),
    deep = !!s && v.level >= 2,
    surf = v.sys === 'surface'
  const closeup=surf && !v.region && !v.compare && v.cam.span<.65
  const available = links(surf ? v.region : '', part)
  const title = deep
    ? v.level === 4
      ? s.org
      : v.level === 3
        ? s.cell
        : s.tissue
    : part?.name || v.zone || (surf ? v.region : '') || (surf ? 'Living anatomy' : sysName(v.sys))
  const text = deep
    ? v.level === 4
      ? organelles[s.org]
      : s.detail
    : v.zone && !part
      ? 'Sweep the plane through this region. Gold lines trace intersected surfaces. Select exposed anatomy to inspect it.'
      : part
        ? info(part) || systems[part.systems[0]][2]
        : surf && v.region
          ? available.length
            ? 'Zoom into the ' + byId(available[0])!.tissue.toLowerCase() + ' to explore ' + (/^[aeiou]/i.test(byId(available[0])!.cell)?'an ':'a ') + byId(available[0])!.cell.toLowerCase() + '. This is a representative example.'
            : 'This point is covered. Select exposed skin or choose an internal structure below.'
          : systems[v.sys]?.[2] ||
            'Inspect the pelvic organs in relation to the urinary tract and rectum. These illustrations combine reference meshes with simplified diagrams.'
  const refUrl = deep
    ? sources[v.level === 4 ? 'organelle' : s.ref]
    : part && /biliary tree|hepatic duct/i.test(part.name)
      ? 'https://my.clevelandclinic.org/health/body/biliary-tract'
      : part && /papillary muscle/i.test(part.name)
        ? 'https://www.ncbi.nlm.nih.gov/books/NBK557802/'
        : part?.source === 'HRA'
          ? 'https://humanatlas.io/3d-reference-library'
          : part?.source === 'diagram'
            ? 'https://openstax.org/books/anatomy-and-physiology-2e/pages/27-introduction'
            : part
              ? reference
              : v.sys === 'surface'
                ? sources.skin
                : v.sys === 'respiratory'
                  ? 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system'
                  : 'https://openstax.org/details/books/anatomy-and-physiology-2e'
  function persist(k: string, data: unknown) {
    try {
      localStorage.setItem('living-' + k, JSON.stringify(data))
    } catch {
      tell('Storage is unavailable in this browser')
    }
  }
  function settings(p: Partial<Settings>) {
    ref.current.pref = { ...ref.current.pref, ...p }
    persist('prefs', ref.current.pref)
    if (p.reduced) ref.current.play = false
    refresh()
  }
  function toggle() {
    if (ref.current.pref.reduced) settings({ reduced: false })
    ref.current.play = !ref.current.play
    refresh()
  }
  function seek(time: number) {
    ref.current.play = false
    ref.current.t = Math.max(0, time)
    refresh()
  }
  function commit(next: Partial<View>, push = true) {
    const prev = ref.current.view
    if (push) {
      future.current = []
      hist.current.push(structuredClone(prev))
      if (hist.current.length > 70) hist.current.shift()
    }
    ref.current.view = { ...prev, ...next }
    refresh()
  }
  function goHome() {
    const prev = ref.current.view
    setWide(false)
    commit({ ...initial(), sex: prev.sex })
    openLayers(false)
    panel('')
    filterBy('')
    setQuery('')
    setTab('Systems')
  }
  function back() {
    const a = hist.current.pop()
    if (a) {
      future.current.push(structuredClone(ref.current.view))
      commit(a, false)
    } else if (ref.current.view.level > 1) commit({ level: ref.current.view.level - 1 }, false)
    else goHome()
  }
  function retrace() {
    let a: View | undefined
    while (hist.current.length) {
      a = hist.current.pop()!
      if (a.level < 2) break
    }
    if (a) {
      if (a.origin) a.cam = structuredClone(a.origin)
      future.current.push(structuredClone(ref.current.view))
      commit(a, false)
    } else goHome()
  }
  function redo() {
    const a = future.current.pop()
    if (a) {
      hist.current.push(structuredClone(ref.current.view))
      commit(a, false)
    }
  }
  function sectionStart(zone = 'Thorax', cut = 'Coronal') {
    const areas = zones[zone] || zones.Thorax
    const layer =
      zone === 'Heart'
        ? ['heart']
        : zone.includes('forearm') || zone.includes('knee')
          ? ['skeletal', 'muscular', 'nervous', 'vascular']
          : [
              'skeletal',
              'heart',
              'respiratory',
              'digestive',
              'urinary',
              'reproductive',
              'nervous',
              'endocrine',
              'lymphatic',
            ]
    commit({
      ...initial(),
      sex: ref.current.view.sex,
      sys: 'organs',
      zone,
      cut,
      layers: layer,
      context: false,
      cam: { ...areas, ...crossPose(cut) },
      depth: zone === 'Thorax' && cut === 'Coronal' ? 0.026 : 0,
    })
    panel('')
    modal('')
    openLayers(false)
  }
  function sectionPlane(cut: string, side = 1) {
    commit({
      cut,
      side,
      depth: 0,
      anchor: null,
      id: '',
      level: 0,
      cam: { ...v.cam, ...crossPose(cut, side) },
    })
  }
  function system(sys: string) {
    const prev = ref.current.view
    commit({
      ...initial(),
      sys,
      sex: prev.sex,
      cam:
        sys === 'pelvic'
          ? structuredClone(prev.cam)
          : sys === 'heart'
            ? { ...home(), focus: [0.012, 0.77, 0.029], span: 0.166, yaw: -0.14 }
            : home(),
      region: sys === 'pelvic' ? prev.region : '',
      anchor: sys === 'pelvic' ? prev.anchor : null,
    })
    openLayers(false)
    panel('')
    modal('')
    setQuery('')
    filterBy('')
  }
  function split() {
    const old = ref.current.view
    commit({ ...initial(), sex: old.sex, compare: !old.compare, cam: home() })
  }
  function sex(sex: Sex) {
    const old = ref.current.view
    if (old.sex === sex && !old.compare) return
    if (old.sys === 'surface' && old.region && old.level === 1 && regions[old.region]) {
      region(old.region, sex)
      return
    }
    commit({
      sex,
      compare: false,
      anchor: null,
      id: '',
      region: '',
      sample: '',
      level: 0,
      isolated: false,
      hide: [],
      cam: old.compare ? home() : structuredClone(old.cam),
    })
  }
  function select(a: Anchor, auto = false) {
    const current = ref.current.view
    const id = current.sys === 'surface' ? '' : a.mesh
    commit({
      region: id ? '' : a.region,
      habitat:'',cellIndex:0,pan:[0,0],
      id,
      anchor: a,
      origin: auto&&current.origin?current.origin:structuredClone(current.cam),
      mag: 0,
      orbit: [0, 0],
      sex: a.sex,
      level: 1,
      sample: '',
      isolated: current.isolated && !!id,
    },!auto || current.level===0)
    if (!auto) panel('')
  }
  const scaleFor = (p: Part) => Math.max(0.038, Math.max(...p.size) * 1.8)
  function focusPart(p: Part, isolate = true) {
    const old = ref.current.view
    const sys = old.sys !== 'surface' && matches(p, old.sex, old.sys) ? old.sys : p.systems[0]
    commit({
      ...initial(),
      id: p.id,
      sys,
      sex: (p.sex || old.sex) as Sex,
      level: 1,
      isolated: isolate,
      cam: { ...home(), span: scaleFor(p), focus: center(p) },
    })
    panel('')
    modal('')
    openLayers(false)
  }
  function region(n: string, body?: Sex) {
    const old = ref.current.view
    const subject = body || old.sex
    let pos = regions[n]
    if (!Array.isArray(pos)) {
      goHome()
      return
    }
    if (subject === 'female') pos = [pos[0] * 0.92, pos[1], pos[2] + 0.005]
    commit({
      ...initial(),
      sex: subject,
      level: 1,
      region: n,
      cam: {
        ...home(),
        focus: pos,
        span:
          /Face|Nose|eye|cheek|ear|Lips/.test(n)
            ? 0.164
            : /palm|finger/.test(n)
              ? 0.188
              : /foot/.test(n)
                ? 0.203
                : n === 'Scalp'
                  ? 0.202
                  : 0.36,
        yaw: n === 'Back' ? Math.PI : /ear/.test(n) ? (n.startsWith('Left') ? 1.3 : -1.3) : /foot/.test(n) ? (n.startsWith('Left') ? 0.49 : -0.49) : 0,
        pitch: /sole/.test(n)?-1.45:/foot/.test(n) ? 0.45 : 0,
      },
      anchor: { sex: subject, mesh: 'Skin', tri: [], b: [0, 0, 0], pos, region: n },
    })
    panel('')
    modal('')
  }
  function onBody(k: Study) {
    const part = index.get(k.at)
    if (part) focusPart(part, false)
    else region(k.at)
  }
  function watch(id: string, level = 3, direct = false, mag?: number) {
    const sample = byId(id)
    if (!sample) return
    if (direct) onBody(sample)
    const old = ref.current.view
    const target = old.anchor?.pos || (old.id ? center(index.get(old.id)!) : old.cam.focus)
    commit({
      sample: id,
      habitat:old.level>=2 && id===old.sample ? old.habitat||id : id,
      cellIndex:old.level>=2 && id===old.sample ? old.cellIndex||0:0,
      pan:[0,0], entrySpan:old.level>=2?old.entrySpan:Math.min(old.cam.span,entryAt(old)),
      level: level === 4 && !sample.org ? 3 : level,
      mag: mag ?? (level === 4 && !sample.org ? 2 : level - 1),
      orbit: old.level>=2&&id===old.sample?old.orbit:[0,0],
      origin: old.origin || structuredClone(old.cam),
      compare: false,
      cam: { ...old.cam, focus: target, span: Math.min(.31, old.cam.span) },
    })
    panel('')
    modal('')
    openLayers(false)
  }
  function next() {
    const v = ref.current.view
    if (v.level < 2) {
      const seq = links(v.sys === 'surface' ? v.region : '', index.get(v.id))
      if (seq.length) watch(seq[0], 2)
      else if (!v.id && !v.region) {
        tell('Select a structure or surface point first.')
      } else tell('No microscopic field here. Try the tissue library.')
    } else if (v.level < 4) {
      if (v.level === 3 && !byId(v.sample)?.org) {
        tell('A mature red blood cell has no nucleus or mitochondria.')
        return
      }
      watch(v.sample, v.level + 1)
    }
  }
  function showBody(full = false) {
    const old = ref.current.view
    commit({
      sample: '',
      mag: 0,
      level: 1,
      isolated: full ? false : old.isolated,
      cam: full ? home() : old.origin || old.cam,
    })
    panel('')
  }
  function zoom(d: number, pointer=false) {
    if(!pointer && d<0 && !ref.current.view.level)canvas.current?.dispatchEvent(new Event('focus-centre'))
    const { view: x, pref } = ref.current
    const step = d * pref.sensitivity
    if (x.level >= 2) {
      const max = byId(x.sample)?.org ? 3.23 : 2.25
      const m = Math.min(max, (x.mag || 1) - step * .67)
      if (m <= 0.005) {
        commit({level:1,mag:0,sample:'',habitat:'',pan:[0,0],cellIndex:0,
          cam:{...x.cam,span:(x.entrySpan||.055)*Math.exp(-m/.67)}},false)
        return
      }
      commit({mag:m,level:m>=2.57?4:m>=1.58?3:2},false)
      return
    }
    const pos=x.anchor?.pos || (x.id?center(index.get(x.id)!):null)
    const size=x.cam.span*Math.exp(step)
    const boundary=entryAt(x)
    if(size<boundary && step<0 && x.level===1 && pos){
      const seq=links(x.sys==='surface'?x.region:'',index.get(x.id))
      if(seq.length){
        watch(seq[0],2,false,Math.max(.04,Math.min(.41,Math.log(boundary/size)*.67)))
        return
      }
      if(size<.022)tell('No deeper sample mapped at this site')
    }
    const span=Math.min(1.95,Math.max(.004,size))
    let focus=x.cam.focus
    if(pos && !x.zone){
      const inward=step<0
      const dest=inward?pos:(x.origin||home()).focus
      const f=inward?Math.min(1,1-Math.exp(1.22*step)):Math.min(1,(span-x.cam.span)/Math.max(.002,(x.origin||home()).span-x.cam.span))
      focus=focus.map((n,i)=>n+(dest[i]-n)*f) as Vec
      if(inward&&span<boundary*1.55)focus=pos
    }else if(!pos&&!x.zone&&step>0&&x.sys==='surface'){
      const mix=Math.max(0,Math.min(1,(span-.38)/.73))
      focus=focus.map((n,i)=>n+(home().focus[i]-n)*mix) as Vec
    }
    commit({cam:{...x.cam,focus,span},compare:pos?false:x.compare},false)
  }
  function orientation(yaw: number, pitch = 0) {
    commit({ cam: { ...ref.current.view.cam, yaw, pitch } })
    modal('')
  }
  function whenHash() {
    const [kind, id] = window.location.hash.slice(1).split('/')
    if (!id) return
    if (kind === 'system' && (Object.hasOwn(systems, id) || id === 'pelvic')) system(id)
    else if (kind === 'structure' && index.has(id)) focusPart(index.get(id)!)
    else if (kind === 'region') {
      try {
        region(decodeURIComponent(id))
      } catch {
        goHome()
      }
    } else if (byId(id)) watch(id, kind === 'organelle' ? 4 : kind === 'tissue' ? 2 : 3, true)
    else tell('This view is unavailable')
  }
  useEffect(() => {
    try {
      const data = localStorage.getItem('living-prefs')
      if (data) {
        Object.assign(ref.current.pref, JSON.parse(data))
        if (!['auto', 'groq', 'gemini'].includes(ref.current.pref.provider))
          ref.current.pref.provider = 'auto'
      } else if (matchMedia('(prefers-reduced-motion: reduce)').matches) ref.current.pref.reduced = true
      saved(JSON.parse(localStorage.getItem('living-views') || '[]'))
    } catch {}
    if (ref.current.pref.reduced) ref.current.play = false
    whenHash()
    refresh()
    let release = () => {}
    try {
      release = mount(
        canvas.current!,
        tag.current!,
        {
          select,
          choose(id,cellIndex,dive){
            const x=ref.current.view
            if(!byId(id)||(!dive&&cellIndex===x.cellIndex))return
            commit({cellIndex,sample:id,pan:[0,0],...(dive?{level:3,mag:2}:{})},dive)
          },
          under(a,ids){
            if(ref.current.view.anchor===a)commit({anchor:{...a,beneath:ids}},false)
          },
          move: d=>zoom(d,true),
          load: busy,
          update(dt) {
            ref.current.t += dt
            if (!dt || performance.now() - lastUI.current > (ref.current.view.level >= 2 ? 35 : 69)) {
              lastUI.current = performance.now()
              refresh()
            }
          },
        },
        () => ref.current,
      )
    } catch (e) {
      console.error(e)
      busy('3D view unavailable')
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (!document.body.classList.contains('modalOpen')) setWide(false)
        if (!document.body.classList.contains('modalOpen')) {
          setTab('Systems')
          setQuery('')
          filterBy('')
        }
        modal('')
        panel('')
        openLayers(false)
        return
      }
      if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes((e.target as HTMLElement)?.tagName)) return
      if (document.body.classList.contains('modalOpen')) return
      const v = ref.current.view
      if (e.key.toLowerCase() === 'f') setWide((prev) => !prev)
      if (e.key === ' ') {
        e.preventDefault()
        toggle()
      }
      if (e.key === '+' || e.key === '=') zoom(-0.31)
      if (e.key === '-') zoom(0.31)
      if (e.key === 'Enter') next()
      if (e.key === 'Backspace') {
        e.preventDefault()
        back()
      }
      if (e.key === 'Home') goHome()
      if (e.key.startsWith('Arrow') && v.level > 1) {
        const [a, b] = v.orbit || [0, 0]
        commit(
          {
            orbit: [
              a + (e.key === 'ArrowLeft' ? -0.18 : e.key === 'ArrowRight' ? 0.18 : 0),
              b + (e.key === 'ArrowDown' ? -0.18 : e.key === 'ArrowUp' ? 0.18 : 0),
            ],
          },
          false,
        )
        return
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        orientation(v.cam.yaw + (e.key === 'ArrowRight' ? -0.25 : 0.25), v.cam.pitch)
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
        orientation(
          v.cam.yaw,
          Math.min(1.54, Math.max(-1.54, v.cam.pitch + (e.key === 'ArrowUp' ? 0.15 : -0.15))),
        )
      if (e.key === '/') {
        e.preventDefault()
        panel(window.innerWidth <= 820 ? 'browse' : '')
        setTimeout(() => search.current?.focus(), 80)
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('hashchange', whenHash)
    return () => {
      release()
      window.removeEventListener('keydown', key)
      window.removeEventListener('hashchange', whenHash)
    }
  }, [ready])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => tell(''), 2800)
    return () => clearTimeout(timer)
  }, [toast])
  function save() {
    const data = [{ label: title, v: structuredClone(v), t }, ...saving].slice(0, 30)
    saved(data)
    persist('views', data)
    tell('View saved on this device')
  }
  function results(kind: string) {
    setWide(false)
    setTab(kind)
    setQuery('')
    filterBy('')
    more(70)
    panel(window.innerWidth <= 820 ? 'browse' : '')
  }
  const lower = query.trim().toLowerCase(),
    list = useMemo(() => {
      const rows: { name: string; kind: string; subtitle: string; action: () => void; key: string }[] =
        []
      const add = (
        key: string,
        name: string,
        kind: string,
        subtitle: string,
        action: () => void,
        extra = '',
      ) => {
        if (!lower && kind !== tab) return
        if (lower && ![name, subtitle, key, extra].join(' ').toLowerCase().includes(lower)) return
        rows.push({ name, kind, subtitle, action, key })
      }
      for (const sys of short)
        add(
          sys,
          sysName(sys),
          'Systems',
          '',
          () => system(sys),
          sys === 'respiratory'
            ? 'lungs breathing airway'
            : sys === 'vascular'
              ? 'circulatory cardiovascular'
              : sys === 'reproductive'
                ? 'pelvis sexual anatomy male female'
                : '',
        )
      for (const name in regions) add(name, name, 'Regions', 'Surface landmark', () => region(name))
      for (const k of samples)
        for (const [kind, label, depth] of [
          ['Tissues', k.tissue, 2],
          ['Cells', k.cell, 3],
          ['Organelles', k.org, 4],
          ['Functions', k.fn, 3],
        ] as const)
          if (label)
            add(
              k.id,
              label,
              kind,
              kind === 'Tissues' ? k.cell : k.tissue,
              () => watch(k.id, depth, true),
              k.id === 'rbc' ? 'red blood cell' : k.id === 'egg' ? 'fertilization' : '',
            )
      for (const p of parts)
        if (!filter || p.systems.includes(filter))
          add(
            p.id,
            p.name,
            'Structures',
            sysName(p.systems[0]) + ' · ' + p.id,
            () => focusPart(p),
            p.id === 'FMA7274'
              ? 'heart myocardium cardiac muscle'
              : p.name.toLowerCase().includes('kidney')
                ? 'renal'
                : '',
          )
      return rows.sort((a, b) =>
        lower
          ? Number(b.name.toLowerCase().startsWith(lower)) -
            Number(a.name.toLowerCase().startsWith(lower))
          : tab === 'Structures'
            ? a.name.localeCompare(b.name)
            : 0,
      )
    }, [tab, query, filter])
  const activeList = useMemo(
    () => parts.filter((p) => (v.zone ? include(p, v) : matches(p, v.sex, v.sys))),
    [v.sys, v.sex, v.zone, v.layers, v.cam.span],
  )
  const quizData = quizzes[quiz]
  const y = v.cam.yaw,
    dir =
      Math.abs(v.cam.pitch) > 1.15
        ? v.cam.pitch > 0
          ? 'Superior'
          : 'Inferior'
        : ['Anterior', 'Left lateral', 'Posterior', 'Right lateral'][
            ((Math.round((y / Math.PI) * 2) % 4) + 4) % 4
          ]
  const org = deep && v.level === 4
  const location = part?.name || v.region
  const src =
    part?.source === 'diagram'
      ? 'Schematic'
      : part?.source === 'HRA'
        ? 'Human Reference Atlas'
        : part
          ? 'BodyParts3D'
          : ''
  const compareSample = byId(other === s?.id ? (s.id === 'skin' ? 'thick' : 'skin') : other)!
  const candidates = useMemo(() => {
    if (!s || popup !== 'Mapped sites') return []
    const q = siteFilter.toLowerCase().trim()
    const sites = Object.keys(regions)
      .filter((n) => links(n).includes(s.id))
      .map((n) => ({ id: n, name: n }))
    const places = parts
      .filter((p) => links('', p).includes(s.id))
      .map((p) => ({ id: p.id, name: p.name }))
    return [...sites, ...places].filter((p) => p.name.toLowerCase().includes(q))
  }, [popup, s, siteFilter])
  const phaseNow = deep
    ? s.steps[Math.floor(progress(s, t) * s.steps.length)]
    : phase(t, 5) < 0.4
      ? 'Inhaling'
      : 'Exhaling'
  function share() {
    const url = window.location.href.split('#')[0] + '#' + urlOf(v)
    navigator.clipboard
      ?.writeText(url)
      .then(() => tell('Topic link copied'))
      .catch(() => tell('#' + urlOf(v)))
  }
  return (
    <div
      className={'app theme-' + f.theme + (f.contrast ? ' contrast' : '')}
      style={{ '--size': f.text } as React.CSSProperties}
    >
      <header>
        <div className="brand">
          <button className="hamb" onClick={() => panel('browse')} title="Browse">
            <Menu size={21} />
          </button>
          <button className="logo" onClick={()=>{goHome();commit({...portrait(),sex:v.sex},false)}} aria-label="SapienAtlas home">
            <svg width="33" height="37" viewBox="0 0 36 40" fill="none">
              <g stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <path d="M9 36C8 24 28 20 27 4M27 36C28 22 8 18 9 4"/>
                <path d="M10 8h16M13 13h10M13 27h10M10 32h16" strokeWidth="1.7" opacity=".74"/>
              </g>
            </svg>
            <span className="identity"><strong>Sapien<span>Atlas</span></strong><small>by Monishwar M C</small></span>
          </button>
        </div>
        <nav>
          {[
            ['Explore', Compass],
            ['Guided tours', BookOpen],
            ['Quiz', CircleHelp],
          ].map(([a, I]) => {
            const Icon = I as LucideIcon
            return (
              <button
                key={a as string}
                className={a === 'Explore' ? 'on' : ''}
                onClick={() => (a === 'Explore' ? goHome() : modal(a as string))}
              >
                <Icon size={17} />
                {a as string}
              </button>
            )
          })}
        </nav>
        <div className="row tools">
          <button className="tutor" aria-label="Study tutor" onClick={() => modal('Study tutor')}>
            <Sparkles size={16} />
            <span>Study tutor</span>
          </button>
          <Button label="Saved views" icon={Bookmark} action={() => modal('Saved views')} />
          <Button
            label="Toggle theme"
            icon={f.theme === 'light' ? Moon : Sun}
            action={() => settings({ theme: f.theme === 'light' ? 'dark' : 'light' })}
          />
          <Button label="Settings" icon={Settings2} action={() => modal('Settings')} />
          <button title="Inspector" className="mobileInfo" onClick={() => panel('info')}>
            <PanelRight size={20} />
          </button>
        </div>
      </header>
      <main className={wide ? 'wideView' : ''}>
        {mobile && <div className={'veil for-' + mobile} onClick={() => panel('')} />}
        <aside className={'sidebar ' + (mobile === 'browse' ? 'open' : '')}>
          <div className="sideTop">
            <div className="row spread">
              <h2>Browse</h2>
              <button className="closeSide" onClick={() => panel('')}>
                <X size={18} />
              </button>
            </div>
            <label className="search">
              <Search size={17} />
              <input
                ref={search}
                placeholder="Search anatomy"
                aria-label="Search anatomy"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  filterBy('')
                  more(70)
                }}
              />
              {query ? (
                <button onClick={() => setQuery('')}>
                  <X size={15} />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </label>
            <div className="row spread">
              <select
                aria-label="Browse category"
                className="category"
                value={tab}
                onChange={(e) => results(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <small>
                {lower ? 'Results · ' : ''}
                {list.length}
              </small>
            </div>
            {tab === 'Structures' && !lower && (
              <select
                value={filter}
                aria-label="System filter"
                onChange={(e) => filterBy(e.target.value)}
              >
                <option value="">All systems</option>
                {short.slice(1).map((sys) => (
                  <option value={sys} key={sys}>
                    {sysName(sys)}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div key={tab + query + filter} className="scroll sideList">
            {list.slice(0, limit).map((row) => {
              const I =
                row.kind === 'Systems'
                  ? icons[row.key]
                  : row.kind === 'Regions'
                    ? MapPin
                    : row.kind === 'Structures'
                      ? Box
                      : Microscope
              return (
                <button
                  key={row.kind + row.key}
                  className={
                    'entry ' +
                    (row.key === v.sys ||
                    row.key === v.id ||
                    row.key === v.region ||
                    row.key === v.sample
                      ? 'current'
                      : '')
                  }
                  onClick={row.action}
                >
                  <span className="ico" style={{ color: systems[row.key]?.[1] }}>
                    <I size={18} />
                  </span>
                  <span>
                    <span>{row.name}</span>
                    {(row.subtitle || lower) && (
                      <small>
                        {lower ? row.kind + ' · ' : ''}
                        {row.subtitle}
                      </small>
                    )}
                  </span>
                  <ChevronRight size={14} />
                </button>
              )
            })}
            {!list.length && <p>No match. Try “heart”, “left palm” or “podocyte”.</p>}
            {list.length > limit && (
              <button className="link" onClick={() => more(limit + 100)}>
                Show more ↓
              </button>
            )}
          </div>
          <button className="library" onClick={() => results(tab === 'Cells' ? 'Systems' : 'Cells')}>
            <Microscope size={18} />
            {tab === 'Cells' ? 'Body systems' : 'Cell library'}
            <ArrowUpRight size={16} />
          </button>
        </aside>
        <section className="stage" aria-label="3D anatomy viewer">
          <canvas
            ref={canvas}
            tabIndex={0}
            aria-label="Drag to rotate, scroll to zoom and click to select. Use arrow keys, plus and minus or the Browse list."
            onDoubleClick={()=>{if(ref.current.view.level===1)next()}}
          />
          <div className="floor" hidden={deep || v.cam.span < 1 || !surf} />
          <div className="pin" ref={tag} hidden>
            <i />
            <span>{location}</span>
          </div>
          {!deep && (
            <div className="topfloat">
              <div className="seg gender">
                <button
                  className={!v.compare && v.sex === 'male' ? 'on' : ''}
                  onClick={() => sex('male')}
                >
                  Male
                </button>
                <button
                  className={!v.compare && v.sex === 'female' ? 'on' : ''}
                  onClick={() => sex('female')}
                >
                  Female
                </button>
                <button className={v.compare ? 'on' : ''} onClick={split}>
                  Compare
                </button>
              </div>
              <div className="row stageBtns">
                <button
                  className={'cutBtn ' + (v.zone ? 'isCut' : '')}
                  onClick={() =>
                    v.zone
                      ? v.zone === 'Heart'
                        ? system('heart')
                        : goHome()
                      : sectionStart(
                          v.sys === 'heart'
                            ? 'Heart'
                            : /kidney|liver|abdomen|intestine|stomach|spleen|jejunum|duodenum/i.test(
                                  location,
                                )
                              ? 'Abdomen'
                              : /pelvi|uterus|ovary|urethra|bladder|prostate|rectum/i.test(location)
                                ? 'Pelvis'
                                : /brain|skull/i.test(location)
                                  ? 'Head'
                                  : v.region === 'Left knee'
                                    ? 'Left knee'
                                    : /forearm/i.test(v.region)
                                      ? v.region
                                      : /face|scalp|ear region/i.test(v.region)
                                        ? 'Head'
                                        : /pelv/i.test(v.region)
                                          ? 'Pelvis'
                                          : 'Thorax',
                        )
                  }
                >
                  <ScanLine size={17} />
                  {v.zone ? 'Exit section' : 'Section'}
                </button>
                <Button
                  icon={saving.some((k) => k.label === title) ? BookmarkCheck : Bookmark}
                  label="Save view"
                  action={save}
                />
                <Button
                  label={wide ? 'Show panels' : 'Hide panels'}
                  icon={wide ? PanelLeftOpen : PanelLeftClose}
                  action={() => setWide(!wide)}
                />
                <Button
                  icon={Maximize}
                  label="Full screen"
                  action={() => {
                    if (document.fullscreenElement) document.exitFullscreen()
                    else document.documentElement.requestFullscreen?.()
                  }}
                />
              </div>
            </div>
          )}
          {!deep && (
            <>
              {v.zone && (
                <div className="sectionbar">
                  <div className="row spread">
                    <select
                      aria-label="Section region"
                      value={v.zone}
                      onChange={(e) => sectionStart(e.target.value, v.cut)}
                    >
                      {Object.keys(zones).map((a) => (
                        <option key={a}>{a}</option>
                      ))}
                    </select>
                    <div className="planes">
                      {['Coronal', 'Sagittal', 'Axial'].map((a) => (
                        <button
                          key={a}
                          onClick={() => sectionPlane(a)}
                          className={v.cut === a ? 'now' : ''}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                    <Button
                      label="Reverse section"
                      icon={FlipHorizontal2}
                      action={() =>
                        commit({
                          side: -(v.side || 1),
                          cam: { ...v.cam, ...crossPose(v.cut, -(v.side || 1)) },
                        })
                      }
                    />
                  </div>
                  <div className="row sweep">
                    <small>
                      {v.cut === 'Sagittal' ? 'Right' : v.cut === 'Axial' ? 'Inferior' : 'Posterior'}
                    </small>
                    <input
                      type="range"
                      aria-label="Sweep section"
                      min={-zones[v.zone].span * (v.cut === 'Coronal' ? 0.24 : 0.41)}
                      max={zones[v.zone].span * (v.cut === 'Coronal' ? 0.24 : 0.41)}
                      step=".0002"
                      value={v.depth}
                      onChange={(e) => commit({ depth: Number(e.target.value) }, false)}
                    />
                    <small>
                      {v.cut === 'Sagittal' ? 'Left' : v.cut === 'Axial' ? 'Superior' : 'Anterior'}
                    </small>
                  </div>
                </div>
              )}
              <div className="stack">
                <Button icon={Plus} label="Zoom in" action={() => zoom(-0.35)} />
                <Button icon={Minus} label="Zoom out" action={() => zoom(0.35)} />
                <div className="line" />
                <Button
                  icon={Focus}
                  label="Fit selection"
                  action={() =>
                    v.id && part
                      ? focusPart(part, v.isolated)
                      : commit({
                          cam: {
                            ...home(),
                            focus: v.anchor?.pos || home().focus,
                            span: v.anchor ? 0.25 : 1.33,
                          },
                        })
                  }
                />
                <Button
                  icon={Rotate3D}
                  label="Automatic rotation"
                  active={f.auto}
                  action={() => settings({ auto: !f.auto })}
                />
                <Button
                  icon={Layers}
                  label="Layer controls"
                  active={layers}
                  action={() => (v.zone ? modal('Section layers') : openLayers(!layers))}
                />
                <Button icon={RotateCcw} label="Reset view" action={goHome} />
              </div>
              <div className="locator">
                <button onClick={() => modal('Orientation')}>
                  <Compass size={16} style={{ transform: 'rotate(' + -y + 'rad)' }} />
                  {dir}
                </button>
                <span className="ruler" title="Approximate model scale only" />
              </div>
              {!surf && !v.zone && (
                <span className="mode">
                  <Box size={13} />
                  Illustration · {sysName(v.sys)}
                </span>
              )}
              {!v.region && !v.id && surf && !v.compare && (
                <div className={'journey'+(closeup?'':' overview')}>
                  <button className="invite" onClick={()=>closeup?goHome():commit({...portrait(),sex:v.sex})}>
                    {closeup?<PersonStanding size={17}/>:<ScanFace size={17}/>}
                    {closeup?'Whole body':'Portrait'}
                  </button>
                  <span>Drag to orbit · Scroll or pinch to zoom</span>
                </div>
              )}
              {surf && v.region && !v.compare &&
                <button className="whole" onClick={goHome}><PersonStanding size={16}/> Whole body</button>}
              {(!surf || v.region) && (
                <div className="back">
                  <Button icon={ArrowLeft} label="Back" action={back} />
                  {v.level === 1 && available.length > 0 && (
                    <button className="chip" onClick={next}>
                      <Microscope size={16} />
                      {byId(available[0])?.cell || 'Tissue view'}
                    </button>
                  )}
                </div>
              )}
              {layers && !v.zone && (
                <div className="layers">
                  <div className="row spread">
                    <b>Layer controls</b>
                    <Button icon={X} label="Close layers" action={() => openLayers(false)} />
                  </div>
                  {surf ? (
                    <>
                      <p>Switch to the illustrated atlas to reveal internal structures.</p>
                      <button className="primary" onClick={() => system('organs')}>
                        Show organs
                      </button>
                    </>
                  ) : (
                    <>
                      <label>
                        Opacity{' '}
                        <input
                          type="range"
                          min=".1"
                          max="1"
                          step=".05"
                          aria-label="Opacity"
                          value={v.opacity}
                          onChange={(e) => commit({ opacity: Number(e.target.value) }, false)}
                        />
                      </label>
                      <label>
                        Section
                        <select
                          value={v.cut}
                          onChange={(e) => commit({ cut: e.target.value, depth: 0 })}
                        >
                          {['off', 'Sagittal', 'Coronal', 'Axial'].map((d) => (
                            <option key={d}>{d}</option>
                          ))}
                        </select>
                      </label>
                      {v.cut !== 'off' && (
                        <input
                          aria-label="Section depth"
                          type="range"
                          min={part ? -0.12 : -0.55}
                          max={part ? 0.12 : 0.55}
                          step=".0005"
                          value={v.depth}
                          onChange={(e) => commit({ depth: Number(e.target.value) }, false)}
                        />
                      )}
                      <label>
                        Body outline
                        <input
                          type="checkbox"
                          checked={v.context}
                          onChange={(e) => commit({ context: e.target.checked })}
                        />
                      </label>
                      {part && (
                        <>
                          <button className="link" onClick={() => commit({ isolated: !v.isolated })}>
                            {v.isolated ? 'Undo isolation' : 'Isolate'}
                          </button>
                          <button
                            className="link"
                            onClick={() =>
                              commit({
                                hide: [...v.hide, v.id],
                                id: '',
                                isolated: false,
                                anchor: null,
                                level: 0,
                              })
                            }
                          >
                            Hide selection
                          </button>
                        </>
                      )}
                      <button
                        className="link"
                        onClick={() =>
                          commit({ isolated: false, hide: [], cut: 'off', opacity: 1, context: true })
                        }
                      >
                        Restore all
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
          {deep && (
            <>
              {wide && (
                <button className="restorePanels" onClick={() => setWide(false)}>
                  <PanelLeftOpen size={15} /> Show panels
                </button>
              )}
              <div className="lensHead">
                <button className="chip" onClick={() => showBody(false)}>
                  <ArrowLeft size={15} />
                  {location || sysName(v.sys)}
                </button>
                <div className="scaleSteps">
                  {[2, 3, 4]
                    .filter((n) => n !== 4 || s.org)
                    .map((n) => (
                      <button
                        key={n}
                        className={v.level === n ? 'now' : ''}
                        onClick={() => watch(s.id, n)}
                      >
                        {names[n]}
                      </button>
                    ))}
                </div>
                <Button icon={Bookmark} label="Save view" action={save} />
              </div>
              <div className="lensStack stack">
                <Button icon={Plus} label="Zoom in" action={() => zoom(-0.44)} />
                <Button icon={Minus} label="Zoom out" action={() => zoom(0.44)} />
                <Button
                  icon={Eye}
                  label="Toggle labels"
                  action={() => settings({ labels: !f.labels })}
                />
                <Button icon={RotateCcw} label="Reset view" action={goHome} />
              </div>
              <div className="sampleBar">
                <div className="row spread">
                  <small>{(v.mag||1)<.72?'Zoom further to enter tissue':v.level===2?'Tap a cell to focus':'Drag to orbit'} · Illustrative scale</small>
                  <button className="link" onClick={retrace}>
                    Retrace
                  </button>
                </div>
                <div className="row spread">
                  <b>{(v.mag||1)<.72?location:title}</b>
                  {(v.level === 2 || (v.level === 3 && s.org)) && (
                    <button className="chip" onClick={next}>
                      {v.level === 2 ? 'Explore cell' : s.org}
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
                <input
                  type="range"
                  aria-label="Magnification"
                  min="0"
                  max={s.org ? 3.23 : 2.25}
                  step=".01"
                  value={v.mag || 1}
                  onChange={(e) => {
                    const n = Number(e.target.value)
                    if (n === 0) showBody(false)
                    else commit({ mag: n, level: n < 1.58 ? 2 : n < 2.57 ? 3 : 4 }, false)
                  }}
                />
              </div>
            </>
          )}
          {loading && (
            <div className="load">
              {loading.includes('…') && <i />}
              {loading}
              {!loading.includes('…') && (
                <button
                  onClick={() => {
                    busy('Preparing 3D view…')
                    setReady((x) => x + 1)
                  }}
                >
                  Retry
                </button>
              )}
            </div>
          )}
          <Controls
            t={t}
            play={play && !f.reduced}
            toggle={toggle}
            seek={seek}
            speed={f.speed}
            setSpeed={(speed) => settings({ speed })}
          />
        </section>
        <aside className={'inspector scroll ' + (mobile === 'info' ? 'open' : '')}>
          <div className="row spread caption">
            <span>
              <Crosshair size={14} /> Inspector
            </span>
            <button className="closeSide" onClick={() => panel('')}>
              <X size={17} />
            </button>
            <Button label="Copy topic link" icon={Link2} action={share} />
          </div>
          <div className="historyLine">
            <span>STUDY ONLY · UNVALIDATED</span>
            <div className="row">
              <Button label="Undo" icon={Undo2} action={back} />
              <Button label="Redo" icon={Redo2} action={redo} />
            </div>
          </div>
          <div className="intro">
            <h1>{title}</h1>
            <small>
              {deep
                ? names[v.level] + ' · ' + sysName(v.sys)
                : surf
                  ? v.compare
                    ? 'Linked comparison'
                    : format(v.sex) + ' reference · ' + (v.sex === 'male' ? '1.81 m' : '1.68 m')
                  : part
                    ? src + ' · ' + part.id
                    : '3D illustration · Approximate alignment'}
            </small>
            <p>{text}</p>
            {part && !info(part) && <small>System overview. Individual function notes pending.</small>}
            {v.zone && !deep && (
              <button className="layerlink" onClick={() => modal('Section layers')}>
                <Layers size={16} />
                Section layers
                <ChevronRight size={15} />
              </button>
            )}
            {surf && !v.region && !deep && (
              <button className="primary" onClick={() => {region('Left cheek');watch('melanin',2)}}
              >
                <Microscope size={17} />
                Explore cheek cells
              </button>
            )}
            {surf && !deep && !v.region && !v.compare && (
              <div className="shortcuts">
                <button onClick={() => region('Face')}><ScanFace size={16}/>Face</button>
                <button onClick={() => system('heart')}>
                  <HeartPulse size={16} />
                  Heart
                </button>
                <button onClick={() => region('Left palm')}>
                  <Hand size={16} />
                  Palm
                </button>
                <button onClick={() => sectionStart('Thorax')}>
                  <ScanLine size={16} />
                  Thorax
                </button>
                <button onClick={()=>watch('cortex',2,true)}><Brain size={16}/>Cortex</button>
                <button onClick={()=>watch('rbc',2,true)}><Droplet size={16}/>Blood</button>
              </div>
            )}
            {!deep && v.sys === 'heart' && !part && !v.zone && (
              <>
                <button className="primary" onClick={() => sectionStart('Heart')}>
                  <ScanLine size={17} />
                  Section heart
                  <ArrowRight size={15} />
                </button>
                <button className="minor" onClick={() => focusPart(index.get('FMA7274')!)}>
                  <Focus size={15} />
                  Isolate heart wall
                </button>
                <small>Vessel colours and fat shading are illustrative.</small>
              </>
            )}
            {!deep && v.sys === 'heart' && !!part && (
              <button className="link heartReturn" onClick={() => system('heart')}>
                View heart and vessels →
              </button>
            )}
            {part && !deep && (
              <button
                className="primary"
                onClick={() =>
                  v.isolated
                    ? v.sys === 'heart'
                      ? system('heart')
                      : commit({ isolated: false, cam: home() })
                    : focusPart(part)
                }
              >
                <Focus size={16} />
                {v.isolated ? 'Show surroundings' : 'Isolate structure'}
              </button>
            )}
            {deep && (
              <div className="sub">
                <b>{org ? 'Cell function' : s.fn}</b>
                <div className="phases">
                  {s.steps.map((step, i) => (
                    <button
                      key={step}
                      className={phaseNow === step ? 'now' : ''}
                      onClick={() =>
                        seek(
                          Math.floor(t / s.seconds) * s.seconds +
                            s.seconds *
                              (s.id === 'cardiac'
                                ? [0.05, 0.21, 0.53, 0.86][i]
                                : (i + 0.3) / s.steps.length),
                        )
                      }
                    >
                      {step}
                    </button>
                  ))}
                </div>
                <p>{org ? s.detail : 'Current phase · ' + phaseNow}</p>
                <button
                  className="link"
                  onClick={() => {
                    showBody(true)
                    panel('')
                  }}
                >
                  Show in body →
                </button>
                <div className="actionlist">
                  <button
                    className="link"
                    onClick={() => {
                      ref.current.t = 0
                      if (!ref.current.play) toggle()
                      else refresh()
                      panel('')
                    }}
                  >
                    Watch function
                  </button>
                  <button
                    className="link"
                    onClick={() => {
                      filterSites('')
                      modal('Mapped sites')
                    }}
                  >
                    Find sites
                  </button>
                  <button className="link" onClick={() => modal('Compare cells')}>
                    Compare cells
                  </button>
                </div>
                <small>Illustrative cycle · timing simplified</small>
              </div>
            )}
          </div>
          {surf && !deep && !!v.anchor?.beneath?.length && (
            <div className="block rayList">
              <div className="caption">Beneath this point</div>
              <small>Approximate alignment along the selected ray</small>
              {v.anchor.beneath.map(id=>{
                const p=index.get(id)!,route=byId(links('',p)[0])
                const Icon=icons[p.systems[0]] || Layers
                return <button key={id} className="minor" onClick={()=>focusPart(p)}>
                  <Icon size={16}/><span>{p.name}<small>{route?.cell||sysName(p.systems[0])}</small></span><ChevronRight size={14}/>
                </button>
              })}
            </div>)}
          {!!available.length && (
            <div className="block">
              <div className="caption">{deep ? 'Related views' : 'Tissues & cells'}</div>
              {available.map((id) => {
                const k = byId(id)!
                return (
                  <button
                    key={id}
                    onClick={() => watch(id, deep && v.level > 2 ? 3 : 2)}
                    className={'minor ' + (k.id === v.sample ? 'selected' : '')}
                  >
                    <CircleDot size={15} />
                    <span>
                      {k.tissue}
                      <small>{k.cell}</small>
                    </span>
                    <ChevronRight size={14} />
                  </button>
                )
              })}
            </div>
          )}
          {!surf && !deep && (
            <div className="block">
              <div className="row spread caption">
                Structures{' '}
                <button
                  onClick={() => {
                    results('Structures')
                    filterBy(v.sys === 'organs' || v.sys === 'pelvic' ? '' : v.sys)
                  }}
                >
                  All <ArrowUpRight size={14} />
                </button>
              </div>
              <select
                aria-label="Select structure"
                value={v.id}
                onChange={(e) => {
                  const p = index.get(e.target.value)
                  if (p) focusPart(p)
                }}
              >
                <option value="">Choose a structure</option>
                {activeList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </select>
              {!part && !v.zone && (
                <>
                  <button
                    className="link"
                    onClick={() => {
                      panel('')
                      openLayers(!layers)
                    }}
                  >
                    <SlidersHorizontal size={15} />
                    Sections and opacity
                  </button>
                  {v.sys === 'pelvic' && (
                    <button
                      className="link"
                      onClick={() => {
                        commit({ cam: { focus: [0, 0.47, 0.015], yaw: 0, pitch: -0.28, span: 0.21 } })
                        panel('')
                      }}
                    >
                      Focus pelvis →
                    </button>
                  )}
                </>
              )}
              {part && !available.length && <p>No tissue sample mapped to this structure.</p>}
            </div>
          )}
          <div className="block">
            <div className="row spread caption">
              Live physiology <i className={play ? 'dot' : 'dot idle'} />
            </div>
            <Graph t={t} seek={seek} />
            <Graph beat t={t} seek={seek} />
            <Graph
              key={s?.id || 'macro'}
              extra={
                s?.id === 'muscle'
                  ? 'Muscle activation'
                  : s?.id === 'nerve'
                    ? 'Nerve impulse'
                    : s?.id === 'gas'
                      ? 'Oxygen exchange'
                      : s?.id === 'rbc'
                        ? 'Arterial flow'
                        : !deep || s?.id === 'cardiac'
                          ? 'ECG'
                          : 'Process cycle'
              }
              t={t}
              period={s?.seconds}
              seek={seek}
            />
            <small>
              Drag a curve to change the scene time. All traces are symbolic. No patient data.
            </small>
          </div>
          <div className="block">
            <button
              className="minor"
              onClick={() => {
                if (v.sys === 'pelvic') back()
                else system('pelvic')
              }}
            >
              <Dna size={17} />
              {v.sys === 'pelvic' ? 'Return to previous view' : 'Pelvic illustration'}
              <ChevronRight size={14} />
            </button>
            <button className="minor" onClick={() => modal('Sources & limits')}>
              <Info size={17} />
              Sources & limits
              <ChevronRight size={14} />
            </button>
          </div>
          <small>SapienAtlas · Author: Monishwar M C</small><small>For study only · Awaiting medical review</small>
        </aside>
      </main>
      <div className="mobileNav">
        <button onClick={() => panel('browse')}>
          <Menu size={17} />
          Browse
        </button>
        <button onClick={() => modal('Guided tours')}>
          <BookOpen size={17} />
          Tours
        </button>
        <button onClick={() => modal('Quiz')}>
          <CircleHelp size={17} />
          Quiz
        </button>
        <button onClick={() => panel('info')}>
          <Activity size={17} />
          Inspect
        </button>
      </div>
      {!!popup && (
        <Modal close={() => modal('')} title={popup}>
          {popup === 'Section layers' && (
            <>
              <p>
                Select systems to keep visible in the section. Gold contours show surface intersections
                across the selected plane. Spatial alignment is approximate.
              </p>
              <div className="options">
                {sectionLayers.map((sys) => (
                  <label key={sys}>
                    {sysName(sys)}
                    <input
                      type="checkbox"
                      checked={!!v.layers?.includes(sys)}
                      onChange={(e) =>
                        commit({
                          layers: e.target.checked
                            ? [...(v.layers || []), sys]
                            : v.layers?.filter((a) => a !== sys),
                          id: '',
                          anchor: null,
                          level: 0,
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              <button className="primary" onClick={() => modal('')}>
                View section
              </button>
            </>
          )}
          {popup === 'Mapped sites' && deep && (
            <>
              <p>
                {s.cell} · {s.tissue}. Select one of the mapped examples to open its location. The sample
                is representative and may lie deeper than the surface or downstream of a vessel.
              </p>
              <input
                className="signal"
                aria-label="Find site"
                placeholder="Filter sites"
                value={siteFilter}
                onChange={(e) => filterSites(e.target.value)}
              />
              <p>{candidates.length} mapped sites</p>
              {candidates.map((place) => (
                <button
                  className="minor"
                  key={place.id}
                  onClick={() => {
                    const p = index.get(place.id)
                    if (p) focusPart(p)
                    else region(place.id)
                  }}
                >
                  <MapPin size={16} />
                  {place.name}
                </button>
              ))}
            </>
          )}
          {popup === 'Compare cells' && deep && (
            <>
              <p>Compare representative sites, functions and cellular structures.</p>
              <select
                className="signal"
                aria-label="Compare with"
                value={compareSample.id}
                onChange={(e) => setOther(e.target.value)}
              >
                {samples
                  .filter((x) => x.id !== s.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.cell} · {x.tissue}
                    </option>
                  ))}
              </select>
              <div className="compareCells">
                {[s, compareSample].map((k) => (
                  <article key={k.id}>
                    <h3>{k.cell}</h3>
                    <small>
                      {k.tissue} · {index.get(k.at)?.name || k.at}
                    </small>
                    <h4>{k.fn}</h4>
                    <p>{k.detail}</p>
                    <p>{k.org || 'No nucleus or mitochondria'}</p>
                    <button className="link" onClick={() => watch(k.id, 3, true)}>
                      Explore cell →
                    </button>
                    <a href={sources[k.ref]} target="_blank" rel="noreferrer">
                      Reference ↗
                    </a>
                  </article>
                ))}
              </div>
            </>
          )}
          {popup === 'Orientation' && (
            <div className="orient">
              {[
                ['Front', 0, 0],
                ['Back', Math.PI, 0],
                ['Left', Math.PI / 2, 0],
                ['Right', -Math.PI / 2, 0],
                ['Above', 0, 1.53],
                ['Below', 0, -1.53],
              ].map(([label, y, p]) => (
                <button className="minor" key={label} onClick={() => orientation(Number(y), Number(p))}>
                  {label}
                </button>
              ))}
            </div>
          )}
          {popup === 'Guided tours' && (
            <>
              <p>
                Pick a location to open a guided tissue view. Select a cell, then its organelle, or
                retrace the route.
              </p>
              {tours.map(([title, desc, id], i) => (
                <button
                  key={id}
                  className="tour"
                  onClick={() => {
                    if (i === 0) {
                      region('Left forearm')
                      watch('skin', 2)
                    } else watch(id, 2, true)
                  }}
                >
                  <b>0{i + 1}</b>
                  <span>
                    {title}
                    <small>{desc}</small>
                  </span>
                  <ArrowRight size={18} />
                </button>
              ))}
            </>
          )}
          {popup === 'Quiz' && (
            <>
              <small>
                Question {quiz + 1} of {quizzes.length}
              </small>
              <h3>{quizData[0]}</h3>
              {quizData[1].map((txt, i) => (
                <button
                  key={txt}
                  className={'tour ' + (answer >= 0 && i === quizData[2] ? 'selected' : '')}
                  onClick={() => guess(i)}
                >
                  {txt}
                  {i === answer && <Check size={17} />}
                </button>
              ))}
              {answer >= 0 && (
                <>
                  <p>
                    {answer === quizData[2]
                      ? 'Correct.'
                      : 'The answer is ' + quizData[1][quizData[2]] + '.'}{' '}
                    {byId(quizData[3])?.detail}
                  </p>
                  <button className="link" onClick={() => watch(quizData[3], 3, true)}>
                    Open this cell →
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      guess(-1)
                      question((quiz + 1) % quizzes.length)
                    }}
                  >
                    Next question
                  </button>
                </>
              )}
            </>
          )}
          {popup === 'Saved views' && (
            <>
              {!saving.length && (
                <p>
                  Use the bookmark in the viewport to save a position, selected point and playback time
                  on this device.
                </p>
              )}
              {saving.map((a, i) => (
                <div className="row spread" key={i}>
                  <button
                    className="minor"
                    onClick={() => {
                      commit(a.v)
                      seek(a.t)
                      modal('')
                    }}
                  >
                    <Bookmark size={15} />
                    {a.label} · {format(a.v.sex)}
                  </button>
                  <Button
                    label="Remove bookmark"
                    icon={X}
                    action={() => {
                      const b = saving.filter((_, j) => j !== i)
                      saved(b)
                      persist('views', b)
                    }}
                  />
                </div>
              ))}
            </>
          )}
          {popup === 'Sources & limits' && (
            <>
              <h3>SapienAtlas</h3><small>Author: Monishwar M C</small>
              <p>
                These synthetic adult models and composite anatomy are educational illustrations. The
                tissue animations are simplified and do not represent a biopsy or individual physiology.
                Zooming follows the selected surface or organ to a regional example. Cell identity and depth are illustrative. No independent medical review has been completed.
              </p>
              <a href={refUrl} target="_blank" rel="noreferrer">
                Current topic reference ↗
              </a>
              <p>
                {parts.length.toLocaleString('en-US')} geometry entries include individual parts, groups
                and constructed diagrams. {samples.length} illustrated pathways are available. Coverage
                is incomplete. Most internal anatomy is shared between references. The pelvic views
                include separate male and female organs and approximate diagrams.
              </p>
              <p>
                BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0
                International. Human Reference Atlas, Browne and colleagues, CC BY 4.0. Meshes adapted,
                simplified and aligned for this viewer.
              </p>
              <div className="row">
                <a href={reference} target="_blank" rel="noreferrer">
                  BodyParts3D
                </a>
                <a href="https://humanatlas.io/3d-reference-library" target="_blank" rel="noreferrer">
                  HRA
                </a>
                <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                  CC BY 4.0
                </a>
              </div>
              <p>
                Surface geometry and base materials from MakeHuman community assets. Synthetic facial
                textures. Study notes draw on OpenStax, Histology Guide and NHLBI.
              </p>
            </>
          )}
          {popup === 'Study tutor' && (
            <Tutor
              key={title}
              name={title}
              id={deep ? s.id : part?.id || v.sys}
              stage={phaseNow}
              context={{ part: v.id, region: v.region, level: v.level }}
              passage={text}
              refUrl={refUrl}
              enabled={f.ai && !portable}
              provider={f.provider}
              onGo={() => modal('')}
              navigate={(q) => {
                const text = q.toLowerCase().trim()
                if (deep && /^(compare|contrast)/.test(text)) {
                  const second = samples.find(
                    (k) => k.id !== s.id && text.includes(k.cell.toLowerCase()),
                  )
                  if (second) setOther(second.id)
                  modal('Compare cells')
                  return true
                }
                if (!/^(go to|show|locate|find|take me|where|open)\b/.test(text)) return false
                const part = parts.find(
                  (k) =>
                    k.name.toLowerCase() ===
                    text
                      .replace(/^(go to|show|locate|find|take me to|open) (me )?(the )?/, '')
                      .replace(/[?.]$/, ''),
                )
                if (part) {
                  focusPart(part)
                  return true
                }
                if (deep) {
                  filterSites('')
                  modal('Mapped sites')
                  return true
                }
                return false
              }}
            />
          )}
          {popup === 'Settings' && (
            <div className="options">
              {(
                [
                  ['theme', 'Appearance', ['dark', 'light', 'system']],
                  ['light', 'Lighting', ['Cinema','Studio', 'Soft', 'Side']],
                  ['graphics', 'Graphics', ['Auto', 'High', 'Eco']],
                  ['units', 'Scale', ['Metric', 'Imperial']],
                  ['provider', 'AI provider', ['auto', 'groq', 'gemini']],
                ] as const
              ).filter(([key])=>!portable||key!=='provider').map(([key, label, options]) => (
                <label key={key}>
                  {label}
                  <select
                    aria-label={label}
                    value={f[key]}
                    onChange={(e) => {
                      settings({ [key]: e.target.value })
                      if (key === 'graphics') setReady((x) => x + 1)
                    }}
                  >
                    {options.map((opt) => (
                      <option key={opt} value={opt}>
                        {format(opt)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              {(
                [
                  ['labels', 'Selection labels'],
                  ['auto', 'Rotate automatically'],
                  ['invert', 'Reverse rotation'],
                  ['reduced', 'Reduce motion'],
                  ['contrast', 'Higher contrast'],
                  ['ai', 'Enable online tutor'],
                ] as const
              ).filter(([key])=>!portable||key!=='ai').map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    type="checkbox"
                    checked={f[key]}
                    onChange={(e) => settings({ [key]: e.target.checked })}
                  />
                </label>
              ))}
              {(
                [
                  ['text', 'Text scale', 0.95, 1.25],
                  ['sensitivity', 'Zoom sensitivity', 0.5, 1.8],
                ] as const
              ).map(([key, label, min, max]) => (
                <label key={key}>
                  {label}
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step=".05"
                    value={f[key]}
                    onChange={(e) => settings({ [key]: Number(e.target.value) })}
                  />
                </label>
              ))}
              <button
                className="link"
                onClick={() => {
                  settings({ ...prefs })
                  setReady((x) => x + 1)
                }}
              >
                Reset preferences
              </button>
              <button className="link" onClick={() => modal('Sources & limits')}>
                Sources & limits →
              </button>
              <p>
                Drag to rotate. Shift-drag to pan. Scroll or pinch to zoom. Use the arrow keys, plus,
                minus, space, Enter, Backspace and Home. Press / to search.
              </p>
            </div>
          )}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}

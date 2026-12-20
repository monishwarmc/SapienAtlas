import parts from './parts.json'
export { parts }
export type Part = (typeof parts)[number]
export const index = new Map(parts.map((p) => [p.id, p]))
export type Sex = 'male' | 'female'
export const systems: Record<string, [string, string, string]> = {
  surface: [
    'Surface',
    '#76ded0',
    'Drag to orbit. Point and scroll or pinch to move from the body into living tissue. Tap a spot to see what lies beneath it.',
  ],
  skeletal: [
    'Skeletal',
    '#eedfc2',
    'Bones support the body, shield organs and provide attachment points for muscles.',
  ],
  muscular: [
    'Muscular',
    '#df8980',
    'Skeletal muscles pull on their attachments as their fibres shorten.',
  ],
  heart: [
    'Heart',
    '#fa8889',
    'Contraction raises pressure and moves blood through valves into the pulmonary and systemic circuits.',
  ],
  vascular: [
    'Blood vessels',
    '#84b4fa',
    'Arteries carry blood away from the heart. Veins return it. Exchange takes place mainly in capillaries.',
  ],
  respiratory: [
    'Respiratory',
    '#f7afa6',
    'Airways carry air to the alveoli, where gases diffuse across a thin barrier.',
  ],
  digestive: [
    'Digestive',
    '#edb57c',
    'The digestive tract breaks down food, absorbs nutrients and passes remaining material toward the rectum.',
  ],
  nervous: [
    'Nervous',
    '#ebc76e',
    'Neural circuits receive, process and transmit signals. Gold paths include schematic peripheral nerves.',
  ],
  urinary: [
    'Urinary',
    '#ea9276',
    'Kidneys regulate the composition of body fluids. Ureters carry urine to the bladder.',
  ],
  reproductive: [
    'Reproductive',
    '#e69cc0',
    'Explore the pelvic organs and their relationships. Select a structure to inspect it independently.',
  ],
  endocrine: [
    'Endocrine',
    '#6fd6bd',
    'Endocrine cells release hormones into circulation to coordinate target tissues.',
  ],
  lymphatic: [
    'Lymphoid',
    '#8cda9e',
    'Lymphoid organs support development and activation of immune cells. This view includes the spleen and thymus.',
  ],
  joints: [
    'Joints & fascia',
    '#93d4e1',
    'Ligaments support joints. Interosseous membranes connect neighbouring bones and transmit loads.',
  ],
  senses: [
    'Special senses',
    '#bba8f6',
    'Sensory organs and their nerves convert stimuli to neural signals.',
  ],
  organs: [
    'Organs together',
    '#9eafee',
    'Explore the spatial relationships of selected organs. This is a composite reference model.',
  ],
}
export const groups: Record<string, string[]> = {
  organs: [
    'heart',
    'respiratory',
    'digestive',
    'urinary',
    'endocrine',
    'reproductive',
    'lymphatic',
    'nervous',
  ],
  pelvic: ['urinary', 'reproductive'],
}
export const short = [
  'surface',
  'skeletal',
  'muscular',
  'organs',
  'heart',
  'vascular',
  'respiratory',
  'nervous',
  'digestive',
  'urinary',
  'reproductive',
  'endocrine',
  'lymphatic',
  'joints',
  'senses',
]
export type Vec = [number, number, number]
export const regions: Record<string, Vec> = {
  'Left forearm': [0.195, 0.58, 0.045],
  'Right forearm': [-0.195, 0.58, 0.045],
  'Left palm': [0.257, 0.462, 0.064],
  'Right palm': [-0.257, 0.462, 0.064],
  'Left upper arm': [0.139, 0.718, 0.041],
  'Right upper arm': [-0.139, 0.718, 0.041],
  Face: [0, 0.925, 0.083],
  Nose: [0, 0.917, 0.082],
  Lips: [0, 0.894, 0.08],
  'Left cheek': [0.024, 0.916, 0.075],
  'Right cheek': [-0.024, 0.916, 0.075],
  'Left eye': [0.0176, 0.935, 0.079],
  'Right eye': [-0.0176, 0.935, 0.079],
  'Left ear region': [0.048, 0.922, 0.015],
  'Right ear region': [-0.048, 0.922, 0.015],
  'Left finger pad': [0.277, 0.414, 0.057],
  'Right finger pad': [-0.277, 0.414, 0.057],
  'Left sole': [0.113, 0.009, 0.043],
  'Right sole': [-0.113, 0.009, 0.043],
  Scalp: [0, 0.982, 0.047],
  Neck: [0, 0.846, 0.05],
  Chest: [0, 0.752, 0.079],
  Abdomen: [0, 0.622, 0.077],
  Back: [0, 0.7, -0.04],
  Pelvis: [0, 0.496, 0.06],
  'Left thigh': [0.08, 0.365, 0.055],
  'Right thigh': [-0.08, 0.365, 0.055],
  'Left knee': [0.094, 0.269, 0.038],
  'Right knee': [-0.094, 0.269, 0.038],
  'Left lower leg': [0.104, 0.174, 0.042],
  'Right lower leg': [-0.104, 0.174, 0.042],
  'Left foot': [0.112, 0.038, 0.07],
  'Right foot': [-0.112, 0.038, 0.07],
}
export function identify([x, y, z]: Vec, mesh: string, normalZ: number) {
  const side = x > 0 ? 'Left ' : 'Right ',
    a = Math.abs(x)
  if (mesh === 'Fabric') return y > 0.64 ? 'Chest covering' : 'Pelvic covering'
  if (mesh === 'Hair' || mesh === 'Strands' || y > 0.975) return 'Scalp'
  if (mesh === 'Eyes' || mesh === 'Cornea') return side + 'eye'
  if (mesh === 'Brows' || mesh === 'Lashes') return side + 'hair follicle'
  if (y > 0.864) {
    if (a > 0.039 && y > 0.895 && y < 0.948 && z < 0.048) return side + 'ear region'
    if (z < 0.004 || (normalZ < -0.52 && z < 0.03)) return 'Scalp'
    if (a < 0.014 && Math.abs(y - 0.8946) < 0.0046) return 'Lips'
    if (a < 0.008 && y > 0.904 && y < 0.935) return 'Nose'
    if (a > 0.009 && y > 0.897 && y < 0.93) return side + 'cheek'
    return 'Face'
  }
  if (y > 0.83) return 'Neck'
  if (a > (y < 0.49 ? 0.179 : 0.124) && y > 0.35) {
    if (y > 0.646) return side + 'upper arm'
    if (y > 0.498) return side + 'forearm'
    if (y > 0.474) return side + 'wrist'
    return side + (normalZ > 0.19 ? (y < 0.435 ? 'finger pad' : 'palm') : 'hand')
  }
  if (y > 0.565) return z < 0 && normalZ < 0 ? 'Back' : y > 0.684 ? 'Chest' : 'Abdomen'
  if (y > 0.47) return 'Pelvis'
  return side + (y > 0.299 ? 'thigh' : y > 0.245 ? 'knee' : y > 0.07 ? 'lower leg' : y < 0.015 ? 'sole' : 'foot')
}
export type Anchor = {
  normal?: Vec
  beneath?: string[]
  quality?: string
  sex: Sex
  mesh: string
  tri: number[]
  b: Vec
  pos: Vec
  region: string
}
export type Camera = { focus: Vec; span: number; yaw: number; pitch: number }
export const home = (): Camera => ({ focus: [0, 0.455, 0.025], span: 1.33, yaw: 0, pitch: 0 })
export type View = {
  mag?: number
  habitat?: string
  cellIndex?: number
  pan?: [number, number]
  entrySpan?: number
  orbit?: [number, number]
  zone?: string
  layers?: string[]
  side?: number
  origin?: Camera
  sex: Sex
  compare: boolean
  sys: string
  id: string
  region: string
  anchor: Anchor | null
  cam: Camera
  level: number
  sample: string
  isolated: boolean
  hide: string[]
  opacity: number
  cut: string
  depth: number
  context: boolean
}
export const initial = (): View => ({
  mag: 0,
  habitat: '', cellIndex: 0, pan: [0, 0], entrySpan: 0.055,
  orbit: [0, 0],
  zone: undefined,
  layers: undefined,
  side: 1,
  origin: undefined,
  sex: 'male',
  compare: false,
  sys: 'surface',
  id: '',
  region: '',
  anchor: null,
  cam: home(),
  level: 0,
  sample: '',
  isolated: false,
  hide: [],
  opacity: 1,
  cut: 'off',
  depth: 0,
  context: true,
})
export const prefs = {
  theme: 'dark',
  light: 'Cinema',
  auto: false,
  invert: false,
  sensitivity: 1,
  labels: true,
  graphics: 'Auto',
  reduced: false,
  speed: 1,
  contrast: false,
  text: 1,
  units: 'Metric',
  ai: false,
  provider: 'auto',
}
export type Settings = typeof prefs
export function matches(p: Part, sex: Sex, s: string) {
  if (p.sex && p.sex !== sex) return false
  if (s === 'heart')
    return (
      p.systems.includes('heart') ||
      [
        'FMA3736',
        'FMA3768',
        'FMA4720',
        'FMA8612',
        'FMA49911',
        'FMA49913',
        'FMA49914',
        'FMA49916',
      ].includes(p.id)
    )
  if (s === 'organs') return !!groups.organs.find((x) => p.systems.includes(x))
  if (s === 'pelvic')
    return (
      p.systems.includes('reproductive') ||
      /bladder|urethra|rectum|levator ani|coccygeus|hip bone|sacrum|pudendal/i.test(p.name)
    )
  return p.systems.includes(s)
}
export const center = (p: Part) => p.lo.map((x, i) => x + p.size[i] / 2) as Vec
export const phase = (t: number, period: number) => (((t % period) + period) % period) / period
export const inhale = (t: number) => {
  const x = phase(t, 5)
  return 0.5 - 0.5 * Math.cos(Math.PI * (x < 0.4 ? x / 0.4 : (1 - x) / 0.6))
}
export const pulse = (t: number) => {
  const u = phase(t, 5 / 6)
  return u < 0.42 ? Math.sin((Math.PI * u) / 0.42) ** 2 : 0
}
export const blink = (t: number) =>
  [1.31, 4.95, 8.24].reduce((v, start) => {
    const u = (t % 10) - start
    return Math.max(v, Math.min(1, u * 10, (0.275 - u) / 0.13))
  }, 0)
export const chooseColor = (p: Part) =>
  p.systems[0] === 'endocrine'
    ? '#be7861'
    : p.systems[0] === 'lymphatic'
      ? '#914652'
      : p.systems[0] === 'nervous'
        ? /nerve/i.test(p.name)
          ? '#dfbd77'
          : '#dfb89f'
        : p.systems[0] === 'digestive' && /tooth|incisor/i.test(p.name)
          ? '#f8edd9'
          : p.systems.includes('vascular') ||
              /trunk of right coronary|coronary sinus|cardiac vein|veins of left ventricle/i.test(p.name)
            ? /vein|venous|vena cava|coronary sinus/i.test(p.name)
              ? '#714867'
              : '#c75247'
            : /kidney/i.test(p.name)
              ? '#b05d58'
              : /liver/i.test(p.name)
                ? '#ae5149'
                : /bronch|trachea|ureter/.test(p.name.toLowerCase())
                  ? '#ebe2bd'
                  : p.systems[0] === 'heart'
                    ? '#a9423a'
                    : systems[p.systems[0]]?.[1] || '#bed2dd'
export const zones: Record<string, { focus: Vec; span: number }> = {
  Heart: { focus: [0.012, 0.762, 0.034], span: 0.157 },
  Thorax: { focus: [0, 0.746, 0.021], span: 0.365 },
  Head: { focus: [0, 0.926, 0.028], span: 0.219 },
  Abdomen: { focus: [0, 0.613, 0.015], span: 0.348 },
  Pelvis: { focus: [0, 0.493, 0.012], span: 0.276 },
  'Left forearm': { focus: [0.193, 0.568, 0.013], span: 0.271 },
  'Right forearm': { focus: [-0.193, 0.568, 0.013], span: 0.271 },
  'Left knee': { focus: [0.095, 0.254, 0.012], span: 0.193 },
}
export const sectionLayers = [
  'skeletal',
  'muscular',
  'heart',
  'respiratory',
  'digestive',
  'vascular',
  'nervous',
  'urinary',
  'reproductive',
  'lymphatic',
  'endocrine',
]
export const sectionAxis = (cut: string) => (cut === 'Sagittal' ? 0 : cut === 'Axial' ? 1 : 2)
export const crossPose = (cut: string, side = 1) => ({
  yaw: cut === 'Sagittal' ? (side * Math.PI) / 2 : cut === 'Coronal' && side < 0 ? Math.PI : 0,
  pitch: cut === 'Axial' ? 1.53 * side : 0,
})

import { useState, useEffect } from 'react'
import { Pause, Play, SkipForward, RotateCcw, HeartPulse, Wind } from 'lucide-react'
import { inhale, pulse, phase } from '../core/body'
const traces = [
  'ECG',
  'Arterial flow',
  'Oxygen exchange',
  'Muscle activation',
  'Nerve impulse',
  'Process cycle',
]
function signal(name: string, t: number, period: number) {
  const u = phase(t, period)
  const peak = (x: number, w: number) => Math.exp(-(((u - x) / w) ** 2))
  switch (name) {
    case 'ECG':
      return (
        0.29 +
        0.095 * peak(0.79, 0.044) -
        0.11 * peak(0.018, 0.014) +
        0.68 * peak(0.047, 0.016) -
        0.21 * peak(0.078, 0.019) +
        0.22 * peak(0.35, 0.077)
      )
    case 'Arterial flow':
      return 0.15 + 0.74 * pulse(t - 0.055) + 0.13 * peak(0.51, 0.061)
    case 'Oxygen exchange':
      return 0.56 + 0.24 * inhale(t - 0.62)
    case 'Muscle activation':
      return Math.pow(Math.max(0, Math.sin((u - 0.19) * 4.5)), 2)
    case 'Nerve impulse':
      return 0.24 + 0.74 * peak(0.5, 0.071) - 0.18 * peak(0.63, 0.095)
    default:
      return u
  }
}
export function Graph({
  t,
  beat,
  seek,
  extra,
  period = 5,
}: {
  t: number
  beat?: boolean
  extra?: string
  period?: number
  seek: (x: number) => void
}) {
  const [selected, choose] = useState(extra || 'ECG')
  const p = extra
      ? selected === 'Process cycle'
        ? period
        : selected === 'Oxygen exchange'
          ? 5
          : selected === 'Muscle activation' || selected === 'Nerve impulse'
            ? 3
            : 5 / 6
      : beat
        ? 5 / 6
        : 5,
    span = p === 5 / 6 ? 2.5 : p,
    fn = extra ? (time: number) => signal(selected, time, p) : beat ? pulse : inhale
  const gradient = extra ? 'aux' : beat ? 'beat' : 'lungs'
  const v = phase(t, span),
    x = 5 + 218 * v,
    y = 41 - 31 * fn(t),
    color = extra ? '#c5a5ff' : beat ? '#ff8796' : '#56d4ca'
  const points = Array.from({ length: 161 }, (_, i) =>
    [5 + (i / 160) * 218, 41 - fn((i / 160) * span) * 31].map((n) => n.toFixed(3)).join(','),
  ).join(' ')
  const drag = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    seek(
      Math.floor(t / span) * span +
        Math.max(0, Math.min(0.999, (((e.clientX - r.left) / r.width) * 228 - 5) / 218)) * span,
    )
  }
  return (
    <div className="wave">
      <div className="row spread">
        {extra ? (
          <select
            className="signal"
            value={selected}
            aria-label="Physiology trace"
            onChange={(e) => choose(e.target.value)}
          >
            {traces.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : (
          <>
            <span style={{ color }}>
              {beat ? <HeartPulse size={17} /> : <Wind size={17} />} {beat ? 'Cardiac' : 'Respiration'}
            </span>
            <b>
              {beat ? '72' : '12'} <small>{beat ? 'beats' : 'breaths'}/min</small>
            </b>
          </>
        )}
      </div>
      <svg
        viewBox="0 0 228 48"
        role="slider"
        tabIndex={0}
        aria-label={extra ? 'Seek ' + selected : beat ? 'Seek cardiac cycle' : 'Seek breathing cycle'}
        aria-valuenow={Number((v * span).toFixed(2))}
        aria-valuemin={0}
        aria-valuemax={span}
        onKeyDown={(e) => {
          if (e.key.startsWith('Arrow')) {
            e.stopPropagation()
            seek(t + (e.key === 'ArrowLeft' ? -0.05 : 0.05))
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e)
        }}
      >
        <defs>
          <linearGradient id={'g' + gradient} x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".27" />
            <stop offset="1" stopColor={color} stopOpacity=".01" />
          </linearGradient>
        </defs>
        <path
          d="M5 41H223M5 25H223M5 9H223M59 7V45M114 7V45M168 7V45"
          stroke="currentColor"
          opacity=".14"
          strokeDasharray="2 3"
        />
        <polygon points={'5,42 ' + points + ' 223,42'} fill={'url(#g' + gradient + ')'} />
        <polyline points={points} stroke={color} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
        <path d={`M${x.toFixed(3)} 4v41`} stroke={color} strokeOpacity=".67" />
        <circle
          cx={x.toFixed(3)}
          cy={y.toFixed(3)}
          r="3.4"
          fill={color}
          stroke="#183345"
          strokeWidth="1.4"
        />
      </svg>
      <div className="row spread">
        <small>
          {extra
            ? 'Illustrative · relative'
            : beat
              ? phase(t, p) < 0.42
                ? 'Contraction'
                : 'Relaxation'
              : phase(t, p) < 0.4
                ? 'Inhaling'
                : 'Exhaling'}
        </small>
        <small>{span} s</small>
      </div>
    </div>
  )
}
export function Controls({
  t,
  play,
  toggle,
  seek,
  speed,
  setSpeed,
}: {
  t: number
  play: boolean
  toggle: () => void
  seek: (t: number) => void
  speed: number
  setSpeed: (v: number) => void
}) {
  return (
    <div className="player row">
      <button title="Replay" aria-label="Replay" onClick={() => seek(0)}>
        <RotateCcw size={16} />
      </button>
      <button className="play" title={play ? 'Pause' : 'Play'} onClick={toggle}>
        {play ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
      </button>
      <button title="Step forward" onClick={() => seek(t + 0.05)}>
        <SkipForward size={16} />
      </button>
      <input
        type="range"
        min="0"
        max="30"
        step=".01"
        value={t % 30}
        aria-label="Timeline in seconds"
        onChange={(e) => seek(Number(e.target.value))}
      />
      <span className="clock">{(t % 30).toFixed(1)} s</span>
      <select
        aria-label="Playback speed"
        value={speed}
        onChange={(e) => setSpeed(Number(e.target.value))}
      >
        {[0.1, 0.25, 0.5, 1, 1.5, 2].map((k) => (
          <option value={k} key={k}>
            {k}×
          </option>
        ))}
      </select>
    </div>
  )
}
export function Modal({
  close,
  title,
  children,
}: {
  close: () => void
  title: string
  children: React.ReactNode
}) {
  useEffect(() => {
    document.body.classList.add('modalOpen')
    return () => document.body.classList.remove('modalOpen')
  }, [])
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section className="dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row spread">
          <h2>{title}</h2>
          <button aria-label="Close" className="exit" onClick={close}>
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}
export function Tutor({
  id,
  passage,
  enabled,
  provider,
  name,
  refUrl,
  stage,
  onGo,
  navigate,
  context,
}: {
  id: string
  passage: string
  enabled: boolean
  provider: string
  name: string
  refUrl: string
  stage: string
  context: { part: string; region: string; level: number }
  navigate: (q: string) => boolean
  onGo: () => void
}) {
  const [value, set] = useState('How does this work?'),
    [reply, answer] = useState(''),
    [status, update] = useState(''),
    [pending, wait] = useState(false)
  async function ask() {
    if (navigate(value)) return
    if (!enabled || location.protocol === 'file:' || !navigator.onLine) {
      update('Offline atlas')
      answer(passage)
      return
    }
    wait(true)
    update('Checking sources…')
    try {
      const r = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, stage, q: value, provider, context }),
      })
      const data = await r.json()
      answer(data.text || passage)
      update(data.status || 'Offline atlas')
    } catch {
      update('Offline atlas')
      answer(passage)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <p className="kicker">{name}</p>
      <p>
        {enabled && typeof location !== 'undefined' && location.protocol !== 'file:'
          ? 'The selected topic and question can be sent to a configured provider.'
          : 'Local study notes are available. Online tutoring requires the server and an enabled connection.'}{' '}
        Keep questions general and omit personal or patient information.
      </p>
      <textarea
        value={value}
        maxLength={320}
        aria-label="Question"
        onChange={(e) => set(e.target.value)}
      />
      <button className="primary" disabled={pending || !value.trim()} onClick={ask}>
        Ask about this topic
      </button>
      {status && (
        <article>
          <b>{status}</b>
          <p>{reply}</p>
          {refUrl && (
            <a href={refUrl} target="_blank" rel="noreferrer">
              Read the reference ↗
            </a>
          )}
          <button className="link" onClick={onGo}>
            Return to this location →
          </button>
        </article>
      )}
    </>
  )
}

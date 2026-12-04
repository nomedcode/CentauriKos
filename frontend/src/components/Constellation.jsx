import { useEffect, useMemo, useRef } from 'react'
import { Box } from '@mui/material'
import { LITE } from '../perf'

// Stylised Centaurus constellation (x/y approximate the real stick figure,
// z is an artistic depth so it reads as a 3D object while it slowly spins).
// [key, x, y, z, radius, name]
const STARS = [
  ['alpha', 340, 262, 40, 3.4, 'α Centauri · Rigil Kentaurus'],
  ['beta', 304, 270, -30, 3, 'β Centauri · Hadar'],
  ['eps', 268, 222, 10, 2.1, 'ε Centauri'],
  ['zeta', 262, 182, -50, 1.9, 'ζ Centauri'],
  ['gamma', 214, 198, 30, 2.1, 'γ Centauri · Muhlifain'],
  ['delta', 178, 176, -20, 1.9, 'δ Centauri'],
  ['sigma', 200, 216, 60, 1.3, 'σ Centauri'],
  ['pi', 150, 200, 20, 1.4, 'π Centauri'],
  ['lambda', 118, 240, -60, 1.4, 'λ Centauri'],
  ['eta', 302, 150, 50, 1.9, 'η Centauri'],
  ['kappa', 334, 176, -10, 1.5, 'κ Centauri'],
  ['mu', 262, 138, 20, 1.7, 'μ Centauri'],
  ['nu', 250, 120, -40, 1.6, 'ν Centauri'],
  ['theta', 292, 60, 30, 2.3, 'θ Centauri · Menkent'],
  ['iota', 218, 78, -30, 1.9, 'ι Centauri'],
]
const LINES = [
  ['alpha', 'beta'], ['beta', 'eps'], ['eps', 'gamma'], ['gamma', 'delta'], ['delta', 'pi'], ['pi', 'lambda'], ['gamma', 'sigma'],
  ['eps', 'zeta'], ['zeta', 'mu'], ['mu', 'nu'], ['nu', 'theta'], ['nu', 'iota'], ['zeta', 'eta'], ['eta', 'kappa'],
]
const GOLD = '#d4a24c'
const CX = 230
const CY = 165
const FOCAL = 520

// Deterministic background dust spread through a 3D volume.
const rand = (i, n) => (Math.sin(i * 9301 + n * 49297) + 1) / 2
const DUST = Array.from({ length: 54 }, (_, i) => [rand(i, 1) * 420 - 210 + CX, rand(i, 2) * 320 - 160 + CY, rand(i, 3) * 300 - 150, 0.4 + rand(i, 4) * 0.8, rand(i, 5) * 4])

function project(x, y, z, yaw, pitch) {
  const dx = x - CX
  const dy = y - CY
  const x1 = dx * Math.cos(yaw) + z * Math.sin(yaw)
  const z1 = -dx * Math.sin(yaw) + z * Math.cos(yaw)
  const y2 = dy * Math.cos(pitch) - z1 * Math.sin(pitch)
  const z2 = dy * Math.sin(pitch) + z1 * Math.cos(pitch)
  const s = FOCAL / (FOCAL - z2)
  return { x: CX + x1 * s, y: CY + y2 * s, s, depth: Math.min(1, Math.max(0, (z2 + 160) / 320)) }
}

// Everything that changes while spinning, for a given time t. Shared by the first render and the animation loop.
function frame(t, speed) {
  const yaw = Math.sin(t * speed) * 0.9 + t * speed * 0.35
  const pitch = 0.32 + Math.sin(t * speed * 0.7) * 0.12
  const pos = Object.fromEntries(STARS.map(([k, x, y, z]) => [k, project(x, y, z, yaw, pitch)]))
  const dust = DUST.map(([x, y, z]) => project(x, y, z, yaw * 0.6, pitch))
  return { pos, dust }
}
const lineStyle = (p, q) => ({ opacity: 0.25 + ((p.depth + q.depth) / 2) * 0.5, width: 0.6 + ((p.s + q.s) / 2 - 1) * 1.5 + 0.2 })
const haloR = (r, s) => r * s * (r > 2.8 ? 6 : 4)
const haloOpacity = (r, depth) => (r > 2.8 ? 0.45 : 0.18) * (0.5 + depth)

const FRAME_MS = 1000 / 30 // a slow drift looks the same at 30 fps and costs half

export default function Constellation({ sx, dust = true, labels = true, opacity = 1, spin = true, speed = 0.18 }) {
  const ref = useRef(null)
  const animate = spin && !LITE
  const { pos, dust: dustPos } = useMemo(() => frame(0, speed), [speed])

  // Idle 3D spin. Writes SVG attributes directly instead of re-rendering React every frame,
  // and only runs while the constellation is on screen and the tab is visible.
  useEffect(() => {
    const svg = ref.current
    if (!animate || !svg) return
    const stars = [...svg.querySelectorAll('.star')].map((g) => g.children)
    const lines = [...svg.querySelectorAll('line')]
    const dots = [...svg.querySelectorAll('.dust circle')]
    let raf = 0, t = 0, last = 0

    const draw = () => {
      const f = frame(t, speed)
      STARS.forEach(([k, , , , r], i) => {
        const p = f.pos[k]
        const [halo, core, hit, label] = stars[i]
        halo.setAttribute('cx', p.x); halo.setAttribute('cy', p.y); halo.setAttribute('r', haloR(r, p.s)); halo.setAttribute('opacity', haloOpacity(r, p.depth))
        core.setAttribute('cx', p.x); core.setAttribute('cy', p.y); core.setAttribute('r', r * p.s); core.setAttribute('opacity', 0.5 + p.depth * 0.5)
        hit.setAttribute('cx', p.x); hit.setAttribute('cy', p.y)
        if (label) { label.setAttribute('x', p.x + 8); label.setAttribute('y', p.y - 8) }
      })
      LINES.forEach(([a, b], i) => {
        const p = f.pos[a], q = f.pos[b], s = lineStyle(p, q)
        const el = lines[i]
        el.setAttribute('x1', p.x); el.setAttribute('y1', p.y); el.setAttribute('x2', q.x); el.setAttribute('y2', q.y)
        el.setAttribute('stroke-opacity', s.opacity); el.setAttribute('stroke-width', s.width)
      })
      dots.forEach((el) => {
        const i = +el.dataset.i
        const p = f.dust[i]
        el.setAttribute('cx', p.x); el.setAttribute('cy', p.y); el.setAttribute('r', DUST[i][3] * p.s)
      })
    }
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = now - last
      if (dt < FRAME_MS) return
      t += Math.min(0.05, dt / 1000)
      last = now
      draw()
    }
    const start = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }
    let visible = false
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop() })
    const onVis = () => (document.hidden || !visible ? stop() : start())
    io.observe(svg)
    document.addEventListener('visibilitychange', onVis)
    return () => { stop(); io.disconnect(); document.removeEventListener('visibilitychange', onVis) }
  }, [animate, speed])

  return (
    <Box
      ref={ref}
      component="svg"
      viewBox="0 0 400 300"
      sx={{
        display: 'block', overflow: 'visible', opacity,
        '& .star': { transformBox: 'fill-box', transformOrigin: 'center', cursor: labels ? 'pointer' : 'default' },
        '& .star text': { opacity: 0, transition: 'opacity .25s', pointerEvents: 'none' },
        '& .star:hover text': { opacity: 1 },
        '& .star:hover .halo': { opacity: 0.6 },
        ...sx,
      }}
    >
      <defs>
        <radialGradient id="cen-glow">
          <stop offset="0%" stopColor={GOLD} stopOpacity="0.9" />
          <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Dust twinkles in three groups (3 animations instead of one per dot); still on lite devices. */}
      {dust && [0, 1, 2].map((g) => (
        <g key={g} className="dust" style={animate ? { animation: `twinkle ${3.5 + g}s ease-in-out ${g * 1.2}s infinite` } : undefined}>
          {DUST.map(([, , , r], i) => i % 3 === g && (
            <circle key={i} data-i={i} cx={dustPos[i].x} cy={dustPos[i].y} r={r * dustPos[i].s} fill="#fff" opacity={0.25 + dustPos[i].depth * 0.6} />
          ))}
        </g>
      ))}

      {LINES.map(([a, b], i) => {
        const p = pos[a]
        const q = pos[b]
        const s = lineStyle(p, q)
        return (
          <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} pathLength="1" stroke={GOLD} strokeOpacity={s.opacity} strokeWidth={s.width} strokeLinecap="round"
            style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: `drawLine 1.1s ease-out ${0.4 + i * 0.12}s forwards` }} />
        )
      })}

      {STARS.map(([k, , , , r, name], i) => {
        const p = pos[k]
        const rr = r * p.s
        return (
          <g key={k} className="star" style={{ animation: `starIn .5s ease-out ${0.2 + i * 0.07}s both` }}>
            <circle className="halo" cx={p.x} cy={p.y} r={haloR(r, p.s)} fill="url(#cen-glow)" opacity={haloOpacity(r, p.depth)} style={{ transition: 'opacity .25s' }} />
            <circle cx={p.x} cy={p.y} r={rr} fill="#fff" opacity={0.5 + p.depth * 0.5} />
            <circle cx={p.x} cy={p.y} r={10} fill="transparent" />
            {labels && <text x={p.x + 8} y={p.y - 8} fill="#fff" fontSize="9" fontFamily="Figtree, sans-serif" fontWeight="600">{name}</text>}
          </g>
        )
      })}
    </Box>
  )
}

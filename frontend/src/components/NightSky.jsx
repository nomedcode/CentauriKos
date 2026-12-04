import { Box } from '@mui/material'
import { LITE } from '../perf'

// Layered night-sky backdrop: deep navy base, drifting nebula glows,
// two parallax star layers, a soft vignette and an occasional shooting star.
// Place inside a `position: relative; overflow: hidden` parent.
const stars = (size, color, density) =>
  Array.from({ length: density }, (_, i) => {
    const x = ((Math.sin(i * 12.9898 + size) * 43758.5453) % 1 + 1) % 1
    const y = ((Math.sin(i * 78.233 + size) * 12345.6789) % 1 + 1) % 1
    return `radial-gradient(${size}px ${size}px at ${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%, ${color}, transparent)`
  }).join(',')

const SMALL = stars(1, 'rgba(255,255,255,0.75)', 70)
const BIG = stars(1.6, 'rgba(255,255,255,0.95)', 22)

// Soft glows are radial gradients rather than CSS blur filters: same look, no per-frame filter work.
// Only transform/opacity are animated so the GPU can composite them; lite devices get a still sky.
const blob = (color, size, pos, duration, delay = 0) => ({
  position: 'absolute', width: size * 1.6, height: size * 1.6, borderRadius: '50%',
  background: `radial-gradient(circle, ${color} 0%, transparent 62%)`, ...pos,
  ...(LITE ? {} : { animation: `drift ${duration}s ease-in-out ${delay}s infinite`, willChange: 'transform' }),
})
const twinkle = (duration, delay = 0) => (LITE ? {} : { animation: `twinkle ${duration}s ease-in-out ${delay}s infinite`, willChange: 'opacity' })

export default function NightSky({ shooting = true }) {
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', background: 'linear-gradient(140deg, #1f2a4d 0%, #141c35 45%, #0b1122 100%)' }}>
      <Box sx={blob('rgba(212,162,76,0.38)', 420, { right: '-16%', top: '-55%' }, 22)} />
      <Box sx={blob('rgba(88,110,230,0.35)', 480, { left: '-22%', bottom: '-75%' }, 26, -6)} />
      <Box sx={blob('rgba(150,90,200,0.22)', 360, { left: '28%', top: '-60%' }, 30, -12)} />
      <Box sx={{ position: 'absolute', inset: 0, backgroundImage: SMALL, ...twinkle(6) }} />
      <Box sx={{ position: 'absolute', inset: 0, backgroundImage: BIG, ...twinkle(4, 1.5) }} />
      <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, transparent 40%, rgba(5,8,18,0.55) 100%)' }} />
      {shooting && !LITE && [0, 7].map((delay) => (
        <Box key={delay} sx={{
          position: 'absolute', top: delay ? '10%' : '-5%', right: delay ? '30%' : '8%', width: 120, height: '1.5px', borderRadius: 99,
          background: 'linear-gradient(90deg, rgba(255,255,255,0.9), transparent)', opacity: 0,
          animation: `shoot 14s ease-out ${delay + 2}s infinite`,
        }} />
      ))}
    </Box>
  )
}

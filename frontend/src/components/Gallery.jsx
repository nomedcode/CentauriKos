import { useCallback, useEffect, useRef, useState } from 'react'
import { Box, Button, Dialog, Icon, IconButton, Stack, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import GridViewIcon from '@mui/icons-material/GridView'

const navBtn = {
  position: 'absolute', top: '50%', transform: 'translateY(-50%)', color: '#fff', bgcolor: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(6px)',
  width: 48, height: 48, '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' },
}

function Lightbox({ photos, index, onClose, onChange }) {
  const open = index !== null
  const strip = useRef(null)
  const go = useCallback((d) => onChange((index + d + photos.length) % photos.length), [index, photos.length, onChange])

  useEffect(() => {
    if (!open) return
    const key = (e) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open, go])

  useEffect(() => {
    strip.current?.children[index]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [index])

  // Basic swipe support on touch screens.
  const touch = useRef(0)
  return (
    <Dialog fullScreen open={open} onClose={onClose} slotProps={{ paper: { sx: { bgcolor: 'rgba(10,14,26,0.97)', color: '#fff' } } }}>
      {open && (
        <Stack sx={{ height: '100%' }}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5 }}>
            <Typography sx={{ fontWeight: 600, opacity: 0.85 }}>{index + 1} / {photos.length}</Typography>
            <IconButton onClick={onClose} sx={{ color: '#fff' }} aria-label="Tutup"><CloseIcon /></IconButton>
          </Stack>
          <Box
            sx={{ flex: 1, position: 'relative', display: 'grid', placeItems: 'center', minHeight: 0, px: { xs: 0, md: 10 } }}
            onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
            onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1) }}
          >
            <Box key={index} component="img" src={photos[index].path} alt="" sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: { md: 2 }, animation: 'fadeUp .35s ease' }} />
            {photos.length > 1 && (
              <>
                <IconButton onClick={() => go(-1)} sx={{ ...navBtn, left: 16, display: { xs: 'none', md: 'inline-flex' } }} aria-label="Sebelumnya"><ChevronLeftIcon /></IconButton>
                <IconButton onClick={() => go(1)} sx={{ ...navBtn, right: 16, display: { xs: 'none', md: 'inline-flex' } }} aria-label="Berikutnya"><ChevronRightIcon /></IconButton>
              </>
            )}
          </Box>
          <Stack ref={strip} direction="row" spacing={1} sx={{ p: 2, overflowX: 'auto', justifyContent: { md: 'center' }, scrollbarWidth: 'none' }}>
            {photos.map((p, i) => (
              <Box key={p.id ?? i} component="img" src={p.path} onClick={() => onChange(i)} sx={{
                width: 84, height: 60, objectFit: 'cover', borderRadius: 1.5, cursor: 'pointer', flexShrink: 0, transition: 'all .2s',
                opacity: i === index ? 1 : 0.45, outline: i === index ? '2px solid #d4a24c' : 'none', outlineOffset: 2, '&:hover': { opacity: 1 },
              }} />
            ))}
          </Stack>
        </Stack>
      )}
    </Dialog>
  )
}

const tileSx = {
  position: 'relative', overflow: 'hidden', cursor: 'pointer', bgcolor: 'grey.200',
  '& img': { width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .6s cubic-bezier(.2,.7,.2,1), filter .3s' },
  '&:hover img': { transform: 'scale(1.06)', filter: 'brightness(0.88)' },
}

export default function Gallery({ photos, alt }) {
  const [index, setIndex] = useState(null)
  const [slide, setSlide] = useState(0)

  if (!photos.length) {
    return (
      <Box sx={{ height: 320, borderRadius: 5, bgcolor: 'grey.200', display: 'grid', placeItems: 'center', color: 'grey.500' }}>
        <Icon sx={{ fontSize: 64 }}>apartment</Icon>
      </Box>
    )
  }

  const shown = photos.slice(0, 5)
  const layout = shown.length >= 5
    ? { gridTemplateColumns: '2fr 1fr 1fr', gridTemplateRows: '1fr 1fr', first: { gridRow: '1 / 3' } }
    : shown.length >= 3
      ? { gridTemplateColumns: '2fr 1fr', gridTemplateRows: '1fr 1fr', first: { gridRow: '1 / 3' } }
      : { gridTemplateColumns: `repeat(${shown.length}, 1fr)`, gridTemplateRows: '1fr', first: {} }
  const cells = shown.length >= 5 ? shown : shown.length >= 3 ? shown.slice(0, 3) : shown

  return (
    <>
      {/* Desktop mosaic */}
      <Box sx={{ position: 'relative', display: { xs: 'none', sm: 'grid' }, gap: 1, height: { sm: 340, md: 440 }, borderRadius: 5, overflow: 'hidden', boxShadow: '0 30px 60px -12px rgba(28,37,65,0.35), 0 18px 36px -18px rgba(0,0,0,0.3)', gridTemplateColumns: layout.gridTemplateColumns, gridTemplateRows: layout.gridTemplateRows }}>
        {cells.map((p, i) => (
          <Box key={p.id ?? i} onClick={() => setIndex(i)} sx={{ ...tileSx, ...(i === 0 ? layout.first : {}) }}>
            <img src={p.path} alt={i === 0 ? alt : ''} />
          </Box>
        ))}
        <Button onClick={() => setIndex(0)} startIcon={<GridViewIcon />} sx={{
          position: 'absolute', right: 16, bottom: 16, bgcolor: 'glass.main', color: 'text.primary', fontWeight: 600, borderRadius: 999, px: 2,
          boxShadow: '0 4px 14px rgba(0,0,0,0.18)', backdropFilter: 'blur(6px)', '&:hover': { bgcolor: 'background.paper', transform: 'translateY(-1px)' },
        }}>
          Lihat semua {photos.length} foto
        </Button>
      </Box>

      {/* Mobile swipe carousel */}
      <Box sx={{ display: { xs: 'block', sm: 'none' }, position: 'relative', borderRadius: 4, overflow: 'hidden', boxShadow: '0 20px 40px -12px rgba(28,37,65,0.35)' }}>
        <Box
          onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          sx={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}
        >
          {photos.map((p, i) => (
            <Box key={p.id ?? i} component="img" src={p.path} onClick={() => setIndex(i)} sx={{ width: '100%', flexShrink: 0, aspectRatio: '4 / 3', objectFit: 'cover', scrollSnapAlign: 'start' }} />
          ))}
        </Box>
        <Box sx={{ position: 'absolute', right: 12, bottom: 12, px: 1.25, py: 0.25, borderRadius: 999, bgcolor: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 12, fontWeight: 600 }}>
          {slide + 1} / {photos.length}
        </Box>
      </Box>

      <Lightbox photos={photos} index={index} onClose={() => setIndex(null)} onChange={setIndex} />
    </>
  )
}

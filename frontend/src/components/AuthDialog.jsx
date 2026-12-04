import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, ButtonBase, Chip, CircularProgress, Dialog, DialogContent, Icon, IconButton, InputAdornment, Link, Stack, Step, StepLabel, Stepper, TextField, Typography, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import CloseIcon from '@mui/icons-material/Close'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CheckIcon from '@mui/icons-material/Check'
import Visibility from '@mui/icons-material/VisibilityOutlined'
import VisibilityOff from '@mui/icons-material/VisibilityOffOutlined'
import { api, KOS_TYPES } from '../api'
import { homeFor, useAuth } from '../auth'
import { LogoMark } from './Logo'
import NightSky from './NightSky'
import { LITE } from '../perf'

const EASE = 'cubic-bezier(.2,.7,.2,1)'

// Children fade up one after another.
const stagger = {
  '& > *': { animation: `fadeUp .45s ${EASE} both` },
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`& > *:nth-of-type(${i + 1})`, { animationDelay: `${80 + i * 55}ms` }])),
}

function SubmitButton({ loading, done, loadingText, children }) {
  return (
    <Button type="submit" variant="contained" size="large" disabled={loading || done} sx={{
      position: 'relative', overflow: 'hidden', py: 1.4, borderRadius: 3, fontWeight: 700, fontSize: 16,
      transition: 'transform .15s, box-shadow .2s, background-color .3s',
      '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 12px 26px rgba(28,37,65,0.30)' },
      '&:active': { transform: 'scale(0.98)' },
      '&::after': { content: '""', position: 'absolute', top: 0, bottom: 0, left: 0, width: '40%', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)', transform: 'translateX(-120%) skewX(-20deg)' },
      '&:hover::after': { animation: 'shine .9s ease' },
      '&.Mui-disabled': { color: done ? '#fff' : 'primary.contrastText', bgcolor: done ? 'success.main' : 'primary.main', opacity: done ? 1 : 0.9 },
    }}>
      {done ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Box component="svg" viewBox="0 0 24 24" sx={{ width: 22, height: 22 }}>
            <circle cx="12" cy="12" r="11" fill="rgba(255,255,255,0.2)" style={{ transformOrigin: 'center', animation: 'ringIn .35s ease both' }} />
            <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 30, animation: 'checkDraw .4s ease .15s both' }} />
          </Box>
          <span>Berhasil!</span>
        </Stack>
      ) : loading ? (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <CircularProgress size={18} thickness={5} sx={{ color: '#fff' }} />
          <span>{loadingText}</span>
        </Stack>
      ) : children}
    </Button>
  )
}

const ShakeAlert = ({ error, n }) => error ? <Alert key={n} severity="error" sx={{ borderRadius: 3, animation: 'shake .45s ease' }}>{error}</Alert> : null

const ROLES = {
  seeker: {
    icon: 'person_search',
    title: 'Saya mencari kos',
    text: 'Temukan kamar yang cocok dan sewa tanpa ribet.',
    points: ['Bandingkan foto, fasilitas, dan ulasan', 'Ajukan sewa langsung ke pemilik', 'Bayar aman pakai QRIS'],
  },
  owner: {
    icon: 'home_work',
    title: 'Saya pemilik kos',
    text: 'Pasang kos dan terima penyewa dengan mudah.',
    points: ['Gratis memasang kos', 'Kelola pengajuan dan kamar kosong', 'Pembayaran masuk ke saldo, tarik ke rekening'],
  },
}

const BUDGETS = [['1000000', '≤ Rp1 jt'], ['1500000', '≤ Rp1,5 jt'], ['2000000', '≤ Rp2 jt'], ['3000000', '≤ Rp3 jt']]

function PasswordField(props) {
  const [show, setShow] = useState(false)
  return (
    <TextField
      {...props}
      type={show ? 'text' : 'password'}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton size="small" onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                {show ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  )
}

function Header({ title, subtitle, onBack }) {
  return (
    <Box sx={{ mb: 3, animation: `fadeUp .45s ${EASE} both` }}>
      {onBack && <Button size="small" startIcon={<ArrowBackIcon sx={{ transition: 'transform .2s' }} />} onClick={onBack} sx={{ ml: -1, mb: 1, '&:hover .MuiSvgIcon-root': { transform: 'translateX(-3px)' } }} color="inherit">Kembali</Button>}
      <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>{title}</Typography>
      {subtitle && <Typography color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
    </Box>
  )
}

function LoginForm({ onDone, onSwitch }) {
  const { login, config } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [errN, setErrN] = useState(0)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const u = await login(form.email, form.password)
      setLoading(false)
      setDone(true)
      setTimeout(() => onDone(u), 750)
    } catch (err) {
      setError(err.message)
      setErrN((n) => n + 1)
      setLoading(false)
    }
  }

  return (
    <>
      <Header title="Masuk ke Centauri Kos" subtitle="Selamat datang kembali ✦" />
      <Stack component="form" spacing={2} onSubmit={submit} sx={stagger}>
        <ShakeAlert error={error} n={errN} />
        <TextField label="Email" type="email" autoFocus required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Icon sx={{ fontSize: 20, color: 'text.secondary' }}>mail_outline</Icon></InputAdornment> } }} />
        <PasswordField label="Kata sandi" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <SubmitButton loading={loading} done={done} loadingText="Memproses...">Masuk</SubmitButton>
        {config.demo_mode && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1, justifyContent: 'center' }}>
            <Typography variant="caption" color="text.secondary">Coba akun demo:</Typography>
            {[['Pencari', 'person_search', 'pencari@kost.local'], ['Pemilik', 'home_work', 'pemilik@kost.local']].map(([label, icon, email]) => (
              <Chip key={label} size="small" label={label} icon={<Icon sx={{ fontSize: '16px !important' }}>{icon}</Icon>} onClick={() => setForm({ email, password: 'password123' })}
                sx={{ fontWeight: 600, bgcolor: 'rgba(212,162,76,0.12)', transition: 'all .2s', '&:hover': { bgcolor: 'rgba(212,162,76,0.25)', transform: 'translateY(-1px)' }, '&:active': { transform: 'scale(0.95)' } }} />
            ))}
          </Stack>
        )}
        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          Belum punya akun? <Link component="button" type="button" onClick={onSwitch} sx={{ verticalAlign: 'baseline' }}>Daftar sekarang</Link>
        </Typography>
      </Stack>
    </>
  )
}

function RoleStep({ onPick, onSwitch }) {
  return (
    <>
      <Header title="Mau pakai Centauri Kos untuk apa?" subtitle="Pilih salah satu. Kami sesuaikan pengalamanmu." />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
        {Object.entries(ROLES).map(([key, r], i) => (
          <ButtonBase key={key} onClick={() => onPick(key)} sx={{
            display: 'block', textAlign: 'left', p: 2.5, border: 1, borderColor: 'divider', borderRadius: 4, position: 'relative', overflow: 'hidden',
            animation: `fadeUp .5s ${EASE} ${120 + i * 90}ms both`, transition: 'all .25s',
            '& .ic': { transition: 'all .3s' }, '& .go': { transition: 'all .25s', opacity: 0, transform: 'translateX(-6px)' },
            '&:hover': { borderColor: 'primary.main', transform: 'translateY(-3px)', boxShadow: '0 16px 34px rgba(28,37,65,0.12)', '& .ic': { bgcolor: 'primary.main', color: '#d4a24c', transform: 'rotate(-8deg) scale(1.08)' }, '& .go': { opacity: 1, transform: 'none' } },
            '&:active': { transform: 'scale(0.98)' },
          }}>
            <Icon className="go" sx={{ position: 'absolute', top: 18, right: 18, color: 'primary.main' }}>arrow_forward</Icon>
            <Box className="ic" sx={{ width: 46, height: 46, borderRadius: 3, bgcolor: 'rgba(212,162,76,0.15)', color: 'secondary.dark', display: 'grid', placeItems: 'center', mb: 2 }}><Icon>{r.icon}</Icon></Box>
            <Typography sx={{ fontWeight: 700 }}>{r.title}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{r.text}</Typography>
            <Stack spacing={0.75}>
              {r.points.map((p) => (
                <Stack key={p} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <CheckIcon sx={{ fontSize: 16, mt: '2px', color: 'success.main' }} />
                  <Typography variant="body2">{p}</Typography>
                </Stack>
              ))}
            </Stack>
          </ButtonBase>
        ))}
      </Box>
      <Typography variant="body2" sx={{ textAlign: 'center', mt: 3 }}>
        Sudah punya akun? <Link component="button" type="button" onClick={onSwitch} sx={{ verticalAlign: 'baseline' }}>Masuk</Link>
      </Typography>
    </>
  )
}

function AccountStep({ role, onBack, onDone }) {
  const { register } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [errN, setErrN] = useState(0)
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const longEnough = form.password.length >= 8
  const fail = (msg) => { setError(msg); setErrN((n) => n + 1) }

  const submit = async (e) => {
    e.preventDefault()
    if (!longEnough) return fail('Kata sandi minimal 8 karakter')
    setLoading(true)
    setError('')
    try {
      onDone(await register({ ...form, role }))
    } catch (err) {
      fail(err.message)
      setLoading(false)
    }
  }

  return (
    <>
      <Header
        onBack={onBack}
        title={role === 'owner' ? 'Buat akun pemilik kos' : 'Buat akun pencari kos'}
        subtitle={role === 'owner' ? 'Nomor HP-mu hanya ditampilkan ke penyewa yang sudah membayar.' : 'Nomor HP dipakai pemilik kos untuk menghubungimu.'}
      />
      <Stack component="form" spacing={2} onSubmit={submit} sx={stagger}>
        <ShakeAlert error={error} n={errN} />
        <TextField label="Nama lengkap" autoFocus required value={form.name} onChange={set('name')} />
        <TextField label="Email" type="email" required value={form.email} onChange={set('email')} />
        <TextField label="No. HP / WhatsApp" placeholder="08xxxxxxxxxx" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d+]/g, '') })} slotProps={{ htmlInput: { inputMode: 'tel' } }} />
        <PasswordField
          label="Kata sandi"
          required
          value={form.password}
          onChange={set('password')}
          helperText={<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: longEnough ? 'success.main' : 'text.secondary' }}>{longEnough && <CheckIcon sx={{ fontSize: 14 }} />}Minimal 8 karakter</Box>}
        />
        <Typography variant="caption" color="text.secondary">
          Dengan mendaftar, kamu menyetujui <Link href="/terms" target="_blank">Syarat & Ketentuan</Link> dan <Link href="/privacy" target="_blank">Kebijakan Privasi</Link>.
        </Typography>
        <SubmitButton loading={loading} loadingText="Membuat akun...">Buat akun</SubmitButton>
      </Stack>
    </>
  )
}

function ChipGroup({ label, options, value, onChange }) {
  return (
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{label}</Typography>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
        {options.map(([v, l]) => {
          const on = value === v
          return <Chip key={v} label={l} icon={on ? <CheckIcon /> : undefined} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} onClick={() => onChange(on ? '' : v)} />
        })}
      </Stack>
    </Box>
  )
}

function SeekerWelcome({ user, onFinish }) {
  const [cities, setCities] = useState([])
  const [pref, setPref] = useState({ city: '', type: '', max_price: '' })
  useEffect(() => { api('properties/cities.php').then(setCities).catch(() => {}) }, [])
  const query = new URLSearchParams(Object.entries(pref).filter(([, v]) => v)).toString()

  return (
    <>
      <Header title={`Halo, ${user.name.split(' ')[0]}! Akunmu sudah siap.`} subtitle="Ceritakan kos seperti apa yang kamu cari, kami tampilkan yang paling cocok." />
      <Stack spacing={2.5}>
        {cities.length > 0 && <ChipGroup label="Di kota mana?" options={cities.map((c) => [c.city, c.city])} value={pref.city} onChange={(city) => setPref({ ...pref, city })} />}
        <ChipGroup label="Tipe kos" options={Object.entries(KOS_TYPES)} value={pref.type} onChange={(type) => setPref({ ...pref, type })} />
        <ChipGroup label="Budget per bulan" options={BUDGETS} value={pref.max_price} onChange={(max_price) => setPref({ ...pref, max_price })} />
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', mt: 4 }}>
        <Button color="inherit" onClick={() => onFinish(null)}>Lewati</Button>
        <Button variant="contained" onClick={() => onFinish('/search' + (query ? '?' + query : ''))}>Tampilkan kos</Button>
      </Stack>
    </>
  )
}

function OwnerWelcome({ user, onFinish }) {
  const steps = [
    ['add_home', 'Tambahkan kos pertamamu', 'Isi alamat, fasilitas, dan unggah foto terbaik.'],
    ['meeting_room', 'Atur tipe kamar dan harga', 'Tentukan harga per bulan dan jumlah kamar.'],
    ['account_balance', 'Isi rekening bank', 'Supaya pendapatan sewa bisa kamu tarik.'],
  ]
  return (
    <>
      <Header title={`Selamat datang, ${user.name.split(' ')[0]}!`} subtitle="Tiga langkah supaya kos kamu siap menerima penyewa:" />
      <Stack spacing={1.5}>
        {steps.map(([icon, title, text], i) => (
          <Stack key={title} direction="row" spacing={2} sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1, alignItems: 'center' }}>
            <Box sx={{ width: 40, height: 40, borderRadius: 1, bgcolor: 'grey.100', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Icon>{icon}</Icon></Box>
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontWeight: 600 }}>{i + 1}. {title}</Typography>
              <Typography variant="body2" color="text.secondary">{text}</Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', mt: 4 }}>
        <Button color="inherit" onClick={() => onFinish('/owner')}>Ke dashboard</Button>
        <Button variant="contained" onClick={() => onFinish('/owner/properties/new')}>Tambah kos pertama</Button>
      </Stack>
    </>
  )
}

function RegisterFlow({ preset, onSwitch, onFinish }) {
  const [role, setRole] = useState(preset || 'seeker')
  const [step, setStep] = useState(preset ? 1 : 0)
  const [newUser, setNewUser] = useState(null)
  const prev = useRef(step)
  const dir = step >= prev.current ? 'slideFromRight' : 'slideFromLeft'
  useEffect(() => { prev.current = step }, [step])

  return (
    <>
      <Stepper activeStep={step} sx={{
        mb: 4,
        '& .MuiStepIcon-root': { transition: 'transform .3s, color .3s' },
        '& .MuiStepIcon-root.Mui-active': { color: 'secondary.main', transform: 'scale(1.15)' },
        '& .MuiStepIcon-root.Mui-completed': { color: 'primary.main' },
        '& .MuiStepConnector-line': { transition: 'border-color .4s' },
        '& .Mui-completed .MuiStepConnector-line, & .Mui-active .MuiStepConnector-line': { borderColor: 'primary.main' },
      }}>
        {['Peran', 'Data akun', 'Mulai'].map((l) => <Step key={l}><StepLabel>{l}</StepLabel></Step>)}
      </Stepper>
      <Box key={step} sx={{ animation: `${dir} .4s ${EASE} both` }}>
        {step === 0 && <RoleStep onPick={(r) => { setRole(r); setStep(1) }} onSwitch={onSwitch} />}
        {step === 1 && <AccountStep role={role} onBack={() => setStep(0)} onDone={(u) => { setNewUser(u); setStep(2) }} />}
        {step === 2 && (newUser.role === 'owner'
          ? <OwnerWelcome user={newUser} onFinish={onFinish} />
          : <SeekerWelcome user={newUser} onFinish={onFinish} />)}
      </Box>
    </>
  )
}

export default function AuthDialog() {
  const { user, dialog, setDialog, closeAuth } = useAuth()
  const navigate = useNavigate()
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const last = useRef(dialog)
  if (dialog) last.current = dialog
  const d = last.current || {}

  const close = () => {
    const leaveProtected = d.required && !user
    closeAuth()
    if (leaveProtected) navigate('/')
  }

  const finish = (target) => {
    closeAuth()
    if (target) navigate(target)
  }

  const switchTo = (mode) => setDialog({ ...d, mode, role: undefined })
  const isLogin = d.mode === 'login'

  return (
    <Dialog
      open={!!dialog} onClose={close} fullScreen={fullScreen} fullWidth maxWidth={isLogin ? 'xs' : 'sm'}
      slotProps={{
        paper: { sx: { borderRadius: { xs: 0, sm: 6 }, overflow: 'hidden', animation: `dialogIn .55s ${EASE} both`, boxShadow: '0 40px 90px rgba(8,12,24,0.45)', transition: 'max-width .35s ease' } },
        backdrop: { sx: { bgcolor: 'rgba(15,22,41,0.5)', backdropFilter: 'blur(4px)' } },
      }}
    >
      {/* Night-sky header band with a glowing mark */}
      <Box sx={{ position: 'relative', height: { xs: 120, sm: 104 }, color: '#fff', display: 'flex', alignItems: 'flex-end', px: { xs: 3, sm: 4 }, pb: 2 }}>
        <NightSky />
        <Stack direction="row" spacing={1.25} sx={{ position: 'relative', alignItems: 'center' }}>
          {/* Glow is a gradient halo pulsing in opacity/scale (GPU-cheap), not an animated drop-shadow filter. */}
          <Box sx={{
            position: 'relative', display: 'flex', animation: 'starIn .6s ease .2s both',
            '&::before': { content: '""', position: 'absolute', inset: -10, borderRadius: '50%', background: 'radial-gradient(circle, rgba(212,162,76,0.6), transparent 68%)', opacity: 0.5, animation: LITE ? 'none' : 'glowPulse 3s ease-in-out infinite' },
            '& svg': { position: 'relative' },
          }}><LogoMark size={34} /></Box>
          <Box sx={{ animation: `fadeUp .5s ${EASE} .3s both` }}>
            <Typography sx={{ fontWeight: 700, letterSpacing: '0.2em', fontSize: 13, textTransform: 'uppercase' }}>Centauri <Box component="span" sx={{ fontWeight: 300, opacity: 0.7 }}>Kos</Box></Typography>
            <Typography sx={{ fontSize: 12, opacity: 0.7 }}>{isLogin ? 'Masuk ke akunmu' : 'Buat akun baru'}</Typography>
          </Box>
        </Stack>
      </Box>
      <IconButton onClick={close} aria-label="Tutup" sx={{ position: 'absolute', top: 10, right: 10, color: '#fff', bgcolor: 'rgba(255,255,255,0.1)', transition: 'all .25s', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)', transform: 'rotate(90deg)' } }}><CloseIcon /></IconButton>
      <DialogContent sx={{
        p: { xs: 3, sm: 4 }, pt: { xs: 3, sm: 3.5 },
        '& .MuiOutlinedInput-root': { borderRadius: 3, transition: 'box-shadow .2s', '&.Mui-focused': { boxShadow: '0 0 0 4px rgba(212,162,76,0.18)' } },
      }}>
        <Box key={d.mode} sx={{ animation: `${isLogin ? 'slideFromLeft' : 'slideFromRight'} .4s ${EASE} both` }}>
          {isLogin && <LoginForm onDone={(u) => finish(d.from || (u.role === 'seeker' ? null : homeFor(u)))} onSwitch={() => switchTo('register')} />}
          {d.mode === 'register' && <RegisterFlow preset={d.role} onSwitch={() => switchTo('login')} onFinish={(target) => finish(target || d.from)} />}
        </Box>
      </DialogContent>
    </Dialog>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, ButtonBase, Chip, Dialog, DialogContent, Icon, IconButton, InputAdornment, Link, Stack, Step, StepLabel, Stepper, TextField, Typography, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import CloseIcon from '@mui/icons-material/Close'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CheckIcon from '@mui/icons-material/Check'
import Visibility from '@mui/icons-material/VisibilityOutlined'
import VisibilityOff from '@mui/icons-material/VisibilityOffOutlined'
import { api, KOS_TYPES } from '../api'
import { homeFor, useAuth } from '../auth'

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

// Local demo accounts use password123; deployed demo passwords are generated, so only the email is prefilled there.
const DEMO_PASSWORD = import.meta.env.DEV ? 'password123' : ''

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
    <Box sx={{ mb: 3 }}>
      {onBack && <Button size="small" startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ ml: -1, mb: 1 }} color="inherit">Kembali</Button>}
      <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>{title}</Typography>
      {subtitle && <Typography color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
    </Box>
  )
}

function LoginForm({ onDone, onSwitch }) {
  const { login, config } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      onDone(await login(form.email, form.password))
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <>
      <Header title="Masuk ke Centauri Kos" subtitle="Selamat datang kembali" />
      <Stack component="form" spacing={2} onSubmit={submit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Email" type="email" autoFocus required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <PasswordField label="Kata sandi" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Button type="submit" variant="contained" size="large" disabled={loading}>{loading ? 'Memproses...' : 'Masuk'}</Button>
        {config.demoMode && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
            <Typography variant="caption" color="text.secondary">Akun demo:</Typography>
            <Chip size="small" variant="outlined" label="Pencari" onClick={() => setForm({ email: 'pencari@kost.local', password: DEMO_PASSWORD })} />
            <Chip size="small" variant="outlined" label="Pemilik" onClick={() => setForm({ email: 'pemilik@kost.local', password: DEMO_PASSWORD })} />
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
        {Object.entries(ROLES).map(([key, r]) => (
          <ButtonBase key={key} onClick={() => onPick(key)} sx={{ display: 'block', textAlign: 'left', p: 2.5, border: 1, borderColor: 'divider', borderRadius: 1, '&:hover': { borderColor: 'text.primary', bgcolor: 'grey.50' } }}>
            <Box sx={{ width: 44, height: 44, borderRadius: 1, bgcolor: 'grey.100', display: 'grid', placeItems: 'center', mb: 2 }}><Icon>{r.icon}</Icon></Box>
            <Typography sx={{ fontWeight: 700 }}>{r.title}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{r.text}</Typography>
            <Stack spacing={0.75}>
              {r.points.map((p) => (
                <Stack key={p} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <CheckIcon sx={{ fontSize: 16, mt: '2px' }} />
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
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const longEnough = form.password.length >= 8

  const submit = async (e) => {
    e.preventDefault()
    if (!longEnough) return setError('Kata sandi minimal 8 karakter')
    setLoading(true)
    setError('')
    try {
      onDone(await register({ ...form, role }))
    } catch (err) {
      setError(err.message)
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
      <Stack component="form" spacing={2} onSubmit={submit}>
        {error && <Alert severity="error">{error}</Alert>}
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
        <Button type="submit" variant="contained" size="large" disabled={loading}>{loading ? 'Membuat akun...' : 'Buat akun'}</Button>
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
  const [pref, setPref] = useState({ city: '', type: '', maxPrice: '' })
  useEffect(() => { api('properties/cities', { params: { limit: 8 } }).then(setCities).catch(() => {}) }, [])
  const query = new URLSearchParams(Object.entries(pref).filter(([, v]) => v)).toString()

  return (
    <>
      <Header title={`Halo, ${user.name.split(' ')[0]}! Akunmu sudah siap.`} subtitle="Ceritakan kos seperti apa yang kamu cari, kami tampilkan yang paling cocok." />
      <Stack spacing={2.5}>
        {cities.length > 0 && <ChipGroup label="Di kota mana?" options={cities.map((c) => [c.city, c.city])} value={pref.city} onChange={(city) => setPref({ ...pref, city })} />}
        <ChipGroup label="Tipe kos" options={Object.entries(KOS_TYPES)} value={pref.type} onChange={(type) => setPref({ ...pref, type })} />
        <ChipGroup label="Budget per bulan" options={BUDGETS} value={pref.maxPrice} onChange={(maxPrice) => setPref({ ...pref, maxPrice })} />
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
        <Button color="inherit" onClick={() => onFinish('/console/owner')}>Ke dashboard</Button>
        <Button variant="contained" onClick={() => onFinish('/console/owner/properties/new')}>Tambah kos pertama</Button>
      </Stack>
    </>
  )
}

function RegisterFlow({ preset, onSwitch, onFinish }) {
  const [role, setRole] = useState(preset || 'seeker')
  const [step, setStep] = useState(preset ? 1 : 0)
  const [newUser, setNewUser] = useState(null)

  return (
    <>
      <Stepper activeStep={step} sx={{ mb: 4, mr: 4 }}>
        {['Peran', 'Data akun', 'Mulai'].map((l) => <Step key={l}><StepLabel>{l}</StepLabel></Step>)}
      </Stepper>
      {step === 0 && <RoleStep onPick={(r) => { setRole(r); setStep(1) }} onSwitch={onSwitch} />}
      {step === 1 && <AccountStep role={role} onBack={() => setStep(0)} onDone={(u) => { setNewUser(u); setStep(2) }} />}
      {step === 2 && (newUser.role === 'owner'
        ? <OwnerWelcome user={newUser} onFinish={onFinish} />
        : <SeekerWelcome user={newUser} onFinish={onFinish} />)}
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

  return (
    <Dialog open={!!dialog} onClose={close} fullScreen={fullScreen} fullWidth maxWidth={d.mode === 'register' ? 'sm' : 'xs'}>
      <IconButton onClick={close} aria-label="Tutup" sx={{ position: 'absolute', top: 8, right: 8 }}><CloseIcon /></IconButton>
      <DialogContent sx={{ p: { xs: 3, sm: 4 }, pt: { xs: 6, sm: 5 } }}>
        {d.mode === 'login' && <LoginForm onDone={(u) => finish(d.from || (u.role === 'seeker' ? null : homeFor(u)))} onSwitch={() => switchTo('register')} />}
        {d.mode === 'register' && <RegisterFlow preset={d.role} onSwitch={() => switchTo('login')} onFinish={(target) => finish(target || d.from)} />}
      </DialogContent>
    </Dialog>
  )
}

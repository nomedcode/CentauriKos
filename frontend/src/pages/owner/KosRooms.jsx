import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Chip, InputAdornment, LinearProgress, Paper, Stack, TextField, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { percent, post, rupiah } from '../../api'
import { useAuth } from '../../auth'
import { useToast } from '../../components/Toast'
import { Empty } from '../../components/Common'
import { CountField, FormSection, MoneyField } from '../../components/FormParts'
import { useKos } from './KosManage'

const NAME_SUGGESTIONS = ['Standar', 'Deluxe', 'VIP', 'Kamar Mandi Dalam', 'Kamar Mandi Luar']

export function KosRooms() {
  const { kos, reload } = useKos()
  const toast = useToast()

  const remove = async (room) => {
    if (!window.confirm(`Hapus tipe kamar "${room.name}"?`)) return
    try {
      await post('owner/rooms/delete.php', { id: room.id })
      toast('Tipe kamar dihapus')
      reload()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography color="text.secondary">{kos.rooms.length ? `${kos.rooms.length} tipe kamar` : 'Belum ada tipe kamar'}</Typography>
        <Button component={RouterLink} to="new" variant="contained" startIcon={<AddIcon />}>Tambah tipe kamar</Button>
      </Stack>
      {!kos.rooms.length && <Empty icon="meeting_room" text="Tambahkan minimal satu tipe kamar agar kosmu tampil di pencarian." />}
      {kos.rooms.map((r) => {
        const used = r.total_units - r.available_units
        return (
          <Paper key={r.id} variant="outlined" sx={{ p: 2.5 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography sx={{ fontWeight: 600 }}>{r.name}</Typography>
                  {r.size && <Chip size="small" variant="outlined" label={r.size} />}
                </Stack>
                <Typography sx={{ mt: 0.5 }}><b>{rupiah(r.price_monthly)}</b> <Typography component="span" variant="body2" color="text.secondary">/ bulan</Typography></Typography>
                <Box sx={{ mt: 1.5, maxWidth: 320 }}>
                  <LinearProgress variant="determinate" value={(used / r.total_units) * 100} sx={{ height: 6, borderRadius: 1 }} />
                  <Typography variant="caption" color="text.secondary">{r.available_units} dari {r.total_units} kamar tersedia</Typography>
                </Box>
              </Box>
              <Stack direction="row" spacing={1}>
                <Button component={RouterLink} to={String(r.id)} variant="outlined">Ubah</Button>
                <Button color="error" onClick={() => remove(r)}>Hapus</Button>
              </Stack>
            </Stack>
          </Paper>
        )
      })}
    </Stack>
  )
}

const parseSize = (size) => {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)/i.exec(size || '')
  return m ? [m[1], m[2]] : ['', '']
}

export function RoomForm() {
  const { roomId } = useParams()
  const { kos, reload } = useKos()
  const { config } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const room = roomId ? kos.rooms.find((r) => String(r.id) === roomId) : null
  const [length, width] = parseSize(room?.size)
  const [form, setForm] = useState({
    name: room?.name || '',
    length,
    width,
    price_monthly: room?.price_monthly ? String(room.price_monthly) : '',
    total_units: room?.total_units || 1,
    description: room?.description || '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const update = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  if (roomId && !room) return <Alert severity="error">Tipe kamar tidak ditemukan.</Alert>

  const price = Number(form.price_monthly) || 0
  const fee = Math.round((price * (config.platform_fee_percent || 0)) / 100)

  const save = async (e) => {
    e.preventDefault()
    const found = {}
    if (!form.name.trim()) found.name = 'Nama tipe kamar wajib diisi'
    if (price < 10000) found.price_monthly = 'Harga minimal Rp10.000'
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    try {
      await post('owner/rooms/save.php', {
        id: room?.id,
        kos_id: kos.id,
        name: form.name,
        size: form.length && form.width ? `${form.length}x${form.width} m` : '',
        price_monthly: price,
        total_units: form.total_units,
        description: form.description,
      })
      await reload()
      toast(room ? 'Tipe kamar diperbarui' : 'Tipe kamar ditambahkan')
      navigate(`/owner/properties/${kos.id}/rooms`)
    } catch (err) {
      toast(err.message, 'error')
      setSaving(false)
    }
  }

  const sizeField = (key, label) => (
    <TextField label={label} value={form[key]} onChange={(e) => update(key, e.target.value.replace(/[^\d.,]/g, ''))} slotProps={{ input: { endAdornment: <InputAdornment position="end">m</InputAdornment> }, htmlInput: { inputMode: 'decimal' } }} />
  )

  return (
    <Stack component="form" spacing={3} onSubmit={save}>
      <Box>
        <Button component={RouterLink} to={`/owner/properties/${kos.id}/rooms`} startIcon={<ArrowBackIcon />} color="inherit" sx={{ ml: -1 }}>Semua tipe kamar</Button>
        <Typography variant="h6" sx={{ fontWeight: 600, mt: 1 }}>{room ? `Ubah ${room.name}` : 'Tambah tipe kamar'}</Typography>
      </Box>
      <FormSection title="Detail kamar">
        <Box>
          <TextField label="Nama tipe kamar" required autoFocus={!room} placeholder="mis. Standar" value={form.name} onChange={(e) => update('name', e.target.value)} error={!!errors.name} helperText={errors.name} />
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
            {NAME_SUGGESTIONS.map((n) => <Chip key={n} size="small" label={n} variant={form.name === n ? 'filled' : 'outlined'} color={form.name === n ? 'primary' : 'default'} onClick={() => update('name', n)} />)}
          </Stack>
        </Box>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>Ukuran kamar (opsional)</Typography>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            {sizeField('length', 'Panjang')}
            <Typography color="text.secondary">×</Typography>
            {sizeField('width', 'Lebar')}
          </Stack>
        </Box>
      </FormSection>
      <FormSection title="Harga & ketersediaan">
        <MoneyField label="Harga sewa" required suffix="/ bulan" placeholder="1.500.000" value={form.price_monthly} onChange={(v) => update('price_monthly', v)} error={!!errors.price_monthly} helperText={errors.price_monthly} />
        {price > 0 && (
          <Alert severity="success" icon={false}>
            Kamu menerima <b>{rupiah(price)}</b> per bulan, tanpa potongan. Penyewa membayar {rupiah(price + fee)} termasuk biaya layanan {percent(config.platform_fee_percent)}.
          </Alert>
        )}
        <CountField label="Jumlah kamar tipe ini" value={form.total_units} onChange={(v) => update('total_units', v)} helperText="Total kamar dengan tipe ini, termasuk yang sedang terisi." />
      </FormSection>
      <FormSection title="Keterangan (opsional)">
        <TextField multiline minRows={3} placeholder="mis. Termasuk listrik dan air, kamar di lantai 2 dengan jendela menghadap taman." value={form.description} onChange={(e) => update('description', e.target.value)} />
      </FormSection>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button component={RouterLink} to={`/owner/properties/${kos.id}/rooms`} color="inherit">Batal</Button>
        <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Menyimpan...' : room ? 'Simpan perubahan' : 'Tambah tipe kamar'}</Button>
      </Stack>
    </Stack>
  )
}

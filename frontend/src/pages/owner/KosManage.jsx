import { useEffect, useState } from 'react'
import { Link as RouterLink, Outlet, useLocation, useOutletContext, useParams } from 'react-router-dom'
import { Alert, Box, Button, Chip, Container, FormControlLabel, IconButton, Paper, Stack, Switch, Tab, Tabs, Tooltip, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import StarOutlineIcon from '@mui/icons-material/StarBorder'
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined'
import { api, KOS_TYPES, post, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { ErrorBox, gridCols, StatCard } from '../../components/Common'
import { FormSection } from '../../components/FormParts'
import { Block, Text } from '../../components/Skeletons'
import { DescriptionFields, FacilityFields, kosToForm, LocationFields, NameField, TypeField } from './KosFields'

const STATUS = { active: ['Aktif', 'success'], inactive: ['Nonaktif', 'default'], suspended: ['Ditangguhkan', 'error'] }
const TABS = [['', 'Ringkasan'], ['info', 'Informasi'], ['photos', 'Foto'], ['rooms', 'Tipe Kamar']]
const MAX_PHOTOS = 15

export const useKos = () => useOutletContext()

export default function KosManage() {
  const { id } = useParams()
  const { pathname } = useLocation()
  const { data: kos, error, reload } = useApi('properties/detail.php', { id })
  const base = `/owner/properties/${id}`
  const tab = TABS.find(([t]) => t && pathname.startsWith(`${base}/${t}`))?.[0] ?? ''

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Button component={RouterLink} to="/owner/properties" startIcon={<ArrowBackIcon />} color="inherit" sx={{ ml: -1, mb: 2 }}>Kos Saya</Button>
      <ErrorBox message={error} />
      <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
        {kos ? (
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }} noWrap>{kos.name}</Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Chip size="small" variant="outlined" label={KOS_TYPES[kos.type]} />
              <Chip size="small" variant="outlined" label={STATUS[kos.status][0]} color={STATUS[kos.status][1]} />
            </Stack>
          </Box>
        ) : <Box sx={{ flex: 1 }}><Text variant="h5" width="50%" /><Block width={140} height={24} sx={{ mt: 1 }} /></Box>}
        <Button component={RouterLink} to={`/properties/${id}`} target="_blank" variant="outlined" endIcon={<OpenInNewIcon />} sx={{ flexShrink: 0 }}>Lihat halaman</Button>
      </Stack>
      <Tabs value={tab} variant="scrollable" allowScrollButtonsMobile sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        {TABS.map(([t, label]) => <Tab key={t} value={t} label={label} component={RouterLink} to={t ? `${base}/${t}` : base} />)}
      </Tabs>
      {kos ? <Outlet context={{ kos, reload }} /> : <Block height={320} />}
    </Container>
  )
}

function ChecklistItem({ done, title, text, to, action }) {
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center', py: 2 }}>
      {done ? <CheckCircleIcon color="success" /> : <RadioButtonUncheckedIcon color="disabled" />}
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">{text}</Typography>
      </Box>
      <Button component={RouterLink} to={to} variant={done ? 'text' : 'contained'} size="small">{done ? 'Ubah' : action}</Button>
    </Stack>
  )
}

export function KosOverview() {
  const { kos } = useKos()
  const units = kos.rooms.reduce((s, r) => s + r.total_units, 0)
  const available = kos.rooms.reduce((s, r) => s + r.available_units, 0)
  const steps = [
    { done: !!kos.description && kos.facilities.length > 0, title: 'Lengkapi informasi', text: 'Deskripsi dan fasilitas membuat kosmu lebih meyakinkan.', to: 'info', action: 'Lengkapi' },
    { done: kos.photos.length >= 3, title: 'Unggah minimal 3 foto', text: `${kos.photos.length} foto terunggah. Foto pertama menjadi sampul.`, to: 'photos', action: 'Unggah foto' },
    { done: kos.rooms.length > 0, title: 'Tambahkan tipe kamar', text: 'Kos baru tampil di pencarian setelah punya minimal satu tipe kamar.', to: 'rooms', action: 'Tambah kamar' },
  ]
  const progress = steps.filter((s) => s.done).length

  return (
    <Stack spacing={3}>
      {kos.status === 'suspended' && <Alert severity="error">Kos ini ditangguhkan admin dan tidak tampil di pencarian. Hubungi admin untuk informasi lebih lanjut.</Alert>}
      {kos.status === 'inactive' && <Alert severity="info" action={<Button component={RouterLink} to="info" color="inherit" size="small">Aktifkan</Button>}>Kos ini sedang nonaktif dan tidak tampil di pencarian.</Alert>}
      <Box sx={gridCols(1, 2, 4)}>
        <StatCard icon="meeting_room" label="Tipe kamar" value={kos.rooms.length} />
        <StatCard icon="bed" label="Kamar tersedia" value={`${available} / ${units}`} />
        <StatCard icon="photo_library" label="Foto" value={kos.photos.length} />
        <StatCard icon="star" label="Rating" value={kos.rating ? `${kos.rating.toLocaleString('id-ID')} (${kos.review_count})` : '-'} />
      </Box>
      <Paper variant="outlined" sx={{ px: 3, py: 1 }}>
        <Typography sx={{ fontWeight: 600, pt: 2 }}>{progress === steps.length ? 'Kosmu sudah siap disewa' : `Siapkan kosmu (${progress}/${steps.length})`}</Typography>
        {steps.map((s) => <ChecklistItem key={s.title} {...s} />)}
      </Paper>
    </Stack>
  )
}

export function KosInfo() {
  const { kos, reload } = useKos()
  const toast = useToast()
  const [form, setForm] = useState(() => kosToForm(kos))
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const initial = JSON.stringify(kosToForm(kos))
  const dirty = JSON.stringify(form) !== initial
  const update = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  useEffect(() => { setForm(kosToForm(kos)) }, [initial])

  const save = async (e) => {
    e.preventDefault()
    const found = {}
    if (!form.region_code) found.region_code = 'Lengkapi provinsi sampai kelurahan/desa'
    if (form.postal_code && form.postal_code.length !== 5) found.postal_code = 'Kode pos harus 5 digit'
    if (!form.address.trim()) found.address = 'Alamat jalan wajib diisi'
    setErrors(found)
    if (Object.keys(found).length) return toast('Lengkapi alamat kos dulu', 'error')
    setSaving(true)
    try {
      await post('owner/properties/save.php', { ...form, id: kos.id })
      await reload()
      toast('Perubahan disimpan')
    } catch (err) {
      toast(err.message, 'error')
    }
    setSaving(false)
  }

  return (
    <Stack component="form" noValidate spacing={3} onSubmit={save}>
      <FormSection title="Informasi dasar" description="Nama dan tipe kos yang dilihat pencari.">
        <NameField form={form} update={update} />
        <TypeField form={form} update={update} />
      </FormSection>
      <FormSection title="Lokasi" description="Alamat lengkap ditampilkan di halaman kos.">
        <LocationFields form={form} update={update} errors={errors} />
      </FormSection>
      <FormSection title="Fasilitas" description="Pilih semua fasilitas yang tersedia untuk penyewa.">
        <FacilityFields form={form} update={update} />
      </FormSection>
      <FormSection title="Deskripsi & peraturan">
        <DescriptionFields form={form} update={update} />
      </FormSection>
      <FormSection title="Visibilitas">
        {kos.status === 'suspended' ? (
          <Alert severity="error">Kos ditangguhkan admin, status tidak dapat diubah.</Alert>
        ) : (
          <FormControlLabel
            control={<Switch checked={form.status === 'active'} onChange={(e) => update('status', e.target.checked ? 'active' : 'inactive')} />}
            label={<Box><Typography>Tampilkan di pencarian</Typography><Typography variant="body2" color="text.secondary">Matikan sementara jika kos sedang penuh atau renovasi.</Typography></Box>}
            sx={{ alignItems: 'flex-start', '& .MuiSwitch-root': { mt: -0.5 } }}
          />
        )}
      </FormSection>
      <Paper variant="outlined" sx={{ position: 'sticky', bottom: 12, p: 1.5, display: 'flex', alignItems: 'center', gap: 1, boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1, pl: 1 }}>{dirty ? 'Ada perubahan yang belum disimpan' : 'Semua perubahan sudah tersimpan'}</Typography>
        <Button disabled={!dirty || saving} onClick={() => setForm(kosToForm(kos))}>Batalkan</Button>
        <Button type="submit" variant="contained" disabled={!dirty || saving}>{saving ? 'Menyimpan...' : 'Simpan perubahan'}</Button>
      </Paper>
    </Stack>
  )
}

export function KosPhotos() {
  const { kos, reload } = useKos()
  const toast = useToast()
  const [progress, setProgress] = useState(null)
  const [dragging, setDragging] = useState(false)
  const left = MAX_PHOTOS - kos.photos.length

  const upload = async (files) => {
    const list = [...files].slice(0, left)
    if (!list.length) return
    for (let i = 0; i < list.length; i++) {
      setProgress(`Mengunggah ${i + 1} dari ${list.length}...`)
      const body = new FormData()
      body.append('kos_id', kos.id)
      body.append('photo', list[i])
      await api('owner/photos/upload.php', { method: 'POST', body }).catch((err) => toast(`${list[i].name}: ${err.message}`, 'error'))
    }
    await reload()
    setProgress(null)
    toast('Foto diunggah')
  }

  const reorder = async (ids) => {
    await post('owner/photos/reorder.php', { kos_id: kos.id, ids }).catch((err) => toast(err.message, 'error'))
    reload()
  }
  const move = (i, dir) => {
    const ids = kos.photos.map((p) => p.id)
    ;[ids[i], ids[i + dir]] = [ids[i + dir], ids[i]]
    reorder(ids)
  }
  const makeCover = (i) => {
    const ids = kos.photos.map((p) => p.id)
    reorder([ids[i], ...ids.filter((_, j) => j !== i)])
  }
  const remove = async (photo) => {
    if (!window.confirm('Hapus foto ini?')) return
    await post('owner/photos/delete.php', { id: photo.id }).catch((err) => toast(err.message, 'error'))
    reload()
  }

  return (
    <Stack spacing={3}>
      {left > 0 && (
        <Box
          component="label"
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); upload(e.dataTransfer.files) }}
          sx={{ display: 'block', textAlign: 'center', p: 4, border: 2, borderStyle: 'dashed', borderColor: dragging ? 'text.primary' : 'divider', borderRadius: 1, bgcolor: dragging ? 'grey.100' : 'background.paper', cursor: progress ? 'default' : 'pointer', '&:hover': { borderColor: 'text.secondary' } }}
        >
          <CloudUploadOutlinedIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
          <Typography sx={{ fontWeight: 600, mt: 1 }}>{progress || 'Klik atau seret foto ke sini'}</Typography>
          <Typography variant="body2" color="text.secondary">JPG, PNG, atau WEBP, maksimal 5MB per foto. Sisa {left} dari {MAX_PHOTOS} foto.</Typography>
          <input hidden type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={!!progress} onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
        </Box>
      )}
      <Alert severity="info" icon={false}>Tips: gunakan foto terang dan mendatar (landscape). Tampilkan kamar, kamar mandi, dan area bersama. Foto pertama menjadi sampul.</Alert>
      {kos.photos.length > 0 && (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' } }}>
          {kos.photos.map((p, i) => (
            <Paper key={p.id} variant="outlined" sx={{ overflow: 'hidden', position: 'relative' }}>
              <Box component="img" src={p.path} alt="" sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} />
              {i === 0 && <Chip size="small" label="Sampul" sx={{ position: 'absolute', top: 8, left: 8, bgcolor: 'background.paper', fontWeight: 600 }} />}
              <Stack direction="row" sx={{ alignItems: 'center', px: 0.5 }}>
                <Tooltip title="Geser ke kiri"><span><IconButton size="small" disabled={i === 0} onClick={() => move(i, -1)}><ChevronLeftIcon fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Geser ke kanan"><span><IconButton size="small" disabled={i === kos.photos.length - 1} onClick={() => move(i, 1)}><ChevronRightIcon fontSize="small" /></IconButton></span></Tooltip>
                <Box sx={{ flex: 1 }} />
                {i > 0 && <Tooltip title="Jadikan sampul"><IconButton size="small" onClick={() => makeCover(i)}><StarOutlineIcon fontSize="small" /></IconButton></Tooltip>}
                <Tooltip title="Hapus"><IconButton size="small" onClick={() => remove(p)}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip>
              </Stack>
            </Paper>
          ))}
        </Box>
      )}
    </Stack>
  )
}

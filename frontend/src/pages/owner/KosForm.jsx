import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import { api, KOS_TYPES, post, rupiah, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { PageTitle } from '../../components/Common'
import { Block, Text } from '../../components/Skeletons'

const EMPTY_KOS = { name: '', type: 'campur', description: '', rules: '', address: '', city: '', district: '', status: 'active', facilities: [] }
const EMPTY_ROOM = { name: '', size: '', description: '', price_monthly: '', total_units: 1 }

function RoomDialog({ room, kosId, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY_ROOM)
  useEffect(() => { if (room) setForm({ ...EMPTY_ROOM, ...room }) }, [room])
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const save = async () => {
    try {
      await post('owner/rooms/save.php', { ...form, kos_id: kosId })
      toast('Tipe kamar disimpan')
      onSaved()
    } catch (e) {
      toast(e.message, 'error')
    }
  }
  return (
    <Dialog open={!!room} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{form.id ? 'Ubah' : 'Tambah'} Tipe Kamar</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Nama tipe (mis. Standar, VIP)" value={form.name} onChange={set('name')} />
          <TextField label="Ukuran (mis. 3x4 m)" value={form.size || ''} onChange={set('size')} />
          <TextField label="Harga per bulan" type="number" value={form.price_monthly} onChange={set('price_monthly')} />
          <TextField label="Jumlah kamar" type="number" value={form.total_units} onChange={set('total_units')} />
          <TextField label="Keterangan" multiline minRows={2} value={form.description || ''} onChange={set('description')} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Batal</Button>
        <Button variant="contained" onClick={save}>Simpan</Button>
      </DialogActions>
    </Dialog>
  )
}

export default function KosForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { data: facilities } = useApi('facilities.php')
  const [form, setForm] = useState(EMPTY_KOS)
  const [kos, setKos] = useState(null)
  const [room, setRoom] = useState(null)
  const [uploading, setUploading] = useState(false)

  const load = () => api('properties/detail.php', { params: { id } }).then((k) => {
    setKos(k)
    setForm({ ...EMPTY_KOS, ...k, description: k.description || '', rules: k.rules || '', district: k.district || '', facilities: k.facilities.map((f) => f.id) })
  })
  useEffect(() => { if (id) load().catch((e) => toast(e.message, 'error')) }, [id])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const toggleFacility = (fid) => setForm({ ...form, facilities: form.facilities.includes(fid) ? form.facilities.filter((x) => x !== fid) : [...form.facilities, fid] })

  const save = async (e) => {
    e.preventDefault()
    try {
      const res = await post('owner/properties/save.php', { ...form, id: id || undefined })
      toast('Data kos disimpan')
      if (!id) navigate(`/owner/properties/${res.id}`, { replace: true })
      else load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const upload = async (e) => {
    setUploading(true)
    for (const file of e.target.files) {
      const fd = new FormData()
      fd.append('kos_id', id)
      fd.append('photo', file)
      try {
        await api('owner/photos/upload.php', { method: 'POST', body: fd })
      } catch (err) {
        toast(err.message, 'error')
      }
    }
    e.target.value = ''
    setUploading(false)
    load()
  }

  const deletePhoto = async (photoId) => {
    await post('owner/photos/delete.php', { id: photoId }).catch((err) => toast(err.message, 'error'))
    load()
  }

  const movePhoto = async (index, dir) => {
    const ids = kos.photos.map((p) => p.id)
    const target = index + dir
    if (target < 0 || target >= ids.length) return
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    await post('owner/photos/reorder.php', { kos_id: id, ids }).catch((err) => toast(err.message, 'error'))
    load()
  }

  const deleteRoom = async (r) => {
    if (!window.confirm(`Hapus tipe kamar ${r.name}?`)) return
    await post('owner/rooms/delete.php', { id: r.id }).then(() => toast('Tipe kamar dihapus')).catch((err) => toast(err.message, 'error'))
    load()
  }

  if (id && !kos) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Text variant="h5" width="45%" sx={{ mb: 3 }} />
        <Stack spacing={3}>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Text variant="h6" width={160} />
              {[40, 40, 40, 40, 88, 88].map((h, i) => <Block key={i} height={h} />)}
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>{Array.from({ length: 10 }, (_, i) => <Block key={i} width={80} height={32} />)}</Stack>
              <Block width={90} height={36} />
            </Stack>
          </Paper>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Text variant="h6" width={80} sx={{ mb: 2 }} />
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' } }}>{Array.from({ length: 4 }, (_, i) => <Block key={i} height={140} />)}</Box>
          </Paper>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Text variant="h6" width={120} sx={{ mb: 2 }} />
            {[0, 1].map((i) => <Box key={i} sx={{ py: 1.5 }}><Text width="40%" /><Text variant="body2" width="60%" /></Box>)}
          </Paper>
        </Stack>
      </Container>
    )
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <PageTitle title={id ? `Kelola ${kos.name}` : 'Tambah Kos'} subtitle={id ? undefined : 'Isi informasi kos. Foto dan tipe kamar dapat ditambahkan setelah disimpan.'} />
      <Stack spacing={3}>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack component="form" spacing={2} onSubmit={save}>
            <Typography variant="h6">Informasi Kos</Typography>
            <TextField label="Nama kos" required value={form.name} onChange={set('name')} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField select label="Tipe" value={form.type} onChange={set('type')}>
                {Object.entries(KOS_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
              </TextField>
              {kos?.status !== 'suspended' && (
                <TextField select label="Status" value={form.status} onChange={set('status')}>
                  <MenuItem value="active">Aktif (tampil di pencarian)</MenuItem>
                  <MenuItem value="inactive">Nonaktif</MenuItem>
                </TextField>
              )}
            </Stack>
            <TextField label="Alamat" required value={form.address} onChange={set('address')} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Kecamatan" value={form.district} onChange={set('district')} />
              <TextField label="Kota" required value={form.city} onChange={set('city')} />
            </Stack>
            <TextField label="Deskripsi" multiline minRows={3} value={form.description} onChange={set('description')} />
            <TextField label="Peraturan" multiline minRows={3} value={form.rules} onChange={set('rules')} />
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Fasilitas</Typography>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                {(facilities || []).map((f) => {
                  const on = form.facilities.includes(f.id)
                  return <Chip key={f.id} label={f.name} onClick={() => toggleFacility(f.id)} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} />
                })}
              </Stack>
            </Box>
            <Button type="submit" variant="contained" sx={{ alignSelf: 'flex-start' }}>Simpan</Button>
          </Stack>
        </Paper>

        {id && (
          <>
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Foto</Typography>
                <Button component="label" startIcon={<AddPhotoAlternateOutlinedIcon />} disabled={uploading}>
                  {uploading ? 'Mengunggah...' : 'Unggah Foto'}
                  <input hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={upload} />
                </Button>
              </Stack>
              {kos.photos.length ? (
                <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' } }}>
                  {kos.photos.map((p, i) => (
                    <Box key={p.id} sx={{ position: 'relative', border: 1, borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
                      <Box component="img" src={p.path} sx={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }} />
                      {i === 0 && <Chip size="small" label="Sampul" sx={{ position: 'absolute', top: 6, left: 6, bgcolor: 'background.paper' }} />}
                      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                        <IconButton size="small" onClick={() => movePhoto(i, -1)} disabled={i === 0}><ChevronLeftIcon fontSize="small" /></IconButton>
                        <IconButton size="small" onClick={() => deletePhoto(p.id)}><DeleteOutlineIcon fontSize="small" /></IconButton>
                        <IconButton size="small" onClick={() => movePhoto(i, 1)} disabled={i === kos.photos.length - 1}><ChevronRightIcon fontSize="small" /></IconButton>
                      </Stack>
                    </Box>
                  ))}
                </Box>
              ) : <Typography color="text.secondary">Belum ada foto. Foto pertama akan menjadi sampul.</Typography>}
            </Paper>

            <Paper variant="outlined" sx={{ p: 3 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Tipe Kamar</Typography>
                <Button onClick={() => setRoom({ ...EMPTY_ROOM })}>Tambah Tipe</Button>
              </Stack>
              {kos.rooms.length ? (
                <Stack divider={<Divider />}>
                  {kos.rooms.map((r) => (
                    <Stack key={r.id} direction="row" sx={{ alignItems: 'center', py: 1.5, gap: 2 }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography sx={{ fontWeight: 500 }}>{r.name} {r.size && <Typography component="span" variant="body2" color="text.secondary">· {r.size}</Typography>}</Typography>
                        <Typography variant="body2" color="text.secondary">{rupiah(r.price_monthly)}/bulan · {r.available_units} dari {r.total_units} kamar tersedia</Typography>
                      </Box>
                      <IconButton onClick={() => setRoom(r)}><EditOutlinedIcon /></IconButton>
                      <IconButton onClick={() => deleteRoom(r)}><DeleteOutlineIcon /></IconButton>
                    </Stack>
                  ))}
                </Stack>
              ) : <Typography color="text.secondary">Tambahkan minimal satu tipe kamar agar kos tampil di pencarian.</Typography>}
            </Paper>
          </>
        )}
      </Stack>
      <RoomDialog room={room} kosId={id} onClose={() => setRoom(null)} onSaved={() => { setRoom(null); load() }} />
    </Container>
  )
}

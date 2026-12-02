import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Box, Button, Container, Paper, Stack, Step, StepLabel, Stepper, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { post } from '../../api'
import { useToast } from '../../components/Toast'
import { DescriptionFields, EMPTY_KOS, FacilityFields, LocationFields, NameField, TypeField } from './KosFields'

const STEPS = [
  { label: 'Nama & tipe', title: 'Kenalkan kosmu', text: 'Mulai dari nama dan siapa yang boleh menyewa.' },
  { label: 'Lokasi', title: 'Di mana lokasinya?', text: 'Pilih wilayah dari provinsi sampai kelurahan, lalu tulis alamat jalannya.' },
  { label: 'Fasilitas', title: 'Fasilitas apa saja yang ada?', text: 'Pilih semua yang tersedia. Bisa diubah kapan saja.' },
  { label: 'Deskripsi', title: 'Ceritakan lebih banyak', text: 'Deskripsi dan peraturan membantu penyewa memutuskan. Boleh dilewati dulu.' },
]

function validate(step, form) {
  const errors = {}
  if (step === 0) {
    if (!form.name.trim()) errors.name = 'Nama kos wajib diisi'
    if (!form.type) errors.type = 'Pilih salah satu tipe kos'
  }
  if (step === 1) {
    if (!form.region_code) errors.region_code = 'Lengkapi provinsi sampai kelurahan/desa'
    if (form.postal_code && form.postal_code.length !== 5) errors.postal_code = 'Kode pos harus 5 digit'
    if (!form.address.trim()) errors.address = 'Alamat jalan wajib diisi'
  }
  return errors
}

export default function KosCreate() {
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(EMPTY_KOS)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const update = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const last = step === STEPS.length - 1

  const next = async () => {
    const found = validate(step, form)
    setErrors(found)
    if (Object.keys(found).length) return
    if (!last) return setStep(step + 1)
    setSaving(true)
    try {
      const res = await post('owner/properties/save.php', form)
      toast('Kos berhasil dibuat. Sekarang tambahkan foto.')
      navigate(`/owner/properties/${res.id}/photos`, { replace: true })
    } catch (err) {
      toast(err.message, 'error')
      setSaving(false)
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Button component={RouterLink} to="/owner/properties" startIcon={<ArrowBackIcon />} color="inherit" sx={{ ml: -1, mb: 2 }}>Kos Saya</Button>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>Tambah kos baru</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Empat langkah singkat. Foto dan tipe kamar ditambahkan setelahnya.</Typography>
      <Stepper activeStep={step} alternativeLabel sx={{ mb: 3 }}>
        {STEPS.map((s) => <Step key={s.label}><StepLabel>{s.label}</StepLabel></Step>)}
      </Stepper>
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>{STEPS[step].title}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>{STEPS[step].text}</Typography>
        <Stack component="form" noValidate spacing={2.5} onSubmit={(e) => { e.preventDefault(); next() }}>
          {step === 0 && <><NameField form={form} update={update} error={errors.name} /><TypeField form={form} update={update} error={errors.type} /></>}
          {step === 1 && <LocationFields form={form} update={update} errors={errors} />}
          {step === 2 && <FacilityFields form={form} update={update} />}
          {step === 3 && <DescriptionFields form={form} update={update} />}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 2 }}>
            <Button color="inherit" disabled={step === 0} onClick={() => setStep(step - 1)}>Kembali</Button>
            <Button type="submit" variant="contained" disabled={saving}>{last ? (saving ? 'Menyimpan...' : 'Simpan & lanjut ke foto') : 'Lanjut'}</Button>
          </Box>
        </Stack>
      </Paper>
    </Container>
  )
}

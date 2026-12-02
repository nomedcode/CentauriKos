import { Autocomplete, Box, ButtonBase, Chip, Icon, Stack, TextField, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import CheckIcon from '@mui/icons-material/Check'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import { useEffect, useState } from 'react'
import { api, useApi } from '../../api'

export const EMPTY_KOS = { name: '', type: '', region_code: '', postal_code: '', address: '', description: '', rules: '', facilities: [], status: 'active' }

export const kosToForm = (k) => ({
  ...EMPTY_KOS,
  name: k.name,
  type: k.type,
  region_code: k.region_code || '',
  postal_code: k.postal_code || '',
  address: k.address,
  description: k.description || '',
  rules: k.rules || '',
  status: k.status,
  facilities: k.facilities.map((f) => f.id),
})

const TYPES = [
  ['putra', 'Putra', 'man', 'Khusus penyewa laki-laki'],
  ['putri', 'Putri', 'woman', 'Khusus penyewa perempuan'],
  ['campur', 'Campur', 'groups', 'Untuk putra dan putri'],
]

const RULES = ['Jam malam pukul 22.00', 'Dilarang merokok di dalam kamar', 'Tidak boleh membawa hewan peliharaan', 'Tamu menginap wajib lapor pengelola', 'Jaga kebersihan area bersama', 'Pembayaran paling lambat tanggal 5']

export function NameField({ form, update, error }) {
  return (
    <TextField
      label="Nama kos"
      required
      autoFocus
      placeholder="mis. Kos Melati Tebet"
      value={form.name}
      onChange={(e) => update('name', e.target.value)}
      error={!!error}
      helperText={error || 'Gunakan nama yang mudah diingat. Nama daerah membantu pencari menemukan kosmu.'}
    />
  )
}

export function TypeField({ form, update, error }) {
  return (
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>Kos ini untuk siapa? *</Typography>
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
        {TYPES.map(([value, label, icon, text]) => {
          const on = form.type === value
          return (
            <ButtonBase
              key={value}
              onClick={() => update('type', value)}
              sx={{ position: 'relative', display: 'block', textAlign: 'left', p: 2, borderRadius: 1, border: 2, borderColor: on ? 'text.primary' : 'divider', bgcolor: on ? 'grey.50' : 'transparent' }}
            >
              {on && <CheckCircleIcon sx={{ position: 'absolute', top: 10, right: 10, fontSize: 20 }} />}
              <Icon sx={{ fontSize: 28, mb: 1 }}>{icon}</Icon>
              <Typography sx={{ fontWeight: 600 }}>{label}</Typography>
              <Typography variant="body2" color="text.secondary">{text}</Typography>
            </ButtonBase>
          )
        })}
      </Box>
      {error && <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.5 }}>{error}</Typography>}
    </Box>
  )
}

const regionCache = new Map()

function useRegions(parent, root = false) {
  const key = root ? 'root' : parent
  const [list, setList] = useState(() => regionCache.get(key) || null)
  useEffect(() => {
    if (!root && !parent) return setList([])
    if (regionCache.has(key)) return setList(regionCache.get(key))
    let cancelled = false
    setList(null)
    api('regions.php', { params: root ? {} : { parent } })
      .then((data) => { regionCache.set(key, data); if (!cancelled) setList(data) })
      .catch(() => !cancelled && setList([]))
    return () => { cancelled = true }
  }, [key])
  return list
}

const splitCode = (code) => {
  const p = (code || '').split('.')
  return p.length === 4 ? [p[0], p.slice(0, 2).join('.'), p.slice(0, 3).join('.'), code] : ['', '', '', '']
}

const LEVELS = [['Provinsi', 'Pilih provinsi'], ['Kota / kabupaten', 'Pilih kota atau kabupaten'], ['Kecamatan', 'Pilih kecamatan'], ['Kelurahan / desa', 'Pilih kelurahan atau desa']]

export function LocationFields({ form, update, errors = {} }) {
  const [path, setPath] = useState(() => splitCode(form.region_code))
  const lists = [useRegions('', true), useRegions(path[0]), useRegions(path[1]), useRegions(path[2])]

  useEffect(() => {
    if (form.region_code && form.region_code !== path[3]) setPath(splitCode(form.region_code))
  }, [form.region_code])

  const select = (level, option) => {
    const next = [...path.slice(0, level), option?.code || '', '', '', ''].slice(0, 4)
    setPath(next)
    update('region_code', next[3])
  }

  return (
    <>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
        {LEVELS.map(([label, placeholder], i) => {
          const waiting = i > 0 && !path[i - 1]
          return (
            <Autocomplete
              key={label}
              options={lists[i] || []}
              loading={!lists[i] && !waiting}
              disabled={waiting}
              value={(lists[i] || []).find((o) => o.code === path[i]) || null}
              onChange={(e, option) => select(i, option)}
              getOptionLabel={(o) => o.name}
              isOptionEqualToValue={(o, v) => o.code === v.code}
              noOptionsText="Tidak ditemukan"
              loadingText="Memuat..."
              renderInput={(params) => (
                <TextField
                  {...params}
                  label={label}
                  required
                  placeholder={waiting ? `Pilih ${LEVELS[i - 1][0].toLowerCase()} dulu` : placeholder}
                  error={!!errors.region_code && !path[i]}
                  helperText={i === 3 && errors.region_code && !path[3] ? errors.region_code : undefined}
                />
              )}
            />
          )
        })}
      </Box>
      <TextField
        label="Kode pos"
        placeholder="mis. 12810"
        value={form.postal_code}
        onChange={(e) => update('postal_code', e.target.value.replace(/\D/g, '').slice(0, 5))}
        error={!!errors.postal_code}
        helperText={errors.postal_code || 'Opsional, 5 digit.'}
        sx={{ maxWidth: { sm: 'calc(50% - 6px)' } }}
        slotProps={{ htmlInput: { inputMode: 'numeric' } }}
      />
      <TextField
        label="Alamat jalan"
        required
        multiline
        minRows={2}
        placeholder="Nama jalan, nomor rumah, RT/RW, dan patokan. mis. Jl. Tebet Barat Dalam No. 12, RT 04/RW 02, dekat Masjid Al-Ikhlas"
        value={form.address}
        onChange={(e) => update('address', e.target.value)}
        error={!!errors.address}
        helperText={errors.address || 'Tulis selengkap mungkin agar penyewa mudah menemukan lokasi.'}
      />
    </>
  )
}

export function FacilityFields({ form, update }) {
  const { data: facilities } = useApi('facilities.php')
  const toggle = (id) => update('facilities', form.facilities.includes(id) ? form.facilities.filter((x) => x !== id) : [...form.facilities, id])
  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{form.facilities.length} fasilitas dipilih</Typography>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
        {(facilities || []).map((f) => {
          const on = form.facilities.includes(f.id)
          return (
            <Chip
              key={f.id}
              label={f.name}
              icon={on ? <CheckIcon /> : <Icon>{f.icon}</Icon>}
              onClick={() => toggle(f.id)}
              color={on ? 'primary' : 'default'}
              variant={on ? 'filled' : 'outlined'}
              sx={{ height: 36, px: 0.5 }}
            />
          )
        })}
      </Stack>
    </Box>
  )
}

export function DescriptionFields({ form, update }) {
  const lines = form.rules.split('\n').map((l) => l.trim()).filter(Boolean)
  const addRule = (rule) => update('rules', [...lines, rule].join('\n'))
  return (
    <>
      <TextField
        label="Deskripsi"
        multiline
        minRows={4}
        placeholder="Ceritakan suasana kos, akses ke kampus/kantor, transportasi terdekat, dan hal yang membuat kosmu nyaman."
        value={form.description}
        onChange={(e) => update('description', e.target.value)}
        helperText={`${form.description.length}/5000 karakter`}
        slotProps={{ htmlInput: { maxLength: 5000 } }}
      />
      <Box>
        <TextField
          label="Peraturan kos"
          multiline
          minRows={3}
          placeholder={'Tulis satu peraturan per baris'}
          value={form.rules}
          onChange={(e) => update('rules', e.target.value)}
          helperText="Satu peraturan per baris."
        />
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, mb: 1 }}>Tambah cepat:</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
          {RULES.filter((r) => !lines.includes(r)).map((r) => <Chip key={r} size="small" variant="outlined" icon={<AddIcon />} label={r} onClick={() => addRule(r)} />)}
        </Stack>
      </Box>
    </>
  )
}

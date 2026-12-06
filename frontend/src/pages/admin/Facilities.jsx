import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Icon, IconButton, Link, Stack, TableCell, TableRow, TextField, Typography } from '@mui/material'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import { post, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'
import { DataTable, EmptyRow, TableSearch } from '../../components/DataTable'

// Facilities are a small fixed list (the forms need all of them), so search and sort run in the browser.
const COLUMNS = [
  { label: 'Ikon', width: 60 }, // the same data as "Kode ikon", which sorts it
  { key: 'name', label: 'Nama' },
  { key: 'icon', label: 'Kode ikon' },
  { label: '' },
]

export default function Facilities() {
  const toast = useToast()
  const { data, loading, error, reload } = useApi('facilities')
  const [form, setForm] = useState(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' })
  const changeSort = (key) => setSort({ key, dir: key === sort.key && sort.dir === 'asc' ? 'desc' : 'asc' })
  const term = search.toLowerCase()
  const rows = data
    ?.filter((f) => f.name.toLowerCase().includes(term) || f.icon.toLowerCase().includes(term))
    .sort((a, b) => a[sort.key].localeCompare(b[sort.key], 'id') * (sort.dir === 'asc' ? 1 : -1))

  const save = async () => {
    try {
      await post('admin/facilities/save', form)
      toast('Fasilitas disimpan')
      setForm(null)
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const remove = async (f) => {
    if (!window.confirm(`Hapus fasilitas ${f.name}? Fasilitas ini juga akan dihapus dari semua kos.`)) return
    await post('admin/facilities/delete', { id: f.id }).catch((e) => toast(e.message, 'error'))
    reload()
  }

  return (
    <Box sx={{ maxWidth: 'md' }}>
      <PageTitle title="Fasilitas" action={<Button variant="contained" onClick={() => setForm({ name: '', icon: 'check_circle' })}>Tambah Fasilitas</Button>} />
      <TableSearch value={search} onChange={setSearch} placeholder="Cari fasilitas" sx={{ mb: 2 }} />
      <ErrorBox message={error} />
      <DataTable columns={COLUMNS} sort={sort.key} dir={sort.dir} onSort={changeSort}>
        {!data && <SkeletonRows columns={COLUMNS.length} />}
        {rows?.map((f) => (
          <TableRow key={f.id} hover>
            <TableCell><Icon color="action" fontSize="small">{f.icon}</Icon></TableCell>
            <TableCell>{f.name}</TableCell>
            <TableCell><code>{f.icon}</code></TableCell>
            <TableCell align="right">
              <IconButton size="small" onClick={() => setForm(f)}><EditOutlinedIcon fontSize="small" /></IconButton>
              <IconButton size="small" onClick={() => remove(f)}><DeleteOutlineIcon fontSize="small" /></IconButton>
            </TableCell>
          </TableRow>
        ))}
        {rows && !rows.length && <EmptyRow columns={COLUMNS.length} text="Fasilitas tidak ditemukan" />}
      </DataTable>
      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{form?.id ? 'Ubah' : 'Tambah'} Fasilitas</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField label="Nama" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <TextField label="Kode ikon Material" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
                <Icon>{form.icon}</Icon>
              </Stack>
              <Typography variant="caption" color="text.secondary">Lihat daftar ikon di <Link href="https://fonts.google.com/icons?icon.set=Material+Icons" target="_blank" rel="noreferrer">Google Fonts Icons</Link>, contoh: wifi, ac_unit, bed.</Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)}>Batal</Button>
          <Button variant="contained" onClick={save}>Simpan</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

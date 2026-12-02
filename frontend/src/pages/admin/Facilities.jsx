import { useState } from 'react'
import { Button, Container, Dialog, DialogActions, DialogContent, DialogTitle, Icon, IconButton, Link, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import { post, useApi } from '../../api'
import { useToast } from '../../components/Toast'
import { ErrorBox, PageTitle } from '../../components/Common'
import { SkeletonRows } from '../../components/Skeletons'

export default function Facilities() {
  const toast = useToast()
  const { data, loading, error, reload } = useApi('facilities.php')
  const [form, setForm] = useState(null)

  const save = async () => {
    try {
      await post('admin/facilities/save.php', form)
      toast('Fasilitas disimpan')
      setForm(null)
      reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const remove = async (f) => {
    if (!window.confirm(`Hapus fasilitas ${f.name}? Fasilitas ini juga akan dihapus dari semua kos.`)) return
    await post('admin/facilities/delete.php', { id: f.id }).catch((e) => toast(e.message, 'error'))
    reload()
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <PageTitle title="Fasilitas" action={<Button variant="contained" onClick={() => setForm({ name: '', icon: 'check_circle' })}>Tambah Fasilitas</Button>} />
      <ErrorBox message={error} />
      {(
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell width={60}>Ikon</TableCell>
                <TableCell>Nama</TableCell>
                <TableCell>Kode ikon</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!data && <SkeletonRows columns={4} />}
              {(data || []).map((f) => (
                <TableRow key={f.id}>
                  <TableCell><Icon color="action">{f.icon}</Icon></TableCell>
                  <TableCell>{f.name}</TableCell>
                  <TableCell><code>{f.icon}</code></TableCell>
                  <TableCell align="right">
                    <IconButton size="small" onClick={() => setForm(f)}><EditOutlinedIcon fontSize="small" /></IconButton>
                    <IconButton size="small" onClick={() => remove(f)}><DeleteOutlineIcon fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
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
    </Container>
  )
}

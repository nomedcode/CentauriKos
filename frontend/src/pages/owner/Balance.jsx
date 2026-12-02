import { useState } from 'react'
import { Link as RouterLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { Alert, Autocomplete, Box, Button, Chip, Container, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Typography } from '@mui/material'
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined'
import { formatDateTime, post, rupiah, shortRupiah, useApi } from '../../api'
import { useAuth } from '../../auth'
import { useToast } from '../../components/Toast'
import { ErrorBox, gridCols, PageTitle, StatCard, WithdrawalStatus } from '../../components/Common'
import { digits, FormSection, MoneyField } from '../../components/FormParts'
import { Block, StatGridSkeleton } from '../../components/Skeletons'

const BASE = '/owner/balance'
const TABS = [['', 'Riwayat penarikan'], ['withdraw', 'Tarik saldo'], ['bank', 'Rekening bank']]
const BANKS = ['BCA', 'BRI', 'BNI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'Danamon', 'BTN', 'OCBC', 'Bank Jago', 'SeaBank', 'Jenius / SMBC']

export default function Balance() {
  const { pathname } = useLocation()
  const { data, error, reload } = useApi('owner/withdrawals/list.php')
  const tab = TABS.find(([t]) => t && pathname.startsWith(`${BASE}/${t}`))?.[0] ?? ''

  return (
    <Container sx={{ py: 4 }}>
      <PageTitle title="Saldo & Penarikan" subtitle="Pembayaran penyewa masuk ke saldomu dan dapat ditarik ke rekening bank." />
      <ErrorBox message={error} />
      {data ? (
        <Box sx={gridCols(1, 2, 4)}>
          <StatCard icon="account_balance_wallet" label="Saldo tersedia" value={rupiah(data.balance.balance)} />
          <StatCard icon="payments" label="Total pendapatan" value={rupiah(data.balance.earned)} />
          <StatCard icon="hourglass_top" label="Sedang diproses" value={rupiah(data.balance.pending_withdrawal)} />
          <StatCard icon="check_circle" label="Sudah ditarik" value={rupiah(data.balance.withdrawn)} />
        </Box>
      ) : <StatGridSkeleton count={4} cols={[1, 2, 4]} />}
      <Tabs value={tab} variant="scrollable" allowScrollButtonsMobile sx={{ borderBottom: 1, borderColor: 'divider', mt: 3, mb: 3 }}>
        {TABS.map(([t, label]) => <Tab key={t} value={t} label={label} component={RouterLink} to={t ? `${BASE}/${t}` : BASE} />)}
      </Tabs>
      {data ? <Outlet context={{ data, reload }} /> : <Block height={240} />}
    </Container>
  )
}

export function WithdrawHistory() {
  const { data } = useOutletContext()
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Tanggal</TableCell>
            <TableCell align="right">Nominal</TableCell>
            <TableCell>Rekening</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Keterangan</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.items.map((w) => (
            <TableRow key={w.id}>
              <TableCell>{formatDateTime(w.created_at)}</TableCell>
              <TableCell align="right">{rupiah(w.amount)}</TableCell>
              <TableCell>{w.bank_name} {w.bank_account_no}</TableCell>
              <TableCell><WithdrawalStatus status={w.status} /></TableCell>
              <TableCell>{[w.transfer_ref && `Ref: ${w.transfer_ref}`, w.admin_note].filter(Boolean).join(' · ') || '-'}</TableCell>
            </TableRow>
          ))}
          {!data.items.length && (
            <TableRow>
              <TableCell colSpan={5} align="center" sx={{ color: 'text.secondary', py: 5 }}>
                Belum ada penarikan. <Button component={RouterLink} to={`${BASE}/withdraw`} size="small">Tarik saldo</Button>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function BankSummary({ user }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ width: 44, height: 44, borderRadius: 1, bgcolor: 'grey.100', display: 'grid', placeItems: 'center', flexShrink: 0 }}><AccountBalanceOutlinedIcon /></Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>{user.bank_name} · {user.bank_account_no}</Typography>
        <Typography variant="body2" color="text.secondary">a.n. {user.bank_account_name}</Typography>
      </Box>
      <Button component={RouterLink} to={`${BASE}/bank`} size="small">Ubah</Button>
    </Paper>
  )
}

export function WithdrawForm() {
  const { data, reload } = useOutletContext()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const balance = data.balance.balance
  const min = data.min_withdrawal
  const value = Number(amount) || 0
  const error = value && value < min ? `Minimal penarikan ${rupiah(min)}` : value > balance ? 'Melebihi saldo tersedia' : ''
  const quick = [100000, 500000, 1000000].filter((v) => v >= min && v < balance)

  if (!user.bank_account_no) {
    return (
      <Alert severity="warning" action={<Button component={RouterLink} to={`${BASE}/bank`} color="inherit" size="small">Isi rekening</Button>}>
        Isi rekening bank dulu supaya saldo bisa ditransfer.
      </Alert>
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!value || error) return
    setSaving(true)
    try {
      await post('owner/withdrawals/request.php', { amount: value })
      await reload()
      toast('Permintaan penarikan dikirim')
      navigate(BASE)
    } catch (err) {
      toast(err.message, 'error')
      setSaving(false)
    }
  }

  return (
    <Stack component="form" spacing={3} onSubmit={submit} sx={{ maxWidth: 560 }}>
      <FormSection title="Berapa yang ingin ditarik?" description={`Saldo tersedia ${rupiah(balance)}`}>
        <MoneyField label="Nominal penarikan" autoFocus value={amount} onChange={setAmount} error={!!error} helperText={error || `Minimal ${rupiah(min)}`} disabled={balance < min} />
        {balance >= min && (
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {quick.map((v) => <Chip key={v} label={shortRupiah(v)} variant={value === v ? 'filled' : 'outlined'} color={value === v ? 'primary' : 'default'} onClick={() => setAmount(String(v))} />)}
            <Chip label="Semua saldo" variant={value === balance ? 'filled' : 'outlined'} color={value === balance ? 'primary' : 'default'} onClick={() => setAmount(String(balance))} />
          </Stack>
        )}
        {balance < min && <Alert severity="info">Saldo belum mencapai minimal penarikan {rupiah(min)}.</Alert>}
      </FormSection>
      <FormSection title="Ditransfer ke">
        <BankSummary user={user} />
        <Typography variant="body2" color="text.secondary">Admin memproses penarikan secara manual, biasanya dalam 1–2 hari kerja.</Typography>
      </FormSection>
      <Button type="submit" variant="contained" size="large" disabled={!value || !!error || saving} sx={{ alignSelf: 'flex-start' }}>
        {saving ? 'Mengirim...' : value && !error ? `Tarik ${rupiah(value)}` : 'Ajukan penarikan'}
      </Button>
    </Stack>
  )
}

export function BankForm() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ bank_name: user.bank_name || '', bank_account_no: user.bank_account_no || '', bank_account_name: user.bank_account_name || user.name })
  const [saving, setSaving] = useState(false)
  const firstTime = !user.bank_account_no

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      setUser(await post('owner/bank.php', form))
      toast('Rekening disimpan')
      if (firstTime) navigate(`${BASE}/withdraw`)
    } catch (err) {
      toast(err.message, 'error')
    }
    setSaving(false)
  }

  return (
    <Stack component="form" spacing={3} onSubmit={submit} sx={{ maxWidth: 560 }}>
      <FormSection title="Rekening bank" description="Saldo ditransfer ke rekening ini. Pastikan data sesuai buku tabungan.">
        <Autocomplete
          freeSolo
          options={BANKS}
          inputValue={form.bank_name}
          onInputChange={(e, v) => setForm((f) => ({ ...f, bank_name: v }))}
          renderInput={(params) => <TextField {...params} label="Nama bank" required placeholder="Pilih atau ketik nama bank" />}
        />
        <TextField label="Nomor rekening" required value={form.bank_account_no} onChange={(e) => setForm({ ...form, bank_account_no: digits(e.target.value) })} slotProps={{ htmlInput: { inputMode: 'numeric' } }} helperText="Hanya angka, tanpa spasi atau tanda baca." />
        <TextField label="Nama pemilik rekening" required value={form.bank_account_name} onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })} helperText="Harus sama dengan nama di rekening bank." />
      </FormSection>
      <Button type="submit" variant="contained" disabled={saving} sx={{ alignSelf: 'flex-start' }}>{saving ? 'Menyimpan...' : 'Simpan rekening'}</Button>
    </Stack>
  )
}

import { useState } from 'react'
import { Link as RouterLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { Alert, Autocomplete, Box, Button, Chip, Paper, Stack, Tab, TableCell, TableRow, Tabs, TextField, Typography } from '@mui/material'
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined'
import { formatDateTime, post, rupiah, shortRupiah, useApi, usePagedApi, useUrlFilters, WITHDRAWAL_STATUS } from '../../api'
import { TablePaging } from '../../components/Paging'
import { DataTable, TableFilters, useTableSort } from '../../components/DataTable'
import { useAuth } from '../../auth'
import { useToast } from '../../components/Toast'
import { ErrorBox, gridCols, PageTitle, StatCard, WithdrawalStatus } from '../../components/Common'
import { digits, FormSection, MoneyField } from '../../components/FormParts'
import { Block, SkeletonRows, StatGridSkeleton } from '../../components/Skeletons'

const BASE = '/console/owner/balance'
const HISTORY_PAGE_SIZE = 20
const TABS = [['', 'Riwayat penarikan'], ['withdraw', 'Tarik saldo'], ['bank', 'Rekening bank']]
const BANKS = ['BCA', 'BRI', 'BNI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'Danamon', 'BTN', 'OCBC', 'Bank Jago', 'SeaBank', 'Jenius / SMBC']

export default function Balance() {
  const { pathname } = useLocation()
  const { data, error, reload } = useApi('owner/withdrawals/balance')
  const tab = TABS.find(([t]) => t && pathname.startsWith(`${BASE}/${t}`))?.[0] ?? ''

  return (
    <Box>
      <PageTitle title="Saldo & Penarikan" subtitle="Pembayaran penyewa masuk ke saldomu dan dapat ditarik ke rekening bank." />
      <ErrorBox message={error} />
      {data ? (
        <Box sx={gridCols(1, 2, 4)}>
          <StatCard icon="account_balance_wallet" label="Saldo tersedia" value={rupiah(data.balance.balance)} />
          <StatCard icon="payments" label="Total pendapatan" value={rupiah(data.balance.earned)} />
          <StatCard icon="hourglass_top" label="Sedang diproses" value={rupiah(data.balance.pendingWithdrawal)} />
          <StatCard icon="check_circle" label="Sudah ditarik" value={rupiah(data.balance.withdrawn)} />
        </Box>
      ) : <StatGridSkeleton count={4} cols={[1, 2, 4]} />}
      <Tabs value={tab} variant="scrollable" allowScrollButtonsMobile sx={{ borderBottom: 1, borderColor: 'divider', mt: 3, mb: 3 }}>
        {TABS.map(([t, label]) => <Tab key={t} value={t} label={label} component={RouterLink} to={t ? `${BASE}/${t}` : BASE} />)}
      </Tabs>
      {data ? <Outlet context={{ data, reload }} /> : <Block height={240} />}
    </Box>
  )
}

const HISTORY_FILTERS = [
  { key: 'bank', label: 'Rekening' },
  { key: 'status', label: 'Status', options: [['', 'Semua'], ...Object.entries(WITHDRAWAL_STATUS).map(([value, s]) => [value, s.label])] },
]

const HISTORY_COLUMNS = [
  { key: 'createdAt', label: 'Tanggal' },
  { key: 'amount', label: 'Nominal', align: 'right' },
  { key: 'bank', label: 'Rekening' },
  { key: 'status', label: 'Status' },
  { key: 'note', label: 'Keterangan' },
]

export function WithdrawHistory() {
  const [filters, setFilter] = useUrlFilters()
  const sorting = useTableSort(filters, setFilter, 'createdAt')
  const { items, total, page, limit, setPage, loading } = usePagedApi('owner/withdrawals/list', filters, HISTORY_PAGE_SIZE)
  return (
    <>
      <TableFilters fields={HISTORY_FILTERS} values={filters} onChange={setFilter} />
      <DataTable columns={HISTORY_COLUMNS} {...sorting} dimmed={loading && !!items} footer={<TablePaging total={total} page={page} limit={limit} onChange={setPage} />}>
        {!items && <SkeletonRows columns={HISTORY_COLUMNS.length} />}
        {items?.map((w) => (
          <TableRow key={w.id} hover>
            <TableCell>{formatDateTime(w.createdAt)}</TableCell>
            <TableCell align="right">{rupiah(w.amount)}</TableCell>
            <TableCell>{w.bankName} {w.bankAccountNo}</TableCell>
            <TableCell><WithdrawalStatus status={w.status} /></TableCell>
            <TableCell>{[w.transferRef && `Ref: ${w.transferRef}`, w.adminNote].filter(Boolean).join(' · ') || '-'}</TableCell>
          </TableRow>
        ))}
        {items && !items.length && (
          <TableRow>
            <TableCell colSpan={HISTORY_COLUMNS.length} align="center" sx={{ color: 'text.secondary', py: 5 }}>
              {Object.keys(filters).some((key) => !['sort', 'dir'].includes(key)) ? 'Tidak ada penarikan yang cocok' : <>Belum ada penarikan. <Button component={RouterLink} to={`${BASE}/withdraw`} size="small">Tarik saldo</Button></>}
            </TableCell>
          </TableRow>
        )}
      </DataTable>
    </>
  )
}

function BankSummary({ user }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ width: 44, height: 44, borderRadius: 1, bgcolor: 'grey.100', display: 'grid', placeItems: 'center', flexShrink: 0 }}><AccountBalanceOutlinedIcon /></Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>{user.bankName} · {user.bankAccountNo}</Typography>
        <Typography variant="body2" color="text.secondary">a.n. {user.bankAccountName}</Typography>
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
  const min = data.minWithdrawal
  const value = Number(amount) || 0
  const error = value && value < min ? `Minimal penarikan ${rupiah(min)}` : value > balance ? 'Melebihi saldo tersedia' : ''
  const quick = [100000, 500000, 1000000].filter((v) => v >= min && v < balance)

  if (!user.bankAccountNo) {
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
      await post('owner/withdrawals/request', { amount: value })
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
  const [form, setForm] = useState({ bankName: user.bankName || '', bankAccountNo: user.bankAccountNo || '', bankAccountName: user.bankAccountName || user.name })
  const [saving, setSaving] = useState(false)
  const firstTime = !user.bankAccountNo

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      setUser(await post('owner/bank', form))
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
          inputValue={form.bankName}
          onInputChange={(e, v) => setForm((f) => ({ ...f, bankName: v }))}
          renderInput={(params) => <TextField {...params} label="Nama bank" required placeholder="Pilih atau ketik nama bank" />}
        />
        <TextField label="Nomor rekening" required value={form.bankAccountNo} onChange={(e) => setForm({ ...form, bankAccountNo: digits(e.target.value) })} slotProps={{ htmlInput: { inputMode: 'numeric' } }} helperText="Hanya angka, tanpa spasi atau tanda baca." />
        <TextField label="Nama pemilik rekening" required value={form.bankAccountName} onChange={(e) => setForm({ ...form, bankAccountName: e.target.value })} helperText="Harus sama dengan nama di rekening bank." />
      </FormSection>
      <Button type="submit" variant="contained" disabled={saving} sx={{ alignSelf: 'flex-start' }}>{saving ? 'Menyimpan...' : 'Simpan rekening'}</Button>
    </Stack>
  )
}

import { useEffect, useState } from 'react'
import { InputAdornment, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, TextField } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'

const SEARCH_DEBOUNCE_MS = 400

// Console tables: bordered cells (lines between columns), compact striped rows.
const tableSx = {
  '& .MuiTableCell-root': { py: 0.5, px: 1.5, borderRight: 1, borderColor: 'divider' },
  '& .MuiTableCell-root:last-of-type': { borderRight: 0 },
  '& .MuiTableCell-head': { py: 0.75, fontWeight: 600, color: 'text.secondary', whiteSpace: 'nowrap', bgcolor: 'grey.50' },
  '& .MuiTableBody-root .MuiTableRow-root:nth-of-type(even)': { bgcolor: 'grey.50' },
  '& .MuiTableBody-root .MuiTableRow-root.MuiTableRow-hover:hover': { bgcolor: 'grey.100' },
}

/**
 * Sort state kept in the URL (?sort=&dir=). Clicking a new column sorts it ascending; clicking it again flips the direction.
 * `defaultSort`/`defaultDir` must match the backend default so the arrow shows the real order.
 */
export function useTableSort(filters, setFilter, defaultSort, defaultDir = 'desc') {
  const sort = filters.sort || defaultSort
  const dir = filters.dir || (filters.sort ? 'asc' : defaultDir)
  const onSort = (key) => setFilter({ sort: key, dir: key === sort && dir === 'asc' ? 'desc' : 'asc' })
  return { sort, dir, onSort }
}

/**
 * Console table: bordered, compact striped rows and sortable headers.
 * columns: [{ key, label, align, width }]. A column without `key` (e.g. actions) is not sortable.
 */
export function DataTable({ columns, sort, dir, onSort, dimmed = false, footer, children }) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small" sx={{ ...tableSx, opacity: dimmed ? 0.6 : 1, transition: 'opacity .15s' }}>
        <TableHead>
          <TableRow>
            {columns.map((column, index) => (
              <TableCell key={index} align={column.align} width={column.width} sortDirection={sort === column.key ? dir : false}>
                {column.key && onSort ? (
                  <TableSortLabel active={sort === column.key} direction={sort === column.key ? dir : 'asc'} onClick={() => onSort(column.key)}>
                    {column.label}
                  </TableSortLabel>
                ) : column.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>{children}</TableBody>
      </Table>
      {footer}
    </TableContainer>
  )
}

/** A full-width row for "no data" messages. */
export function EmptyRow({ columns, text }) {
  return (
    <TableRow>
      <TableCell colSpan={columns} align="center" sx={{ py: 4, color: 'text.secondary' }}>{text}</TableCell>
    </TableRow>
  )
}

/** Text field that applies its value after a short pause (or on Enter). */
function DebouncedField({ value = '', onChange, label, placeholder, icon = false, sx }) {
  const [text, setText] = useState(value)

  useEffect(() => { setText(value) }, [value])

  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onChange(text.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <TextField
      value={text}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && onChange(text.trim())}
      label={label}
      placeholder={placeholder}
      slotProps={{
        input: icon ? { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } : undefined,
        htmlInput: { 'aria-label': label || placeholder },
      }}
      sx={sx}
    />
  )
}

/** One search box for a whole (client-side) list. */
export function TableSearch({ value, onChange, placeholder, sx }) {
  return <DebouncedField value={value} onChange={onChange} placeholder={placeholder} icon sx={{ maxWidth: { sm: 320 }, ...sx }} />
}

/**
 * Filter bar above a console table, for the columns where searching makes sense.
 * fields: [{ key, label }] for text search, or [{ key, label, options: [[value, label], ...] }] for a dropdown.
 * values/onChange(key, value): the current values and how to change one (usually URL filters).
 */
export function TableFilters({ fields, values, onChange }) {
  return (
    <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
      {fields.map((field) => field.options ? (
        <TextField key={field.key} select label={field.label} value={values[field.key] ?? ''} onChange={(e) => onChange(field.key, e.target.value)} sx={{ width: { xs: '100%', sm: 180 } }}>
          {field.options.map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
      ) : (
        <DebouncedField key={field.key} label={field.label} value={values[field.key] ?? ''} onChange={(value) => onChange(field.key, value)} sx={{ width: { xs: '100%', sm: 200 } }} />
      ))}
    </Stack>
  )
}

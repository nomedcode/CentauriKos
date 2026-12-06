import { Box, Pagination, TablePagination } from '@mui/material'

// Footer of a paged table: "1–20 dari 134" with previous/next buttons.
export function TablePaging({ total, page, limit, onChange }) {
  if (!total) return null
  return (
    <TablePagination
      component="div"
      count={total}
      page={page - 1}
      rowsPerPage={limit}
      rowsPerPageOptions={[]}
      onPageChange={(_, next) => onChange(next + 1)}
      labelDisplayedRows={({ from, to, count }) => `${from}–${to} dari ${count}`}
      getItemAriaLabel={(type) => (type === 'next' ? 'Halaman berikutnya' : 'Halaman sebelumnya')}
      slotProps={{ actions: { previousButton: { size: 'small' }, nextButton: { size: 'small' } } }}
      sx={{
        borderTop: 1,
        borderColor: 'divider',
        '& .MuiTablePagination-toolbar': { minHeight: 0, py: 0.25, px: 1, pl: 1.5 },
        '& .MuiTablePagination-displayedRows': { my: 0, fontSize: 13 },
        '& .MuiTablePagination-actions': { ml: 1 },
      }}
    />
  )
}

// Numbered pages under a card grid. Hidden when everything fits on one page.
export function PagePaging({ page, pages, onChange }) {
  if (pages <= 1) return null
  const change = (_, next) => {
    onChange(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
      <Pagination count={pages} page={page} onChange={change} shape="rounded" />
    </Box>
  )
}

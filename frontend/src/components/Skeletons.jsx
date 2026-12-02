import { Box, Card, CardContent, Container, Paper, Skeleton, Stack, TableCell, TableRow, Typography } from '@mui/material'
import { gridCols, kosGrid } from './Common'

export const Text = ({ variant = 'body1', width = '60%', sx }) => <Typography variant={variant} sx={sx}><Skeleton width={width} /></Typography>

export const Block = ({ width = '100%', height, sx }) => <Skeleton variant="rounded" width={width} height={height} sx={sx} />

export function KosCardSkeleton() {
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ aspectRatio: '4 / 3' }}><Skeleton variant="rectangular" width="100%" height="100%" /></Box>
      <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
          <Text width="60%" sx={{ flex: 1 }} />
          <Text variant="body2" width={48} />
        </Stack>
        <Text variant="body2" width="45%" />
        <Text variant="body2" width="85%" />
        <Text width="50%" sx={{ mt: 'auto', pt: 1 }} />
      </CardContent>
    </Card>
  )
}

export function KosGridSkeleton({ count = 8 }) {
  return <Box sx={kosGrid}>{Array.from({ length: count }, (_, i) => <KosCardSkeleton key={i} />)}</Box>
}

export function StatCardSkeleton() {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, display: 'flex', gap: 2, alignItems: 'center' }}>
      <Block width={48} height={48} sx={{ flexShrink: 0 }} />
      <Box sx={{ flex: 1 }}>
        <Text variant="body2" width="55%" />
        <Text variant="h6" width="40%" />
      </Box>
    </Paper>
  )
}

export function StatGridSkeleton({ count, cols = [1, 2, 3] }) {
  return <Box sx={gridCols(...cols)}>{Array.from({ length: count }, (_, i) => <StatCardSkeleton key={i} />)}</Box>
}

export function SkeletonRows({ columns, rows = 6 }) {
  return Array.from({ length: rows }, (_, r) => (
    <TableRow key={r}>
      {Array.from({ length: columns }, (_, c) => <TableCell key={c}><Skeleton width={c === 0 ? '80%' : '60%'} /></TableCell>)}
    </TableRow>
  ))
}

export function PageSkeleton() {
  return (
    <Container sx={{ py: 4 }}>
      <Text variant="h5" width={240} sx={{ mb: 3 }} />
      <Stack spacing={2}>
        <Block height={120} />
        <Block height={240} />
      </Stack>
    </Container>
  )
}

/** Formats an integer amount as Rupiah with dot thousand separators, e.g. "Rp1.500.000". */
export function formatRupiah(amount: number): string {
  const digits = Math.round(amount).toString()
  return 'Rp' + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

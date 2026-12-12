// "12,5" / "12.5" -> units with `decimals`; null for an invalid string
export function parseUnits(text: string, decimals: number): bigint | null {
  const s = text.replace(/\s/g, '').replace(',', '.')
  if (!/^\d*\.?\d*$/.test(s) || s === '' || s === '.') return null
  const [int, frac = ''] = s.split('.')
  if (frac.length > decimals) return null
  return BigInt(int || '0') * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, '0') || '0')
}

// units -> "1 234,56" (ru-RU), with up to `maxFrac` significant fraction digits
export function formatUnits(value: bigint, decimals: number, maxFrac = 4): string {
  const neg = value < 0n
  if (neg) value = -value
  const base = 10n ** BigInt(decimals)
  const int = value / base
  let frac = (value % base).toString().padStart(decimals, '0')
  // small amounts: keep the first significant digits
  const lead = int === 0n ? frac.search(/[1-9]/) : 0
  const keep = int === 0n && lead >= 0 ? Math.min(decimals, lead + maxFrac) : Math.min(decimals, maxFrac)
  frac = frac.slice(0, keep).replace(/0+$/, '')
  const intStr = int.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return (neg ? '-' : '') + intStr + (frac ? ',' + frac : '')
}

// plain string for an input field ("1234.5" style, comma as in ru)
export function unitsToInput(value: bigint, decimals: number): string {
  const base = 10n ** BigInt(decimals)
  const frac = (value % base).toString().padStart(decimals, '0').replace(/0+$/, '')
  return (value / base).toString() + (frac ? ',' + frac : '')
}

export const shortAddr = (a: string) => a.slice(0, 4) + '…' + a.slice(-4)

// price of 1 `a` in `b` from reserves, as a display string
export function priceStr(reserveA: bigint, decA: number, reserveB: bigint, decB: number): string {
  if (reserveA === 0n) return '—'
  const scaled = (reserveB * 10n ** BigInt(decA) * 10n ** 9n) / reserveA // b-units * 1e9 per 1 a
  return formatUnits(scaled, decB + 9, 6)
}

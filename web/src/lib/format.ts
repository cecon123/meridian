export const UGNOT_PER_GNOT = 1_000_000

export function formatGnot(ugnot: number, decimals = 2): string {
  const val = ugnot / UGNOT_PER_GNOT
  if (!Number.isFinite(val)) return '0.00'
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function gnotToUgnot(gnotStr: string): number {
  const cleaned = gnotStr.replace(/,/g, '').trim()
  if (!cleaned) return 0
  const n = Number(cleaned)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.floor(n * UGNOT_PER_GNOT)
}

export function formatCents(bps: number): string {
  const clamped = Math.max(0, Math.min(10000, bps))
  const cents = Math.round(clamped / 100)
  return `${cents}¢`
}

export function formatPercent(bps: number, decimals = 1): string {
  const clamped = Math.max(0, Math.min(10000, bps))
  return `${(clamped / 100).toFixed(decimals)}%`
}

export function shortAddr(addr: string): string {
  if (!addr || addr.length < 14) return addr || '—'
  return `${addr.slice(0, 8)}…${addr.slice(-5)}`
}

export function formatCountdown(targetUnixSec: number, nowSec = Math.floor(Date.now() / 1000)): string {
  const diff = targetUnixSec - nowSec
  if (diff <= 0) return 'Closed'
  const days = Math.floor(diff / 86400)
  const hours = Math.floor((diff % 86400) / 3600)
  const mins = Math.floor((diff % 3600) / 60)
  if (days >= 2) return `${days}d ${hours}h left`
  if (days === 1) return `1d ${hours}h left`
  if (hours >= 1) return `${hours}h ${mins}m left`
  return `${Math.max(1, mins)}m left`
}

export function formatDateUtc(unixSec: number): string {
  if (!unixSec) return '—'
  const d = new Date(unixSec * 1000)
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function formatTimestampUtc(unixSec: number): string {
  if (!unixSec) return '—'
  const d = new Date(unixSec * 1000)
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }) + ' UTC'
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'OPEN':
      return 'Open'
    case 'PROPOSED':
      return 'Challenge Window'
    case 'DISPUTED':
      return 'Disputed'
    case 'RESOLVED_YES':
      return 'Resolved YES'
    case 'RESOLVED_NO':
      return 'Resolved NO'
    default:
      return status
  }
}

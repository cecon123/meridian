import { statusLabel } from '../lib/format'

export function BrandMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="6" fill="#121417" />
      <circle cx="16" cy="16" r="9.5" stroke="#FAF8F5" strokeWidth="1.6" />
      <ellipse cx="16" cy="16" rx="4.5" ry="9.5" stroke="#0E7A56" strokeWidth="1.6" />
      <line x1="6.5" y1="16" x2="25.5" y2="16" stroke="#FAF8F5" strokeWidth="1.4" />
      <circle cx="20.5" cy="12" r="2.2" fill="#0E7A56" />
    </svg>
  )
}

export function StatusBadge({ status }: { status: string }) {
  let cls = 'bg-inset text-ink-secondary border-hairline'
  let dot = 'bg-ink-muted'

  if (status === 'OPEN') {
    cls = 'bg-yes-tint text-yes border-yes-border'
    dot = 'bg-yes'
  } else if (status === 'PROPOSED') {
    cls = 'bg-ochre-tint text-ochre border-ochre-border'
    dot = 'bg-ochre'
  } else if (status === 'DISPUTED') {
    cls = 'bg-no-tint text-no border-no-border'
    dot = 'bg-no'
  } else if (status === 'RESOLVED_YES') {
    cls = 'bg-yes-tint text-yes border-yes-border'
    dot = 'bg-yes'
  } else if (status === 'RESOLVED_NO') {
    cls = 'bg-no-tint text-no border-no-border'
    dot = 'bg-no'
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider border ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {statusLabel(status)}
    </span>
  )
}

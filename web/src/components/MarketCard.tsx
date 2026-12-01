import { Clock, BarChart2 } from 'lucide-react'
import type { MarketView } from '../lib/gnoRpc'
import { StatusBadge } from './BrandMark'
import { MiniSparkline } from './ProbabilityChart'
import { formatCents, formatCountdown, formatGnot, formatPercent } from '../lib/format'

interface MarketCardProps {
  market: MarketView
  onSelect: (marketId: number, presetSide?: 'yes' | 'no') => void
}

export function MarketCard({ market, onSelect }: MarketCardProps) {
  const yesPct = Math.max(0, Math.min(100, market.yesProbBps / 100))
  const noBps = 10000 - market.yesProbBps

  return (
    <article className="editorial-card editorial-card-interactive flex flex-col justify-between p-5">
      <div>
        {/* Kicker row */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            {market.category} · #{market.id}
          </span>
          <StatusBadge status={market.status} />
        </div>

        {/* Question + mini sparkline */}
        <div className="mt-3 flex items-start justify-between gap-4">
          <a
            href={`#/market/${market.id}`}
            onClick={(e) => {
              e.preventDefault()
              onSelect(market.id)
            }}
            className="font-serif text-[20px] leading-[1.28] font-medium text-ink hover:underline decoration-hairline-strong underline-offset-4"
          >
            {market.question}
          </a>
          <MiniSparkline points={market.sparklineBps} yesProbBps={market.yesProbBps} />
        </div>

        {/* Probability split bar */}
        <div className="mt-5">
          <div className="flex items-baseline justify-between text-xs mb-1.5">
            <span className="tabular font-semibold text-yes">
              YES {formatPercent(market.yesProbBps, 0)}
            </span>
            <span className="tabular font-semibold text-no">
              NO {formatPercent(noBps, 0)}
            </span>
          </div>
          <div className="flex h-2 w-full overflow-hidden rounded-xs bg-inset">
            <div
              className="bg-yes transition-all duration-200"
              style={{ width: `${yesPct}%` }}
            />
            <div
              className="bg-no transition-all duration-200"
              style={{ width: `${100 - yesPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick trade CTAs + footer metadata */}
      <div className="mt-5 pt-4 border-t border-hairline">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onSelect(market.id, 'yes')}
            className="btn-press flex items-center justify-between rounded border border-yes-border bg-yes-tint px-3 py-2 text-xs font-semibold text-yes hover:bg-yes hover:text-white min-h-[40px]"
          >
            <span>Buy YES</span>
            <span className="tabular">{formatCents(market.yesProbBps)}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelect(market.id, 'no')}
            className="btn-press flex items-center justify-between rounded border border-no-border bg-no-tint px-3 py-2 text-xs font-semibold text-no hover:bg-no hover:text-white min-h-[40px]"
          >
            <span>Buy NO</span>
            <span className="tabular">{formatCents(noBps)}</span>
          </button>
        </div>

        <div className="mt-3.5 flex items-center justify-between text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5 tabular">
            <BarChart2 className="h-3.5 w-3.5 text-ink-muted" />
            {formatGnot(market.volumeUgnot)} GNOT vol
            <span className="text-ink-muted">· {market.tradeCount} trades</span>
          </span>
          <span className="inline-flex items-center gap-1 text-ink-muted">
            <Clock className="h-3.5 w-3.5" />
            {formatCountdown(market.closeTime)}
          </span>
        </div>
      </div>
    </article>
  )
}

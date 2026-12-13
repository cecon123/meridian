import { useMemo, useState } from 'react'
import { ArrowRight, ExternalLink, RefreshCw, Search } from 'lucide-react'
import type { MarketView, ProtocolStats } from '../lib/gnoRpc'
import { MarketCard } from '../components/MarketCard'
import { formatGnot } from '../lib/format'
import { getNetworkConfig, gnowebPackageUrl } from '../config/network'

interface MarketsPageProps {
  markets: MarketView[]
  stats: ProtocolStats | null
  loading: boolean
  error: string | null
  onRefresh: () => void
  onSelectMarket: (id: number, presetSide?: 'yes' | 'no') => void
  onNavigate: (hash: string) => void
}

const CATEGORIES = ['All', 'Gno', 'Crypto', 'Tech', 'Macro', 'Other'] as const
type SortKey = 'volume' | 'newest' | 'closing'

export function MarketsPage({
  markets,
  stats,
  loading,
  error,
  onRefresh,
  onSelectMarket,
  onNavigate,
}: MarketsPageProps) {
  const [category, setCategory] = useState<string>('All')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('volume')
  const cfg = getNetworkConfig()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return markets
      .filter((m) => (category === 'All' ? true : m.category === category))
      .filter((m) =>
        q ? m.question.toLowerCase().includes(q) || m.category.toLowerCase().includes(q) : true,
      )
      .sort((a, b) => {
        if (sortBy === 'volume') return b.volumeUgnot - a.volumeUgnot
        if (sortBy === 'closing') return a.closeTime - b.closeTime
        return b.id - a.id
      })
  }, [markets, category, query, sortBy])

  return (
    <div className="space-y-10">
      {/* Editorial Masthead — crisp, restrained, factual */}
      <section className="border-b border-hairline pb-9 pt-2">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-yes" />
              Live on {cfg.label}
            </div>

            <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.1] font-medium tracking-[-0.02em] text-ink">
              On-chain prediction markets settled by optimistic bonds.
            </h1>

            <p className="max-w-xl text-[15px] leading-relaxed text-ink-secondary">
              Trade binary YES and NO outcomes directly in <span className="tabular font-medium text-ink">GNOT</span> through a deterministic integer CPMM. Every share is 1:1 backed on-chain with permissionless bond resolution and zero centralized backend.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#markets-floor"
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById('markets-floor')?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="btn-press inline-flex items-center gap-2 rounded bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:bg-ink/90 min-h-[44px]"
              >
                <span>Trade live markets</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('#/create')}
                className="btn-press inline-flex items-center gap-2 rounded border border-hairline-strong bg-surface px-5 py-2.5 text-sm font-medium text-ink hover:bg-inset min-h-[44px]"
              >
                Create a market
              </button>
              <a
                href={gnowebPackageUrl(cfg.packages.meridian)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-medium text-ink-secondary hover:text-ink underline underline-offset-4"
              >
                Inspect realm on gnoweb <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* 3 live on-chain protocol telemetry cells */}
          <div className="lg:col-span-5 grid grid-cols-3 divide-x divide-hairline rounded-md border border-hairline bg-surface">
            <div className="p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Active Markets
              </div>
              <div className="tabular mt-1.5 text-2xl font-semibold text-ink">
                {stats ? stats.openMarketCount : '—'}
              </div>
              <div className="tabular mt-0.5 text-[11px] text-ink-muted">
                {stats ? `${stats.totalTrades} trades` : `${cfg.chainId} RPC`}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Volume
              </div>
              <div className="tabular mt-1.5 text-2xl font-semibold text-ink">
                {stats ? formatGnot(stats.totalVolumeUgnot, 1) : '—'}
              </div>
              <div className="tabular mt-0.5 text-[11px] text-ink-muted">GNOT traded</div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Collateral
              </div>
              <div className="tabular mt-1.5 text-2xl font-semibold text-yes">
                {stats ? formatGnot(stats.totalCollateralUgnot, 1) : '—'}
              </div>
              <div className="tabular mt-0.5 text-[11px] text-ink-muted">1:1 backed</div>
            </div>
          </div>
        </div>
      </section>

      {/* Markets Filter & Directory Floor */}
      <section id="markets-floor" className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Category pills */}
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Market categories">
            {CATEGORIES.map((cat) => {
              const active = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                    active
                      ? 'bg-ink text-paper'
                      : 'border border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          {/* Search + Sort + Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter questions…"
                aria-label="Filter markets"
                className="w-full rounded border border-hairline bg-surface py-2 pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-ink min-h-[38px]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort markets"
              className="rounded border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink min-h-[38px]"
            >
              <option value="volume">Sort: Volume</option>
              <option value="newest">Sort: Newest</option>
              <option value="closing">Sort: Closing soon</option>
            </select>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh on-chain markets"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded border border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:text-ink"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded border border-no-border bg-no-tint p-4 text-sm text-no flex items-center justify-between gap-4">
            <span>Unable to query {cfg.chainId} RPC: {error}</span>
            <button
              type="button"
              onClick={onRefresh}
              className="rounded border border-no bg-surface px-3 py-1.5 text-xs font-semibold text-no"
            >
              Retry
            </button>
          </div>
        )}

        {loading && markets.length === 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="editorial-card h-64 animate-pulse bg-inset/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="editorial-card p-10 text-center space-y-3">
            <p className="font-serif text-xl text-ink">No matching markets found</p>
            <p className="text-sm text-ink-secondary">
              Try another category filter or launch a new market directly on {cfg.chainId}.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('#/create')}
              className="btn-press rounded bg-ink px-4 py-2 text-xs font-semibold text-paper"
            >
              Create a market
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((m) => (
              <MarketCard key={m.id} market={m} onSelect={onSelectMarket} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

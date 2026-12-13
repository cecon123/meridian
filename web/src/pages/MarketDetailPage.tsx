import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, Copy, Download, ExternalLink, Layers, RefreshCw } from 'lucide-react'
import {
  fetchMarketDetail,
  fetchPosition,
  type MarketDetailView,
  type PositionView,
} from '../lib/gnoRpc'
import { StatusBadge } from '../components/BrandMark'
import { ProbabilityChart } from '../components/ProbabilityChart'
import { TradeTicket } from '../components/TradeTicket'
import { ResolutionPanel } from '../components/ResolutionPanel'
import { formatCents, formatDateUtc, formatGnot, formatPercent, shortAddr } from '../lib/format'
import { getNetworkConfig, gnowebPackageUrl } from '../config/network'
import { buildDepthLadder } from '../lib/cpmmDepth'
import { downloadMarketShareCard } from '../lib/shareCard'

interface MarketDetailPageProps {
  marketId: number
  initialSide?: 'yes' | 'no'
  walletAddress: string | null
  walletBalanceUgnot: number | null
  onBack: () => void
  onConnectWallet: () => void
  onGlobalRefresh: () => void
}

export function MarketDetailPage({
  marketId,
  initialSide,
  walletAddress,
  walletBalanceUgnot,
  onBack,
  onConnectWallet,
  onGlobalRefresh,
}: MarketDetailPageProps) {
  const [market, setMarket] = useState<MarketDetailView | null>(null)
  const [position, setPosition] = useState<PositionView | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [depthSide, setDepthSide] = useState<'yes' | 'no'>('yes')
  const [copiedLink, setCopiedLink] = useState(false)

  const depthRows = useMemo(() => {
    if (!market) return []
    return buildDepthLadder(market.yesReserve, market.noReserve, market.feeBps, depthSide === 'yes')
  }, [market, depthSide])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const detail = await fetchMarketDetail(marketId)
      setMarket(detail)
      if (walletAddress) {
        const pos = await fetchPosition(marketId, walletAddress)
        setPosition(pos)
      } else {
        setPosition(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load market')
    } finally {
      setLoading(false)
    }
  }, [marketId, walletAddress])

  useEffect(() => {
    load()
  }, [load])

  function handleStateChanged() {
    load()
    onGlobalRefresh()
  }

  if (loading && !market) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-44 rounded bg-inset animate-pulse" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="editorial-card h-72 animate-pulse bg-inset/60" />
            <div className="editorial-card h-44 animate-pulse bg-inset/60" />
          </div>
          <div className="lg:col-span-4">
            <div className="editorial-card h-96 animate-pulse bg-inset/60" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !market) {
    return (
      <div className="editorial-card p-8 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Markets
        </button>
        <h1 className="font-serif text-2xl text-ink">Market #{marketId} could not be loaded</h1>
        <p className="text-sm text-no">{error || `Market not found on ${getNetworkConfig().chainId}.`}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top breadcrumb + refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink min-h-[36px]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to all markets
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadMarketShareCard(market)}
            className="btn-press inline-flex items-center gap-1.5 rounded border border-hairline bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-ink"
          >
            <Download className="h-3.5 w-3.5" />
            Share Card
          </button>
          <button
            type="button"
            onClick={() => {
              const cfg = getNetworkConfig()
              const shareUrl = `${window.location.origin}${window.location.pathname}?network=${cfg.chainId}#/market/${market.id}`
              navigator.clipboard?.writeText(shareUrl)
              setCopiedLink(true)
              setTimeout(() => setCopiedLink(false), 1800)
            }}
            className="btn-press inline-flex items-center gap-1.5 rounded border border-hairline bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-ink"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-yes" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? 'Copied' : 'Copy Link'}
          </button>
          <a
            href={gnowebPackageUrl(getNetworkConfig().packages.meridian, `:market/${market.id}`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-1 text-xs font-medium text-ink-secondary hover:text-ink underline underline-offset-4"
          >
            View on gnoweb <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={load}
            aria-label="Refresh market"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-hairline bg-surface text-ink-secondary hover:text-ink"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Market editorial header */}
      <div className="space-y-3 border-b border-hairline pb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
            {market.category} · Market #{market.id}
          </span>
          <StatusBadge status={market.status} />
          <span className="tabular text-xs text-ink-muted">
            Closes {formatDateUtc(market.closeTime)}
          </span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl leading-[1.16] font-medium tracking-[-0.02em] text-ink max-w-4xl">
          {market.question}
        </h1>
      </div>

      {/* Main 2-column layout: 8 cols brief/chart/resolution, 4 cols sticky Trade Ticket */}
      <div className="grid gap-7 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-6">
          <ProbabilityChart history={market.history} currentYesBps={market.yesProbBps} />

          {/* User's current position in this market (if any) */}
          {walletAddress && position && (position.yesShares > 0 || position.noShares > 0) && (
            <section className="editorial-card p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-3">
                Your On-Chain Position
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs text-ink-secondary">YES Shares</div>
                  <div className="tabular mt-0.5 text-lg font-semibold text-yes">
                    {formatGnot(position.yesShares)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-ink-secondary">NO Shares</div>
                  <div className="tabular mt-0.5 text-lg font-semibold text-no">
                    {formatGnot(position.noShares)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-ink-secondary">Claim Status</div>
                  <div className="mt-0.5 text-sm font-medium text-ink">
                    {position.claimed ? 'Claimed' : 'Active'}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Resolution Criteria */}
          <section className="editorial-card p-5 space-y-2.5">
            <h2 className="font-serif text-xl font-medium text-ink">Resolution Criteria</h2>
            <p className="text-sm leading-relaxed text-ink-secondary whitespace-pre-line">
              {market.criteria}
            </p>
            <div className="pt-2 text-xs text-ink-muted flex flex-wrap gap-x-5 gap-y-1">
              <span>
                Creator: <span className="tabular text-ink-secondary">{shortAddr(market.creator)}</span>
              </span>
              <span>
                Created: <span className="tabular text-ink-secondary">{formatDateUtc(market.createdAt)}</span>
              </span>
              <span>
                LP Fee: <span className="tabular text-ink-secondary">{market.feeBps / 100}%</span>
              </span>
            </div>
          </section>

          {/* Optimistic Resolution Panel */}
          <ResolutionPanel
            market={market}
            position={position}
            walletAddress={walletAddress}
            onConnectWallet={onConnectWallet}
            onStateChanged={handleStateChanged}
          />

          {/* Live On-Chain Pool Solvency & Reserves Proof */}
          <section className="editorial-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-ink" />
                <h2 className="font-serif text-xl font-medium text-ink">
                  On-Chain CPMM Pool State
                </h2>
              </div>
              <span className="tabular text-xs text-ink-muted">
                {market.tradeCount} executed trades
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded border border-hairline bg-paper p-3">
                <div className="text-ink-muted">YES Reserve</div>
                <div className="tabular mt-1 text-sm font-semibold text-yes">
                  {formatGnot(market.yesReserve)}
                </div>
              </div>
              <div className="rounded border border-hairline bg-paper p-3">
                <div className="text-ink-muted">NO Reserve</div>
                <div className="tabular mt-1 text-sm font-semibold text-no">
                  {formatGnot(market.noReserve)}
                </div>
              </div>
              <div className="rounded border border-hairline bg-paper p-3">
                <div className="text-ink-muted">Vault Collateral</div>
                <div className="tabular mt-1 text-sm font-semibold text-ink">
                  {formatGnot(market.collateralUgnot)} GNOT
                </div>
              </div>
              <div className="rounded border border-hairline bg-paper p-3">
                <div className="text-ink-muted">Accrued LP Fees</div>
                <div className="tabular mt-1 text-sm font-semibold text-ink">
                  {formatGnot(market.feesAccrued, 4)} GNOT
                </div>
              </div>
            </div>

            {/* Interactive 128-bit integer CPMM Liquidity Depth & Price Impact Ladder */}
            <div className="pt-3 border-t border-hairline space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-ink">
                    Exact Integer CPMM Depth &amp; Price Impact
                  </div>
                  <div className="tabular text-[11px] text-ink-muted">
                    Invariant k = {(BigInt(market.yesReserve) * BigInt(market.noReserve)).toString()} · 1:1 backed
                  </div>
                </div>
                <div className="inline-flex rounded border border-hairline bg-paper p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDepthSide('yes')}
                    className={`rounded px-2.5 py-1 font-semibold ${
                      depthSide === 'yes' ? 'bg-yes text-white' : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    Buy YES Impact
                  </button>
                  <button
                    type="button"
                    onClick={() => setDepthSide('no')}
                    className={`rounded px-2.5 py-1 font-semibold ${
                      depthSide === 'no' ? 'bg-no text-white' : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    Buy NO Impact
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-hairline text-[10px] uppercase tracking-wider text-ink-muted">
                      <th className="py-1.5 pr-3">Order Size</th>
                      <th className="py-1.5 px-3 text-right">Shares Out</th>
                      <th className="py-1.5 px-3 text-right">Avg Price</th>
                      <th className="py-1.5 px-3 text-right">Post-Trade YES</th>
                      <th className="py-1.5 pl-3 text-right">Price Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline tabular">
                    {depthRows.map((row) => (
                      <tr key={row.amountUgnot}>
                        <td className="py-1.5 pr-3 font-medium text-ink">
                          {formatGnot(row.amountUgnot, 1)} GNOT
                        </td>
                        <td className="py-1.5 px-3 text-right text-ink-secondary">
                          {formatGnot(row.sharesOut)} {depthSide.toUpperCase()}
                        </td>
                        <td className="py-1.5 px-3 text-right text-ink">
                          {formatCents(row.avgPriceBps)}
                        </td>
                        <td className="py-1.5 px-3 text-right font-medium text-ink">
                          {formatPercent(row.newYesProbBps, 1)}
                        </td>
                        <td
                          className={`py-1.5 pl-3 text-right font-semibold ${
                            depthSide === 'yes' ? 'text-yes' : 'text-no'
                          }`}
                        >
                          {depthSide === 'yes' ? '+' : '−'}
                          {(Math.abs(row.impactBps) / 100).toFixed(1)} pp
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>

        <div className="lg:col-span-4">
          <TradeTicket
            market={market}
            position={position}
            walletAddress={walletAddress}
            walletBalanceUgnot={walletBalanceUgnot}
            initialSide={initialSide}
            onConnectWallet={onConnectWallet}
            onTradeSuccess={handleStateChanged}
          />
        </div>
      </div>
    </div>
  )
}

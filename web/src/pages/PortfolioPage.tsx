import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, Search, Wallet } from 'lucide-react'
import { fetchBalanceUgnot, fetchUserPortfolio, type PortfolioEntry } from '../lib/gnoRpc'
import { executeRealmCall } from '../lib/adena'
import { StatusBadge } from '../components/BrandMark'
import { formatCents, formatGnot, shortAddr } from '../lib/format'
import { getNetworkConfig } from '../config/network'

interface PortfolioPageProps {
  walletAddress: string | null
  onConnectWallet: () => void
  onSelectMarket: (id: number) => void
  onGlobalRefresh: () => void
}

export function PortfolioPage({
  walletAddress,
  onConnectWallet,
  onSelectMarket,
  onGlobalRefresh,
}: PortfolioPageProps) {
  const cfg = getNetworkConfig()
  const [inspectAddr, setInspectAddr] = useState(walletAddress || cfg.deployerAddress)
  const [inputAddr, setInputAddr] = useState(walletAddress || cfg.deployerAddress)
  const [entries, setEntries] = useState<PortfolioEntry[]>([])
  const [balanceUgnot, setBalanceUgnot] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => {
    if (walletAddress) {
      setInspectAddr(walletAddress)
      setInputAddr(walletAddress)
    }
  }, [walletAddress])

  const loadPortfolio = useCallback(async (addr: string) => {
    if (!addr) return
    setLoading(true)
    setError(null)
    try {
      const [rows, bal] = await Promise.all([
        fetchUserPortfolio(addr),
        fetchBalanceUgnot(addr),
      ])
      setEntries(rows)
      setBalanceUgnot(bal)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to query portfolio')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPortfolio(inspectAddr)
  }, [inspectAddr, loadPortfolio])

  const isOwnWallet = walletAddress !== null && walletAddress === inspectAddr

  const totalEstValue = entries.reduce((sum, e) => {
    const yesVal = (e.yesShares * e.yesProbBps) / 10000
    const noVal = (e.noShares * (10000 - e.yesProbBps)) / 10000
    return sum + yesVal + noVal
  }, 0)

  const totalClaimable = entries.reduce((sum, e) => sum + e.claimableUgnot, 0)

  async function handleClaim(marketId: number, fn: 'Claim' | 'WithdrawLiquidity') {
    if (!walletAddress) {
      onConnectWallet()
      return
    }
    setBusyId(marketId)
    try {
      await executeRealmCall({ caller: walletAddress, func: fn, args: [String(marketId)] })
      await loadPortfolio(inspectAddr)
      onGlobalRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-hairline pb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.1em] text-ink-muted">
            On-Chain Positions & LP Vaults
          </div>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-ink">
            Portfolio Inspector
          </h1>
          <p className="mt-2 text-sm text-ink-secondary max-w-xl">
            Inspect any <span className="tabular">{cfg.chainId}</span> address directly via ABCI <span className="tabular">vm/qeval_json</span>, or connect Adena to claim settled winnings and creator liquidity.
          </p>
        </div>

        {/* Address lookup form */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (inputAddr.trim()) setInspectAddr(inputAddr.trim())
          }}
          className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={inputAddr}
              onChange={(e) => setInputAddr(e.target.value)}
              placeholder={`g1… ${cfg.chainId} address`}
              aria-label="Inspect Gno address"
              className="tabular w-full sm:w-[348px] rounded border border-hairline bg-surface py-2 pl-8 pr-3 text-xs text-ink min-h-[40px]"
            />
          </div>
          <button
            type="submit"
            className="btn-press rounded bg-ink px-4 py-2 text-xs font-semibold text-paper min-h-[40px] shrink-0"
          >
            Inspect
          </button>
          {!walletAddress && (
            <button
              type="button"
              onClick={onConnectWallet}
              className="btn-press inline-flex items-center gap-1.5 rounded border border-hairline-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-inset min-h-[40px] shrink-0"
            >
              <Wallet className="h-3.5 w-3.5" /> Connect Adena
            </button>
          )}
        </form>
      </section>

      {/* Active inspected address banner + 3 summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="editorial-card p-5">
          <div className="text-xs uppercase tracking-wider text-ink-muted">
            {isOwnWallet ? 'Connected Wallet Balance' : `Address (${shortAddr(inspectAddr)})`}
          </div>
          <div className="tabular mt-1.5 text-2xl font-semibold text-ink">
            {balanceUgnot !== null ? `${formatGnot(balanceUgnot)} GNOT` : '—'}
          </div>
          <div className="mt-1 text-xs text-ink-muted">
            {inspectAddr === cfg.deployerAddress
              ? `Viewing live deployer positions on ${cfg.chainId}`
              : 'Live bank/balances query'}
          </div>
        </div>

        <div className="editorial-card p-5">
          <div className="text-xs uppercase tracking-wider text-ink-muted">
            Mark-to-Market Shares
          </div>
          <div className="tabular mt-1.5 text-2xl font-semibold text-ink">
            {formatGnot(totalEstValue)} GNOT
          </div>
          <div className="mt-1 text-xs text-ink-muted">
            Across {entries.length} active market{entries.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="editorial-card p-5">
          <div className="text-xs uppercase tracking-wider text-ink-muted">
            Claimable Winnings
          </div>
          <div className="tabular mt-1.5 text-2xl font-semibold text-yes">
            {formatGnot(totalClaimable)} GNOT
          </div>
          <div className="mt-1 text-xs text-ink-muted">1 winning share = 1 GNOT</div>
        </div>
      </div>

      {error && (
        <div className="rounded border border-no-border bg-no-tint p-4 text-xs text-no">
          {error}
        </div>
      )}

      {/* Positions table */}
      <section className="editorial-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-paper text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="py-3 px-4">Market</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">YES Shares</th>
                <th className="py-3 px-4 text-right">NO Shares</th>
                <th className="py-3 px-4 text-right">YES Price</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline text-sm">
              {loading && entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-ink-muted">
                    Loading positions from {cfg.chainId}…
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-ink-secondary">
                    No positions found for <span className="tabular">{shortAddr(inspectAddr)}</span>.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.marketId} className="hover:bg-paper/70">
                    <td className="py-3.5 px-4 max-w-md">
                      <button
                        type="button"
                        onClick={() => onSelectMarket(entry.marketId)}
                        className="text-left font-serif text-base font-medium text-ink hover:underline inline-flex items-start gap-1"
                      >
                        <span>{entry.question}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 mt-1 text-ink-muted" />
                      </button>
                      <div className="mt-0.5 text-[11px] text-ink-muted">
                        {entry.category} · #{entry.marketId}
                        {entry.isCreator && ' · Market Creator (LP)'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={entry.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right tabular font-medium text-yes">
                      {entry.yesShares > 0 ? formatGnot(entry.yesShares) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular font-medium text-no">
                      {entry.noShares > 0 ? formatGnot(entry.noShares) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular text-ink-secondary">
                      {formatCents(entry.yesProbBps)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex justify-end gap-2">
                        {entry.claimableUgnot > 0 && isOwnWallet && (
                          <button
                            type="button"
                            disabled={busyId === entry.marketId}
                            onClick={() => handleClaim(entry.marketId, 'Claim')}
                            className="btn-press rounded bg-yes px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Claim {formatGnot(entry.claimableUgnot)}
                          </button>
                        )}
                        {entry.canWithdrawLp && isOwnWallet && (
                          <button
                            type="button"
                            disabled={busyId === entry.marketId}
                            onClick={() => handleClaim(entry.marketId, 'WithdrawLiquidity')}
                            className="btn-press rounded border border-ink px-3 py-1.5 text-xs font-semibold text-ink"
                          >
                            Withdraw LP
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectMarket(entry.marketId)}
                          className="rounded border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-ink"
                        >
                          Trade
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

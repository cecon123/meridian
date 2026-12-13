import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink, Terminal, Wallet } from 'lucide-react'
import {
  fetchQuoteBuy,
  fetchQuoteSell,
  type MarketDetailView,
  type PositionView,
  type QuoteView,
} from '../lib/gnoRpc'
import { buildGnokeyCommand, executeRealmCall, isAdenaInstalled } from '../lib/adena'
import { formatCents, formatGnot, formatPercent, gnotToUgnot } from '../lib/format'
import { getNetworkConfig } from '../config/network'

interface TradeTicketProps {
  market: MarketDetailView
  position: PositionView | null
  walletAddress: string | null
  walletBalanceUgnot: number | null
  initialSide?: 'yes' | 'no'
  onConnectWallet: () => void
  onTradeSuccess: () => void
}

const PRESETS = ['0.5', '1', '2', '5']

export function TradeTicket({
  market,
  position,
  walletAddress,
  walletBalanceUgnot,
  initialSide = 'yes',
  onConnectWallet,
  onTradeSuccess,
}: TradeTicketProps) {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy')
  const [side, setSide] = useState<'yes' | 'no'>(initialSide)
  const [amountInput, setAmountInput] = useState('1')
  const [slippageBps, setSlippageBps] = useState(200) // 2%
  const [quote, setQuote] = useState<QuoteView | null>(null)
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [quoteError, setQuoteError] = useState<string | null>(null)

  const [txState, setTxState] = useState<'idle' | 'signing' | 'success' | 'error'>('idle')
  const [txHash, setTxHash] = useState<string | null>(null)
  const [txError, setTxError] = useState<string | null>(null)
  const [showCli, setShowCli] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setSide(initialSide)
  }, [initialSide, market.id])

  const amountUgnot = gnotToUgnot(amountInput)
  const isOpen = market.status === 'OPEN' && market.closeTime > Math.floor(Date.now() / 1000)

  const heldShares = side === 'yes' ? (position?.yesShares ?? 0) : (position?.noShares ?? 0)

  // Live on-chain RPC quote simulation
  useEffect(() => {
    if (!isOpen || amountUgnot <= 0) {
      setQuote(null)
      setQuoteError(null)
      return
    }
    if (mode === 'buy' && amountUgnot < 10_000) {
      setQuote(null)
      setQuoteError('Minimum buy is 0.01 GNOT (10,000 ugnot).')
      return
    }

    let cancelled = false
    const timer = setTimeout(async () => {
      setQuoteLoading(true)
      setQuoteError(null)
      try {
        const q =
          mode === 'buy'
            ? await fetchQuoteBuy(market.id, side === 'yes', amountUgnot)
            : await fetchQuoteSell(market.id, side === 'yes', amountUgnot)
        if (!cancelled) setQuote(q)
      } catch (err) {
        if (!cancelled) {
          setQuote(null)
          setQuoteError(err instanceof Error ? err.message : 'Unable to quote trade')
        }
      } finally {
        if (!cancelled) setQuoteLoading(false)
      }
    }, 220)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [market.id, mode, side, amountUgnot, isOpen])

  const minOut = quote
    ? Math.max(1, Math.floor((quote.outputAmount * (10000 - slippageBps)) / 10000))
    : 1

  const avgPriceBps =
    quote && quote.outputAmount > 0 && amountUgnot > 0
      ? mode === 'buy'
        ? Math.round((amountUgnot * 10000) / quote.outputAmount)
        : Math.round((quote.outputAmount * 10000) / amountUgnot)
      : side === 'yes'
        ? market.yesProbBps
        : 10000 - market.yesProbBps

  const estReturnPct =
    mode === 'buy' && quote && amountUgnot > 0
      ? ((quote.outputAmount - amountUgnot) / amountUgnot) * 100
      : 0

  const cliCommand =
    mode === 'buy'
      ? buildGnokeyCommand(
          'Buy',
          [String(market.id), side === 'yes' ? 'true' : 'false', String(minOut)],
          amountUgnot || 1_000_000,
        )
      : buildGnokeyCommand('Sell', [
          String(market.id),
          side === 'yes' ? 'true' : 'false',
          String(amountUgnot || 1_000_000),
          String(minOut),
        ])

  async function handleSubmit() {
    if (!walletAddress) {
      onConnectWallet()
      return
    }
    if (!quote || !isOpen) return
    if (mode === 'sell' && amountUgnot > heldShares) {
      setTxError(`Insufficient ${side.toUpperCase()} shares to sell.`)
      setTxState('error')
      return
    }

    setTxState('signing')
    setTxError(null)
    setTxHash(null)
    try {
      const res =
        mode === 'buy'
          ? await executeRealmCall({
              caller: walletAddress,
              func: 'Buy',
              args: [String(market.id), side === 'yes' ? 'true' : 'false', String(minOut)],
              sendUgnot: amountUgnot,
            })
          : await executeRealmCall({
              caller: walletAddress,
              func: 'Sell',
              args: [
                String(market.id),
                side === 'yes' ? 'true' : 'false',
                String(amountUgnot),
                String(minOut),
              ],
            })
      setTxHash(res.hash)
      setTxState('success')
      onTradeSuccess()
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Transaction failed')
      setTxState('error')
    }
  }

  function handleCopyCli() {
    navigator.clipboard.writeText(cliCommand)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <aside className="editorial-card p-5 sticky top-20">
      {/* Buy / Sell tabs */}
      <div className="grid grid-cols-2 border-b border-hairline -mx-5 px-5 pb-3 gap-2">
        <button
          type="button"
          onClick={() => {
            setMode('buy')
            setTxState('idle')
          }}
          className={`rounded py-2 text-sm font-semibold transition-colors min-h-[40px] ${
            mode === 'buy'
              ? 'bg-ink text-paper'
              : 'bg-inset/60 text-ink-secondary hover:text-ink'
          }`}
        >
          Buy
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('sell')
            setTxState('idle')
          }}
          className={`rounded py-2 text-sm font-semibold transition-colors min-h-[40px] ${
            mode === 'sell'
              ? 'bg-ink text-paper'
              : 'bg-inset/60 text-ink-secondary hover:text-ink'
          }`}
        >
          Sell
        </button>
      </div>

      {/* YES / NO outcome picker */}
      <div className="mt-4">
        <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted mb-2">
          Outcome
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSide('yes')}
            className={`btn-press flex items-center justify-between rounded border px-3.5 py-2.5 text-sm font-semibold min-h-[44px] ${
              side === 'yes'
                ? 'border-yes bg-yes text-white'
                : 'border-yes-border bg-yes-tint text-yes hover:border-yes'
            }`}
          >
            <span>YES</span>
            <span className="tabular">{formatCents(market.yesProbBps)}</span>
          </button>
          <button
            type="button"
            onClick={() => setSide('no')}
            className={`btn-press flex items-center justify-between rounded border px-3.5 py-2.5 text-sm font-semibold min-h-[44px] ${
              side === 'no'
                ? 'border-no bg-no text-white'
                : 'border-no-border bg-no-tint text-no hover:border-no'
            }`}
          >
            <span>NO</span>
            <span className="tabular">{formatCents(10000 - market.yesProbBps)}</span>
          </button>
        </div>
      </div>

      {/* Amount input */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <label htmlFor="trade-amount" className="font-medium uppercase tracking-wider text-ink-muted">
            {mode === 'buy' ? 'Amount (GNOT)' : 'Shares to Sell'}
          </label>
          {mode === 'buy' && walletBalanceUgnot !== null && (
            <span className="tabular text-ink-secondary">
              Bal: {formatGnot(walletBalanceUgnot)} GNOT
            </span>
          )}
          {mode === 'sell' && walletAddress && (
            <button
              type="button"
              onClick={() => setAmountInput((heldShares / 1_000_000).toFixed(4))}
              className="tabular text-ink-secondary underline hover:text-ink"
            >
              Held: {formatGnot(heldShares)}
            </button>
          )}
        </div>

        <div className="relative">
          <input
            id="trade-amount"
            type="number"
            min="0.01"
            step="0.1"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            disabled={!isOpen}
            className="tabular w-full rounded border border-hairline bg-paper px-3.5 py-2.5 pr-16 text-lg font-medium text-ink focus:border-ink disabled:opacity-50"
            placeholder="1.00"
          />
          <span className="tabular pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink-muted">
            {mode === 'buy' ? 'GNOT' : side.toUpperCase()}
          </span>
        </div>

        {mode === 'buy' && (
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={!isOpen}
                onClick={() => setAmountInput(p)}
                className={`tabular rounded border py-1.5 text-xs font-medium transition-colors min-h-[34px] ${
                  amountInput === p
                    ? 'border-ink bg-ink text-paper'
                    : 'border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:text-ink'
                }`}
              >
                {p} GNOT
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live on-chain CPMM Quote breakdown */}
      <div className="mt-4 rounded border border-hairline bg-paper p-3.5 text-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-ink-secondary">
            {mode === 'buy' ? 'Estimated shares' : 'Estimated payout'}
          </span>
          <span className="tabular font-semibold text-ink">
            {quoteLoading
              ? `Quoting ${getNetworkConfig().chainId}…`
              : quote
                ? mode === 'buy'
                  ? `${formatGnot(quote.outputAmount)} ${side.toUpperCase()}`
                  : `${formatGnot(quote.outputAmount)} GNOT`
                : '—'}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-ink-secondary">Average execution price</span>
          <span className="tabular text-ink">{formatCents(avgPriceBps)}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-ink-secondary">New YES probability</span>
          <span className="tabular text-ink">
            {quote ? formatPercent(quote.newYesProbBps, 1) : formatPercent(market.yesProbBps, 1)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-ink-secondary">Protocol LP fee ({market.feeBps / 100}%)</span>
          <span className="tabular text-ink-secondary">
            {quote ? `${formatGnot(quote.feeUgnot, 4)} GNOT` : '—'}
          </span>
        </div>

        {mode === 'buy' && quote && (
          <div className="pt-2 border-t border-hairline flex items-center justify-between font-medium">
            <span className="text-ink-secondary">Max payout if {side.toUpperCase()} wins</span>
            <span className="tabular text-yes">
              {formatGnot(quote.outputAmount)} GNOT (+{estReturnPct.toFixed(0)}%)
            </span>
          </div>
        )}

        {/* Slippage selector */}
        <div className="pt-2 border-t border-hairline flex items-center justify-between">
          <span className="text-ink-muted">Max slippage</span>
          <div className="flex gap-1">
            {[100, 200, 500].map((bps) => (
              <button
                key={bps}
                type="button"
                onClick={() => setSlippageBps(bps)}
                className={`tabular rounded px-1.5 py-0.5 text-[11px] ${
                  slippageBps === bps
                    ? 'bg-ink text-paper'
                    : 'bg-inset text-ink-secondary hover:text-ink'
                }`}
              >
                {bps / 100}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {quoteError && (
        <p className="mt-3 rounded border border-no-border bg-no-tint px-3 py-2 text-xs text-no">
          {quoteError}
        </p>
      )}

      {/* Primary Action CTA */}
      <div className="mt-4">
        {!isOpen ? (
          <div className="rounded border border-hairline bg-inset px-4 py-3 text-center text-xs font-medium text-ink-secondary">
            Trading closed — settle via Optimistic Resolution below
          </div>
        ) : !walletAddress ? (
          <button
            type="button"
            onClick={onConnectWallet}
            className="btn-press flex w-full items-center justify-center gap-2 rounded bg-ink px-4 py-3 text-sm font-semibold text-paper hover:bg-ink/90 min-h-[46px]"
          >
            <Wallet className="h-4 w-4" />
            <span>Connect Adena to {mode === 'buy' ? 'Buy' : 'Sell'} {side.toUpperCase()}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={txState === 'signing' || !quote || quoteLoading}
            onClick={handleSubmit}
            className={`btn-press w-full rounded px-4 py-3 text-sm font-semibold text-white disabled:opacity-50 min-h-[46px] ${
              side === 'yes' ? 'bg-yes hover:bg-yes-hover' : 'bg-no hover:bg-no-hover'
            }`}
          >
            {txState === 'signing'
              ? 'Confirm in Adena Wallet…'
              : `${mode === 'buy' ? 'Buy' : 'Sell'} ${side.toUpperCase()} · ${amountInput || '0'} ${mode === 'buy' ? 'GNOT' : 'Shares'}`}
          </button>
        )}
      </div>

      {/* Wallet onboarding helper if Adena missing */}
      {!walletAddress && !isAdenaInstalled() && (
        <div className="mt-3 flex items-center justify-between text-[11px] text-ink-muted">
          <a
            href={getNetworkConfig().adenaInstallUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 underline hover:text-ink"
          >
            Install Adena Wallet <ExternalLink className="h-3 w-3" />
          </a>
          {getNetworkConfig().faucetUrl && (
            <a
              href={getNetworkConfig().faucetUrl!}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline hover:text-ink"
            >
              Get {getNetworkConfig().chainId} GNOT <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {/* Tx result banner */}
      {txState === 'success' && (
        <div className="mt-3 rounded border border-yes-border bg-yes-tint p-3 text-xs text-yes">
          <div className="font-semibold">Transaction confirmed on {getNetworkConfig().chainId}</div>
          {txHash && (
            <div className="tabular mt-1 break-all text-[11px] text-ink-secondary">
              Hash: {txHash}
            </div>
          )}
        </div>
      )}
      {txState === 'error' && txError && (
        <div className="mt-3 rounded border border-no-border bg-no-tint p-3 text-xs text-no">
          {txError}
        </div>
      )}

      {/* Copyable gnokey CLI fallback for terminal/judge testing */}
      <div className="mt-4 pt-3 border-t border-hairline">
        <button
          type="button"
          onClick={() => setShowCli((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <Terminal className="h-3.5 w-3.5" />
          <span>{showCli ? 'Hide gnokey CLI command' : 'Run via gnokey CLI instead'}</span>
        </button>

        {showCli && (
          <div className="mt-2 rounded border border-hairline bg-inset p-2.5">
            <pre className="tabular overflow-x-auto text-[11px] leading-relaxed text-ink">
              {cliCommand}
            </pre>
            <button
              type="button"
              onClick={handleCopyCli}
              className="mt-2 inline-flex items-center gap-1 rounded border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink hover:border-hairline-strong"
            >
              {copied ? <Check className="h-3 w-3 text-yes" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy command'}
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}

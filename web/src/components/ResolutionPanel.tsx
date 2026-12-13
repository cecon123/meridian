import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Gavel, ShieldCheck } from 'lucide-react'
import type { MarketDetailView, PositionView } from '../lib/gnoRpc'
import { executeRealmCall } from '../lib/adena'
import { getNetworkConfig } from '../config/network'
import { formatCountdown, formatGnot, formatTimestampUtc, shortAddr } from '../lib/format'

interface ResolutionPanelProps {
  market: MarketDetailView
  position: PositionView | null
  walletAddress: string | null
  onConnectWallet: () => void
  onStateChanged: () => void
}

export function ResolutionPanel({
  market,
  position,
  walletAddress,
  onConnectWallet,
  onStateChanged,
}: ResolutionPanelProps) {
  const [proposeOutcome, setProposeOutcome] = useState<'yes' | 'no'>('yes')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const [counterEvidence, setCounterEvidence] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const nowSec = Math.floor(Date.now() / 1000)
  const tradingEnded = nowSec >= market.closeTime
  const challengeDeadline = market.proposedAt + market.challengeWindowSec
  const challengeExpired = market.status === 'PROPOSED' && nowSec >= challengeDeadline
  const isResolved = market.status === 'RESOLVED_YES' || market.status === 'RESOLVED_NO'

  const winningShares =
    market.status === 'RESOLVED_YES'
      ? (position?.yesShares ?? 0)
      : market.status === 'RESOLVED_NO'
        ? (position?.noShares ?? 0)
        : 0

  const canClaim = isResolved && winningShares > 0 && !position?.claimed
  const canWithdrawLP =
    isResolved &&
    walletAddress !== null &&
    walletAddress === market.creator &&
    !market.liquidityWithdrawn

  const steps = [
    {
      label: 'Trading Open',
      done: tradingEnded || market.status !== 'OPEN',
      active: market.status === 'OPEN' && !tradingEnded,
    },
    {
      label: `Proposal (${formatGnot(market.resolutionBond, 0)} GNOT Bond)`,
      done: market.status !== 'OPEN',
      active: market.status === 'OPEN' && tradingEnded,
    },
    {
      label: 'Challenge Window',
      done: isResolved,
      active: market.status === 'PROPOSED' || market.status === 'DISPUTED',
    },
    {
      label: 'Settled & Claimable',
      done: isResolved,
      active: isResolved,
    },
  ]

  async function runAction(
    func: string,
    args: string[],
    sendUgnot?: number,
    successMsg = `Confirmed on ${getNetworkConfig().chainId}`,
  ) {
    if (!walletAddress) {
      onConnectWallet()
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      await executeRealmCall({ caller: walletAddress, func, args, sendUgnot })
      setMessage({ kind: 'ok', text: successMsg })
      onStateChanged()
    } catch (err) {
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Transaction failed' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="editorial-card p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gavel className="h-4 w-4 text-ink" />
          <h2 className="font-serif text-xl font-medium text-ink">
            Optimistic Bond Resolution
          </h2>
        </div>
        <span className="tabular text-xs text-ink-secondary">
          Bond: {formatGnot(market.resolutionBond)} GNOT · Window:{' '}
          {Math.round(market.challengeWindowSec / 60)}m
        </span>
      </div>

      {/* Lifecycle stepper */}
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {steps.map((s, idx) => (
          <li
            key={s.label}
            className={`rounded border px-3 py-2.5 text-xs ${
              s.active
                ? 'border-ink bg-ink text-paper'
                : s.done
                  ? 'border-yes-border bg-yes-tint text-yes'
                  : 'border-hairline bg-paper text-ink-muted'
            }`}
          >
            <div className="tabular text-[10px] opacity-75">STEP 0{idx + 1}</div>
            <div className="mt-0.5 font-medium leading-snug">{s.label}</div>
          </li>
        ))}
      </ol>

      {/* State-specific resolution details & actions */}
      {market.status === 'OPEN' && !tradingEnded && (
        <p className="text-sm text-ink-secondary leading-relaxed">
          Trading remains open until{' '}
          <span className="tabular font-medium text-ink">{formatTimestampUtc(market.closeTime)}</span>.
          Once closed, any account may propose YES or NO by posting a{' '}
          <span className="tabular font-medium text-ink">
            {formatGnot(market.resolutionBond)} GNOT
          </span>{' '}
          bond. Unchallenged proposals finalize permissionlessly after the challenge window.
        </p>
      )}

      {market.status === 'OPEN' && tradingEnded && (
        <div className="space-y-3 rounded border border-hairline bg-paper p-4">
          <div className="text-sm font-medium text-ink">
            Trading closed — Propose resolution with {formatGnot(market.resolutionBond)} GNOT bond
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setProposeOutcome('yes')}
              className={`rounded border py-2 text-xs font-semibold ${
                proposeOutcome === 'yes'
                  ? 'border-yes bg-yes text-white'
                  : 'border-hairline bg-surface text-ink-secondary'
              }`}
            >
              Propose YES
            </button>
            <button
              type="button"
              onClick={() => setProposeOutcome('no')}
              className={`rounded border py-2 text-xs font-semibold ${
                proposeOutcome === 'no'
                  ? 'border-no bg-no text-white'
                  : 'border-hairline bg-surface text-ink-secondary'
              }`}
            >
              Propose NO
            </button>
          </div>
          <input
            type="url"
            value={evidenceUrl}
            onChange={(e) => setEvidenceUrl(e.target.value)}
            placeholder="Public evidence URL or source reference (required)"
            className="w-full rounded border border-hairline bg-surface px-3 py-2 text-sm text-ink"
          />
          <button
            type="button"
            disabled={busy || evidenceUrl.trim().length < 3}
            onClick={() =>
              runAction(
                'ProposeResolution',
                [String(market.id), proposeOutcome === 'yes' ? 'true' : 'false', evidenceUrl.trim()],
                market.resolutionBond,
                `Resolution proposal submitted on ${getNetworkConfig().chainId}.`,
              )
            }
            className="btn-press rounded bg-ink px-4 py-2.5 text-xs font-semibold text-paper hover:bg-ink/90 disabled:opacity-50 min-h-[42px]"
          >
            {busy ? 'Submitting…' : `Post ${formatGnot(market.resolutionBond)} GNOT Bond & Propose`}
          </button>
        </div>
      )}

      {market.status === 'PROPOSED' && (
        <div className="space-y-3 rounded border border-ochre-border bg-ochre-tint p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-ochre">
                Proposed Outcome: {market.proposedYes ? 'YES' : 'NO'}
              </div>
              <div className="mt-1 text-xs text-ink-secondary">
                By <span className="tabular">{shortAddr(market.proposer)}</span> · Evidence:{' '}
                <span className="break-all font-medium text-ink">{market.evidenceUrl}</span>
              </div>
            </div>
            <span className="tabular text-xs font-semibold text-ochre">
              {challengeExpired ? 'Window elapsed' : formatCountdown(challengeDeadline)}
            </span>
          </div>

          {challengeExpired ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  'FinalizeResolution',
                  [String(market.id)],
                  undefined,
                  'Market finalized and proposer bond refunded.',
                )
              }
              className="btn-press inline-flex items-center gap-2 rounded bg-yes px-4 py-2.5 text-xs font-semibold text-white hover:bg-yes-hover min-h-[42px]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Finalize Resolution (Permissionless)
            </button>
          ) : (
            <div className="space-y-2 pt-2 border-t border-ochre-border">
              <div className="text-xs font-medium text-ink">
                Disagree? Post a matching {formatGnot(market.resolutionBond)} GNOT bond to escalate to arbiter:
              </div>
              <input
                type="text"
                value={counterEvidence}
                onChange={(e) => setCounterEvidence(e.target.value)}
                placeholder="Counter-evidence URL or justification"
                className="w-full rounded border border-hairline bg-surface px-3 py-2 text-sm text-ink"
              />
              <button
                type="button"
                disabled={busy || counterEvidence.trim().length < 3}
                onClick={() =>
                  runAction(
                    'DisputeResolution',
                    [String(market.id), counterEvidence.trim()],
                    market.resolutionBond,
                    'Proposal disputed and escalated to arbiter.',
                  )
                }
                className="btn-press inline-flex items-center gap-1.5 rounded bg-no px-4 py-2 text-xs font-semibold text-white hover:bg-no-hover disabled:opacity-50 min-h-[40px]"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                Dispute Proposal ({formatGnot(market.resolutionBond)} GNOT)
              </button>
            </div>
          )}
        </div>
      )}

      {market.status === 'DISPUTED' && (
        <div className="rounded border border-no-border bg-no-tint p-4 text-xs space-y-1.5">
          <div className="font-semibold text-no">Dispute Escalated to Arbiter</div>
          <div className="text-ink-secondary">
            Proposer ({shortAddr(market.proposer)}) proposed{' '}
            <strong>{market.proposedYes ? 'YES' : 'NO'}</strong>: {market.evidenceUrl}
          </div>
          <div className="text-ink-secondary">
            Challenger ({shortAddr(market.challenger)}) disputed: {market.challengeEvidenceUrl}
          </div>
          <div className="text-ink-muted pt-1">
            Whichever side the arbiter upholds receives both bonds (
            <span className="tabular">{formatGnot(market.resolutionBond * 2)} GNOT</span>).
          </div>
        </div>
      )}

      {isResolved && (
        <div className="rounded border border-yes-border bg-yes-tint p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-yes">
            <ShieldCheck className="h-4 w-4" />
            Final Outcome: {market.status === 'RESOLVED_YES' ? 'YES' : 'NO'}
          </div>
          <div className="flex flex-wrap gap-2">
            {canClaim && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    'Claim',
                    [String(market.id)],
                    undefined,
                    `Claimed ${formatGnot(winningShares)} GNOT winnings!`,
                  )
                }
                className="btn-press rounded bg-yes px-4 py-2.5 text-xs font-semibold text-white hover:bg-yes-hover min-h-[42px]"
              >
                Claim {formatGnot(winningShares)} GNOT Winnings
              </button>
            )}
            {canWithdrawLP && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    'WithdrawLiquidity',
                    [String(market.id)],
                    undefined,
                    'Remaining pool liquidity + accrued fees withdrawn.',
                  )
                }
                className="btn-press rounded border border-ink bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:bg-inset min-h-[42px]"
              >
                Withdraw Creator Liquidity + Fees
              </button>
            )}
          </div>
        </div>
      )}

      {message && (
        <div
          className={`rounded border px-3 py-2 text-xs ${
            message.kind === 'ok'
              ? 'border-yes-border bg-yes-tint text-yes'
              : 'border-no-border bg-no-tint text-no'
          }`}
        >
          {message.text}
        </div>
      )}
    </section>
  )
}

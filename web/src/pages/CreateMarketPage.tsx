import { useState } from 'react'
import { Check, Copy, Terminal, Wallet } from 'lucide-react'
import { buildGnokeyCommand, executeRealmCall } from '../lib/adena'
import { formatCents, formatGnot, gnotToUgnot } from '../lib/format'
import { StatusBadge } from '../components/BrandMark'
import { getNetworkConfig } from '../config/network'

interface CreateMarketPageProps {
  walletAddress: string | null
  onConnectWallet: () => void
  onCreated: () => void
}

const CATEGORIES = ['Gno', 'Crypto', 'Tech', 'Macro', 'Other'] as const

export function CreateMarketPage({
  walletAddress,
  onConnectWallet,
  onCreated,
}: CreateMarketPageProps) {
  const defaultCloseDate = new Date(Date.now() + 14 * 86400 * 1000).toISOString().slice(0, 16)

  const [question, setQuestion] = useState('')
  const [category, setCategory] = useState<string>('Gno')
  const [criteria, setCriteria] = useState('')
  const [closeDateTime, setCloseDateTime] = useState(defaultCloseDate)
  const [challengeWindowSec, setChallengeWindowSec] = useState(3600)
  const [seedGnot, setSeedGnot] = useState('2')
  const [initialYesPct, setInitialYesPct] = useState(50)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [txHash, setTxHash] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const seedUgnot = gnotToUgnot(seedGnot)
  const initialYesBps = initialYesPct * 100
  const closeUnix = Math.floor(new Date(closeDateTime).getTime() / 1000)

  // Mirror exact cpmm.NewPool skewed surplus accounting for full transparency
  let creatorYesSurplus = 0
  let creatorNoSurplus = 0
  if (seedUgnot > 0) {
    if (initialYesBps > 5000) {
      const yesRes = Math.max(1, Math.floor((seedUgnot * (10000 - initialYesBps)) / initialYesBps))
      creatorYesSurplus = seedUgnot - yesRes
    } else if (initialYesBps < 5000) {
      const noRes = Math.max(1, Math.floor((seedUgnot * initialYesBps) / (10000 - initialYesBps)))
      creatorNoSurplus = seedUgnot - noRes
    }
  }

  const cliCmd = buildGnokeyCommand(
    'CreateMarket',
    [
      question.trim() || 'Will Gno.land reach 500 active realms in Q1 2027?',
      category,
      criteria.trim() || 'Resolves YES if verified on-chain via vm/qpaths before close.',
      String(Number.isFinite(closeUnix) ? closeUnix : 1798761599),
      String(challengeWindowSec),
      String(initialYesBps),
    ],
    seedUgnot || 2_000_000,
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setTxHash(null)

    if (!walletAddress) {
      onConnectWallet()
      return
    }
    if (question.trim().length < 10) {
      setError('Question must be at least 10 characters.')
      return
    }
    if (criteria.trim().length < 10) {
      setError('Resolution criteria must be at least 10 characters.')
      return
    }
    if (seedUgnot < 1_000_000) {
      setError('Minimum liquidity seed is 1 GNOT (1,000,000 ugnot).')
      return
    }
    if (!Number.isFinite(closeUnix) || closeUnix <= Math.floor(Date.now() / 1000)) {
      setError('Close date must be in the future.')
      return
    }

    setSubmitting(true)
    try {
      const res = await executeRealmCall({
        caller: walletAddress,
        func: 'CreateMarket',
        args: [
          question.trim(),
          category,
          criteria.trim(),
          String(closeUnix),
          String(challengeWindowSec),
          String(initialYesBps),
        ],
        sendUgnot: seedUgnot,
      })
      setTxHash(res.hash)
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Market creation failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-hairline pb-6">
        <div className="text-xs font-medium uppercase tracking-[0.1em] text-ink-muted">
          Permissionless Market Creation
        </div>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-ink">
          Seed a Binary Prediction Market
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-secondary">
          Deploy a live market onto <span className="tabular">{getNetworkConfig().chainId}</span> by seeding at least{' '}
          <span className="tabular font-medium text-ink">1 GNOT</span> of initial CPMM liquidity.
          Creators earn 1% LP fees on all volume and withdraw residual collateral after settlement.
        </p>
      </section>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 editorial-card p-6 space-y-5">
          <div>
            <label htmlFor="m-question" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Market Question (Yes/No)
            </label>
            <input
              id="m-question"
              type="text"
              maxLength={180}
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Will Gno.land surpass 500 deployed realms before Q2 2027?"
              className="w-full rounded border border-hairline bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-ink"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="m-cat" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
                Category
              </label>
              <select
                id="m-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded border border-hairline bg-paper px-3.5 py-2.5 text-sm text-ink"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="m-close" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
                Trading Closes (Local Time)
              </label>
              <input
                id="m-close"
                type="datetime-local"
                required
                value={closeDateTime}
                onChange={(e) => setCloseDateTime(e.target.value)}
                className="tabular w-full rounded border border-hairline bg-paper px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="m-criteria" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Objective Resolution Criteria
            </label>
            <textarea
              id="m-criteria"
              rows={3}
              maxLength={500}
              required
              value={criteria}
              onChange={(e) => setCriteria(e.target.value)}
              placeholder="Define the exact public source, timestamp, and YES/NO threshold so proposers and challengers can settle objectively."
              className="w-full rounded border border-hairline bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-ink"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="m-seed" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
                Initial Liquidity Seed (min 1 GNOT)
              </label>
              <input
                id="m-seed"
                type="number"
                min="1"
                step="0.5"
                required
                value={seedGnot}
                onChange={(e) => setSeedGnot(e.target.value)}
                className="tabular w-full rounded border border-hairline bg-paper px-3.5 py-2.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="m-window" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
                Dispute Challenge Window
              </label>
              <select
                id="m-window"
                value={challengeWindowSec}
                onChange={(e) => setChallengeWindowSec(Number(e.target.value))}
                className="w-full rounded border border-hairline bg-paper px-3.5 py-2.5 text-sm text-ink"
              >
                <option value={300}>5 minutes (fast testnet demo)</option>
                <option value={3600}>1 hour (standard)</option>
                <option value={86400}>24 hours (production)</option>
              </select>
            </div>
          </div>

          {/* Initial YES probability slider */}
          <div className="rounded border border-hairline bg-paper p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="m-prob" className="font-semibold uppercase tracking-wider text-ink-muted">
                Starting YES Probability
              </label>
              <span className="tabular font-semibold text-ink">
                YES {initialYesPct}% ({formatCents(initialYesBps)}) · NO {100 - initialYesPct}%
              </span>
            </div>
            <input
              id="m-prob"
              type="range"
              min={5}
              max={95}
              step={1}
              value={initialYesPct}
              onChange={(e) => setInitialYesPct(Number(e.target.value))}
              className="w-full accent-ink"
            />
            <p className="text-[11px] text-ink-secondary leading-relaxed">
              {initialYesPct === 50
                ? 'Balanced 50/50 seed places equal YES and NO reserves into the pool with zero directional surplus.'
                : creatorYesSurplus > 0
                  ? `Skewed start credits ${formatGnot(creatorYesSurplus)} surplus YES shares directly to your Portfolio so collateral remains strictly 1:1 backed.`
                  : `Skewed start credits ${formatGnot(creatorNoSurplus)} surplus NO shares directly to your Portfolio so collateral remains strictly 1:1 backed.`}
            </p>
          </div>

          {error && (
            <div className="rounded border border-no-border bg-no-tint p-3 text-xs text-no">
              {error}
            </div>
          )}

          {txHash && (
            <div className="rounded border border-yes-border bg-yes-tint p-3 text-xs text-yes">
              <div className="font-semibold">Market created live on {getNetworkConfig().chainId}!</div>
              <div className="tabular mt-1 break-all text-ink-secondary">Hash: {txHash}</div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-press flex w-full items-center justify-center gap-2 rounded bg-ink px-5 py-3 text-sm font-semibold text-paper hover:bg-ink/90 disabled:opacity-50 min-h-[46px]"
          >
            {!walletAddress && <Wallet className="h-4 w-4" />}
            <span>
              {submitting
                ? 'Confirming in Adena…'
                : walletAddress
                  ? `Launch Market with ${seedGnot || '1'} GNOT`
                  : 'Connect Adena to Create Market'}
            </span>
          </button>
        </form>

        {/* Right column: live card preview + CLI fallback */}
        <div className="lg:col-span-5 space-y-5">
          <div className="editorial-card p-5 space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Live Card Preview
            </div>
            <div className="rounded border border-hairline bg-paper p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {category} · NEW
                </span>
                <StatusBadge status="OPEN" />
              </div>
              <div className="font-serif text-lg leading-snug text-ink">
                {question.trim() || 'Your binary prediction question appears here…'}
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1 tabular font-semibold">
                  <span className="text-yes">YES {initialYesPct}%</span>
                  <span className="text-no">NO {100 - initialYesPct}%</span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-xs bg-inset">
                  <div className="bg-yes" style={{ width: `${initialYesPct}%` }} />
                  <div className="bg-no" style={{ width: `${100 - initialYesPct}%` }} />
                </div>
              </div>
              <div className="text-xs text-ink-muted tabular">
                Initial seed: {formatGnot(seedUgnot)} GNOT · Bond: 1.00 GNOT
              </div>
            </div>
          </div>

          <div className="editorial-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <Terminal className="h-3.5 w-3.5" />
              Equivalent gnokey CLI Command
            </div>
            <pre className="tabular overflow-x-auto rounded border border-hairline bg-inset p-3 text-[11px] leading-relaxed text-ink">
              {cliCmd}
            </pre>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(cliCmd)
                setCopied(true)
                setTimeout(() => setCopied(false), 1800)
              }}
              className="inline-flex items-center gap-1.5 rounded border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-hairline-strong"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-yes" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy gnokey command'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

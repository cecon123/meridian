import { useEffect, useState } from 'react'
import { Check, CheckCircle2, Code2, Copy, ExternalLink, Shield } from 'lucide-react'
import {
  fetchBalanceUgnot,
  fetchProtocolStats,
  fetchRenderMarkdown,
  type ProtocolStats,
} from '../lib/gnoRpc'
import { formatGnot } from '../lib/format'
import { getNetworkConfig, gnowebPackageUrl } from '../config/network'

const IMPORT_SNIPPET = `package myrealm

import (
    "${getNetworkConfig('gnoland-1').packages.cpmm}"
)

// Seed a 70% YES binary pool backed by 10 GNOT (zero trapped dust)
pool, creatorYes, creatorNo, err := cpmm.NewPool(10_000_000, 7000, 100)
sharesOut, fee, err := pool.ApplyBuy(true, 1_000_000)
probBps := pool.ProbYesBps() // exact integer basis points (0..10000)`

export function ProtocolPage() {
  const cfg = getNetworkConfig()
  const [renderMd, setRenderMd] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [vaultBalanceUgnot, setVaultBalanceUgnot] = useState<number | null>(null)
  const [stats, setStats] = useState<ProtocolStats | null>(null)

  useEffect(() => {
    setLoading(true)
    fetchRenderMarkdown('')
      .then((md) => setRenderMd(md))
      .catch((err) => setRenderMd(`Error querying vm/qrender on ${cfg.chainId}: ${String(err)}`))
      .finally(() => setLoading(false))

    Promise.allSettled([fetchBalanceUgnot(cfg.realmAddress), fetchProtocolStats()]).then(
      ([balRes, statsRes]) => {
        setVaultBalanceUgnot(balRes.status === 'fulfilled' ? balRes.value : null)
        setStats(statsRes.status === 'fulfilled' ? statsRes.value : null)
      },
    )
  }, [cfg.chainId, cfg.realmAddress])

  const packages = [
    {
      role: 'Pure Math Package (/p/)',
      name: 'cpmm',
      path: cfg.packages.cpmm,
      height: cfg.deployments.cpmm.height,
      txHash: cfg.deployments.cpmm.txHash,
      summary:
        'Deterministic 128-bit integer Complete-Set Constant Product Market Maker (math/bits, zero floats). Strictly preserves x·y ≥ k and exact 1:1 collateralization.',
    },
    {
      role: 'Pure Rendering Package (/p/)',
      name: 'chartsvg',
      path: cfg.packages.chartsvg,
      height: cfg.deployments.chartsvg.height,
      txHash: cfg.deployments.chartsvg.txHash,
      summary:
        'Zero-dependency inline SVG sparkline & YES/NO split-bar generator with base64 data URIs safe for gnoweb Markdown plus Unicode fallbacks.',
    },
    {
      role: 'Stateful Realm (/r/)',
      name: 'meridian',
      path: cfg.packages.meridian,
      height: cfg.deployments.meridian.height,
      txHash: cfg.deployments.meridian.txHash,
      summary:
        'Binary prediction market realm with EOA payment guards (cur.Previous().IsUserCall()), 64-point ring-buffer history, optimistic bond disputes, vm/qeval_json getters, and sanitized gnoweb Render().',
    },
  ]

  return (
    <div className="space-y-8">
      <section className="border-b border-hairline pb-6">
        <div className="text-xs font-medium uppercase tracking-[0.1em] text-ink-muted">
          Verified On-Chain Architecture
        </div>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-ink">
          Protocol, Composable Packages & Gnoweb
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-secondary leading-relaxed">
          Meridian ships two reusable pure <span className="tabular">/p/</span> libraries alongside the stateful <span className="tabular">/r/meridian</span> realm on <span className="tabular">{cfg.chainId}</span>. Every piece of market data on this site comes directly from live ABCI queries—zero centralized server.
        </p>
      </section>

      {/* Live On-Chain Vault Solvency Audit */}
      <section className="editorial-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-yes" />
            <h2 className="font-serif text-xl font-medium text-ink">
              Live On-Chain Vault Solvency Proof ({cfg.chainId})
            </h2>
          </div>
          {vaultBalanceUgnot !== null && stats && (
            <span
              className={`tabular rounded border px-2.5 py-1 text-xs font-semibold ${
                vaultBalanceUgnot >= stats.totalCollateralUgnot
                  ? 'border-yes-border bg-yes-tint text-yes'
                  : 'border-no-border bg-no-tint text-no'
              }`}
            >
              {stats.totalCollateralUgnot > 0
                ? `${((vaultBalanceUgnot / stats.totalCollateralUgnot) * 100).toFixed(2)}% Collateralized`
                : '100.00% Verified (Empty Vault)'}
            </span>
          )}
        </div>
        <p className="text-xs text-ink-secondary">
          Independently cross-checks the realm&apos;s native <span className="tabular">bank/balances</span> against{' '}
          <span className="tabular">GetStats().TotalCollateralUgnot</span> directly over ABCI. Surplus above 100% represents accrued 1% LP fees and active resolution bonds.
        </p>
        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="min-w-0 rounded border border-hairline bg-paper p-3.5">
            <div className="text-ink-muted">Actual Realm Bank Balance</div>
            <div className="tabular mt-1 text-lg font-semibold text-ink">
              {vaultBalanceUgnot !== null ? `${formatGnot(vaultBalanceUgnot, 4)} GNOT` : '—'}
            </div>
            <div className="tabular mt-0.5 truncate text-[11px] text-ink-muted" title={cfg.realmAddress}>
              {cfg.realmAddress}
            </div>
          </div>
          <div className="rounded border border-hairline bg-paper p-3.5">
            <div className="text-ink-muted">Locked Market Collateral</div>
            <div className="tabular mt-1 text-lg font-semibold text-yes">
              {stats ? `${formatGnot(stats.totalCollateralUgnot, 4)} GNOT` : '—'}
            </div>
            <div className="tabular mt-0.5 text-[11px] text-ink-muted">
              1:1 complete-set backing across {stats ? stats.marketCount : '—'} markets
            </div>
          </div>
          <div className="rounded border border-hairline bg-paper p-3.5">
            <div className="text-ink-muted">Fee + Bond Buffer</div>
            <div className="tabular mt-1 text-lg font-semibold text-ink">
              {vaultBalanceUgnot !== null && stats
                ? `+${formatGnot(Math.max(0, vaultBalanceUgnot - stats.totalCollateralUgnot), 4)} GNOT`
                : '—'}
            </div>
            <div className="tabular mt-0.5 text-[11px] text-ink-muted">
              Invariant: Vault ≥ Collateral
            </div>
          </div>
        </div>
      </section>

      {/* Deployed packages table/cards */}
      <section className="grid gap-5 md:grid-cols-3">
        {packages.map((pkg) => (
          <div key={pkg.name} className="min-w-0 editorial-card p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-yes">
                {pkg.role}
              </div>
              <h2 className="font-serif text-2xl font-medium text-ink">{pkg.name}</h2>
              <p className="text-xs leading-relaxed text-ink-secondary">{pkg.summary}</p>
            </div>

            <div className="pt-3 border-t border-hairline space-y-2 text-[11px]">
              <div
                className="tabular truncate text-ink-muted"
                title={pkg.path}
              >
                {pkg.path}
              </div>
              <div className="tabular text-ink-secondary">
                Block #{pkg.height.toLocaleString('en-US')} · Tx {pkg.txHash.slice(0, 14)}…
              </div>
              <a
                href={gnowebPackageUrl(pkg.path)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-ink hover:underline"
              >
                Open on {cfg.gnowebHost} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ))}
      </section>

      {/* Composable /p/ import guide + security guarantees */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 min-w-0 editorial-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-ink" />
              <h2 className="font-serif text-xl font-medium text-ink">
                Compose with /p/…/cpmm in Any Realm
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(IMPORT_SNIPPET)
                setCopied(true)
                setTimeout(() => setCopied(false), 1800)
              }}
              className="inline-flex items-center gap-1 rounded border border-hairline bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-hairline-strong"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-yes" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Gno'}
            </button>
          </div>
          <pre className="tabular overflow-x-auto rounded border border-hairline bg-inset p-4 text-xs leading-relaxed text-ink">
            {IMPORT_SNIPPET}
          </pre>
        </div>

        <div className="lg:col-span-5 min-w-0 editorial-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-yes" />
            <h2 className="font-serif text-xl font-medium text-ink">
              Security & Invariants Verified
            </h2>
          </div>
          <ul className="space-y-2.5 text-xs leading-relaxed text-ink-secondary">
            <li>
              <strong className="text-ink">1:1 Complete-Set Solvency:</strong> Every minted YES+NO pair is backed by 1 ugnot; skewed seeds credit surplus shares to creator Position so zero collateral is trapped.
            </li>
            <li>
              <strong className="text-ink">EOA Payment Guards:</strong> All payable functions enforce <span className="tabular">cur.Previous().IsUserCall()</span> + single-denom <span className="tabular">ugnot</span> checks (tested against malicious code realms).
            </li>
            <li>
              <strong className="text-ink">Storage-Deposit Discipline:</strong> Per-market price history is capped via a 64-slot ring buffer to bound <span className="tabular">100 ugnot/byte</span> storage growth.
            </li>
            <li>
              <strong className="text-ink">Sanitized Gnoweb Output:</strong> All user strings pass through <span className="tabular">p/nt/markdown/sanitize/v0</span> plus <span className="tabular">$</span> escaping.
            </li>
          </ul>
        </div>
      </section>

      {/* Live vm/qrender inspection */}
      <section className="editorial-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-medium text-ink">
              Live <span className="tabular text-base">vm/qrender</span> Output from {cfg.chainId}
            </h2>
            <p className="text-xs text-ink-secondary">
              Fetched live via ABCI query against <span className="tabular break-all">{cfg.packages.meridian}</span> (including embedded base64 SVG split bars).
            </p>
          </div>
          <a
            href={gnowebPackageUrl(cfg.packages.meridian)}
            target="_blank"
            rel="noreferrer"
            className="btn-press inline-flex items-center gap-1.5 rounded bg-ink px-3.5 py-2 text-xs font-semibold text-paper"
          >
            View Rendered Page <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <pre className="tabular max-h-72 overflow-auto rounded border border-hairline bg-inset p-4 text-[11px] leading-relaxed text-ink">
          {loading ? `Querying vm/qrender on ${cfg.chainId}…` : renderMd}
        </pre>
      </section>
    </div>
  )
}

import { useState } from 'react'
import { ExternalLink, Menu, Wallet, X } from 'lucide-react'
import { BrandMark } from './BrandMark'
import { getNetworkConfig, type NetworkId } from '../config/network'
import { formatGnot, shortAddr } from '../lib/format'
import type { ChainStatus } from '../lib/gnoRpc'

export type NavTab = 'markets' | 'portfolio' | 'create' | 'protocol'

interface NavbarProps {
  activeTab: NavTab
  onNavigate: (hash: string) => void
  networkId: NetworkId
  onSwitchNetwork: (id: NetworkId) => void
  chainStatus: ChainStatus | null
  walletAddress: string | null
  walletBalanceUgnot: number | null
  walletConnecting: boolean
  onConnectWallet: () => void
  onDisconnectWallet: () => void
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; hash: string }> = [
  { id: 'markets', label: 'Markets', hash: '#/' },
  { id: 'portfolio', label: 'Portfolio', hash: '#/portfolio' },
  { id: 'create', label: 'Create', hash: '#/create' },
  { id: 'protocol', label: 'Protocol', hash: '#/protocol' },
]

export function Navbar({
  activeTab,
  onNavigate,
  networkId,
  onSwitchNetwork,
  chainStatus,
  walletAddress,
  walletBalanceUgnot,
  walletConnecting,
  onConnectWallet,
  onDisconnectWallet,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const cfg = getNetworkConfig(networkId)

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-paper/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand + primary navigation */}
        <div className="flex items-center gap-5 min-w-0">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault()
              onNavigate('#/')
            }}
            className="flex items-center gap-2.5 text-ink no-underline shrink-0"
          >
            <BrandMark className="h-7 w-7 shrink-0" />
            <span className="font-serif text-[21px] font-semibold tracking-tight whitespace-nowrap">
              Meridian
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1 shrink-0">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id
              return (
                <a
                  key={item.id}
                  href={item.hash}
                  onClick={(e) => {
                    e.preventDefault()
                    onNavigate(item.hash)
                  }}
                  className={`whitespace-nowrap shrink-0 rounded px-2.5 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-inset text-ink'
                      : 'text-ink-secondary hover:bg-inset/60 hover:text-ink'
                  }`}
                >
                  {item.label}
                </a>
              )
            })}
          </nav>
        </div>

        {/* Right utility cluster: network switch + live telemetry + wallet */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="hidden sm:inline-flex items-center rounded border border-hairline bg-surface p-0.5 text-[11px] shrink-0"
            role="group"
            aria-label="Select Gno.land network"
          >
            {(['gnoland-1', 'onyx-1'] as const).map((id) => {
              const active = networkId === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSwitchNetwork(id)}
                  className={`whitespace-nowrap shrink-0 rounded px-2 py-1 tabular font-medium transition-colors ${
                    active ? 'bg-ink text-paper' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {id === 'gnoland-1' ? 'Mainnet' : 'onyx-1'}
                </button>
              )
            })}
          </div>

          <a
            href={`${cfg.gnowebUrl}/r/${cfg.deployerAddress}/meridian`}
            target="_blank"
            rel="noreferrer"
            className="hidden xl:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink-secondary hover:border-hairline-strong hover:text-ink transition-colors"
            title={`Live ${cfg.label} block height`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-yes shrink-0" />
            <span className="tabular font-medium text-ink whitespace-nowrap">{cfg.chainId}</span>
            {chainStatus && chainStatus.latestBlockHeight > 0 && (
              <span className="tabular text-ink-muted whitespace-nowrap">
                #{chainStatus.latestBlockHeight.toLocaleString('en-US')}
              </span>
            )}
            <ExternalLink className="h-3 w-3 text-ink-muted shrink-0" />
          </a>

          {walletAddress ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="hidden sm:flex items-center gap-2 whitespace-nowrap rounded border border-hairline bg-surface px-3 py-2 text-xs">
                <span className="tabular font-semibold text-ink">
                  {walletBalanceUgnot !== null ? `${formatGnot(walletBalanceUgnot)} GNOT` : '…'}
                </span>
                <span className="text-hairline-strong">|</span>
                <span className="tabular text-ink-secondary">{shortAddr(walletAddress)}</span>
              </div>
              <button
                type="button"
                onClick={onDisconnectWallet}
                className="btn-press whitespace-nowrap shrink-0 rounded border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-ink min-h-[38px]"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onConnectWallet}
              disabled={walletConnecting}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded bg-ink px-3.5 py-2 text-xs sm:text-sm font-medium text-paper hover:bg-ink/90 disabled:opacity-60 min-h-[38px]"
            >
              <Wallet className="h-4 w-4 shrink-0" />
              <span>{walletConnecting ? 'Connecting…' : 'Connect Adena'}</span>
            </button>
          )}

          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded border border-hairline bg-surface text-ink"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-hairline bg-surface px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id
            return (
              <a
                key={item.id}
                href={item.hash}
                onClick={(e) => {
                  e.preventDefault()
                  setMenuOpen(false)
                  onNavigate(item.hash)
                }}
                className={`block rounded px-3 py-2.5 text-sm font-medium ${
                  active ? 'bg-inset text-ink' : 'text-ink-secondary hover:bg-inset/60'
                }`}
              >
                {item.label}
              </a>
            )
          })}
          <div className="pt-2 mt-2 border-t border-hairline flex items-center justify-between gap-2 text-xs text-ink-secondary">
            <div className="inline-flex items-center gap-1">
              {(['gnoland-1', 'onyx-1'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSwitchNetwork(id)
                    setMenuOpen(false)
                  }}
                  className={`rounded px-2 py-1 tabular font-medium ${
                    networkId === id ? 'bg-ink text-paper' : 'border border-hairline bg-paper text-ink-secondary'
                  }`}
                >
                  {id}
                </button>
              ))}
            </div>
            {cfg.faucetUrl ? (
              <a
                href={cfg.faucetUrl}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-ink"
              >
                Testnet Faucet
              </a>
            ) : (
              <a
                href={cfg.gpasUrl}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-ink"
              >
                GPAS Status
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

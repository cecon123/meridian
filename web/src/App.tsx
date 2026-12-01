import { useCallback, useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { Navbar, type NavTab } from './components/Navbar'
import { MarketsPage } from './pages/MarketsPage'
import { MarketDetailPage } from './pages/MarketDetailPage'
import { PortfolioPage } from './pages/PortfolioPage'
import { CreateMarketPage } from './pages/CreateMarketPage'
import { ProtocolPage } from './pages/ProtocolPage'
import {
  fetchBalanceUgnot,
  fetchChainStatus,
  fetchMarkets,
  fetchProtocolStats,
  type ChainStatus,
  type MarketView,
  type ProtocolStats,
} from './lib/gnoRpc'
import { connectAdena } from './lib/adena'
import { gnowebPackageUrl, ONYX_CONFIG } from './config/network'

type RouteState =
  | { page: 'markets' }
  | { page: 'market'; id: number; side?: 'yes' | 'no' }
  | { page: 'portfolio' }
  | { page: 'create' }
  | { page: 'protocol' }

function parseHash(hash: string): RouteState {
  const clean = hash.replace(/^#\/?/, '')
  if (clean.startsWith('market/')) {
    const [idPart, queryPart] = clean.slice('market/'.length).split('?')
    const id = Number(idPart)
    const sideParam = new URLSearchParams(queryPart || '').get('side')
    if (Number.isInteger(id) && id > 0) {
      return {
        page: 'market',
        id,
        side: sideParam === 'yes' || sideParam === 'no' ? sideParam : undefined,
      }
    }
  }
  if (clean === 'portfolio') return { page: 'portfolio' }
  if (clean === 'create') return { page: 'create' }
  if (clean === 'protocol') return { page: 'protocol' }
  return { page: 'markets' }
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash))
  const [chainStatus, setChainStatus] = useState<ChainStatus | null>(null)
  const [stats, setStats] = useState<ProtocolStats | null>(null)
  const [markets, setMarkets] = useState<MarketView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [walletBalanceUgnot, setWalletBalanceUgnot] = useState<number | null>(null)
  const [walletConnecting, setWalletConnecting] = useState(false)
  const [walletToast, setWalletToast] = useState<string | null>(null)

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = useCallback((hash: string) => {
    if (window.location.hash === hash) {
      setRoute(parseHash(hash))
      window.scrollTo({ top: 0 })
      return
    }
    window.location.hash = hash
  }, [])

  const refreshChainData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [statusRes, statsRes, marketsRes] = await Promise.all([
        fetchChainStatus(),
        fetchProtocolStats(),
        fetchMarkets(0, 40),
      ])
      setChainStatus(statusRes)
      setStats(statsRes)
      setMarkets(marketsRes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach onyx-1 RPC')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshChainData()
  }, [refreshChainData])

  const refreshWalletBalance = useCallback(async (addr: string) => {
    try {
      const bal = await fetchBalanceUgnot(addr)
      setWalletBalanceUgnot(bal)
    } catch {
      // Ignore transient balance fetch error
    }
  }, [])

  useEffect(() => {
    if (walletAddress) {
      refreshWalletBalance(walletAddress)
    } else {
      setWalletBalanceUgnot(null)
    }
  }, [walletAddress, refreshWalletBalance])

  async function handleConnectWallet() {
    setWalletConnecting(true)
    setWalletToast(null)
    try {
      const session = await connectAdena()
      setWalletAddress(session.address)
    } catch (err) {
      setWalletToast(err instanceof Error ? err.message : 'Unable to connect Adena')
    } finally {
      setWalletConnecting(false)
    }
  }

  function handleSelectMarket(id: number, presetSide?: 'yes' | 'no') {
    navigate(presetSide ? `#/market/${id}?side=${presetSide}` : `#/market/${id}`)
  }

  const activeTab: NavTab =
    route.page === 'portfolio'
      ? 'portfolio'
      : route.page === 'create'
        ? 'create'
        : route.page === 'protocol'
          ? 'protocol'
          : 'markets'

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-xs focus:text-paper"
      >
        Skip to main content
      </a>

      <Navbar
        activeTab={activeTab}
        onNavigate={navigate}
        chainStatus={chainStatus}
        walletAddress={walletAddress}
        walletBalanceUgnot={walletBalanceUgnot}
        walletConnecting={walletConnecting}
        onConnectWallet={handleConnectWallet}
        onDisconnectWallet={() => setWalletAddress(null)}
      />

      {walletToast && (
        <div className="border-b border-ochre-border bg-ochre-tint">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ochre">
            <span>{walletToast}</span>
            <div className="flex items-center gap-3">
              <a
                href={ONYX_CONFIG.adenaInstallUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline inline-flex items-center gap-1"
              >
                Get Adena <ExternalLink className="h-3 w-3" />
              </a>
              <button
                type="button"
                onClick={() => setWalletToast(null)}
                className="font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 py-8">
        {route.page === 'markets' && (
          <MarketsPage
            markets={markets}
            stats={stats}
            loading={loading}
            error={error}
            onRefresh={refreshChainData}
            onSelectMarket={handleSelectMarket}
            onNavigate={navigate}
          />
        )}

        {route.page === 'market' && (
          <MarketDetailPage
            marketId={route.id}
            initialSide={route.side}
            walletAddress={walletAddress}
            walletBalanceUgnot={walletBalanceUgnot}
            onBack={() => navigate('#/')}
            onConnectWallet={handleConnectWallet}
            onGlobalRefresh={() => {
              refreshChainData()
              if (walletAddress) refreshWalletBalance(walletAddress)
            }}
          />
        )}

        {route.page === 'portfolio' && (
          <PortfolioPage
            walletAddress={walletAddress}
            onConnectWallet={handleConnectWallet}
            onSelectMarket={(id) => handleSelectMarket(id)}
            onGlobalRefresh={() => {
              refreshChainData()
              if (walletAddress) refreshWalletBalance(walletAddress)
            }}
          />
        )}

        {route.page === 'create' && (
          <CreateMarketPage
            walletAddress={walletAddress}
            onConnectWallet={handleConnectWallet}
            onCreated={() => {
              refreshChainData()
              if (walletAddress) refreshWalletBalance(walletAddress)
            }}
          />
        )}

        {route.page === 'protocol' && <ProtocolPage />}
      </main>

      <footer className="border-t border-hairline bg-surface mt-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-secondary">
          <div className="space-y-1">
            <div className="font-serif text-base font-semibold text-ink">Meridian</div>
            <div>
              Deterministic binary prediction markets on Gno.land{' '}
              <span className="tabular font-medium text-ink">onyx-1</span> · Gnome Tavern Hackathon 2026
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href={gnowebPackageUrl(ONYX_CONFIG.packages.meridian)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-ink underline underline-offset-4"
            >
              Realm on gnoweb
            </a>
            <a
              href={gnowebPackageUrl(ONYX_CONFIG.packages.cpmm)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-ink underline underline-offset-4"
            >
              /p/cpmm
            </a>
            <a
              href={gnowebPackageUrl(ONYX_CONFIG.packages.chartsvg)}
              target="_blank"
              rel="noreferrer"
              className="hover:text-ink underline underline-offset-4"
            >
              /p/chartsvg
            </a>
            <a
              href={ONYX_CONFIG.faucetUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-ink underline underline-offset-4"
            >
              onyx-1 Faucet
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
export default App

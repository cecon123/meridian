import { getNetworkConfig, NETWORKS, type NetworkId } from '../config/network'

export interface ProtocolStats {
  marketCount: number
  openMarketCount: number
  totalVolumeUgnot: number
  totalCollateralUgnot: number
  totalTrades: number
  arbiter: string
  feeBps: number
  resolutionBondUgnot: number
}

export interface PricePoint {
  timestamp: number
  blockHeight: number
  yesProbBps: number
  volumeUgnot: number
}

export interface MarketView {
  id: number
  creator: string
  question: string
  category: string
  status: string
  yesProbBps: number
  yesReserve: number
  noReserve: number
  collateralUgnot: number
  volumeUgnot: number
  tradeCount: number
  createdAt: number
  closeTime: number
  challengeWindowSec: number
  proposedYes: boolean
  proposedAt: number
  sparklineBps: number[]
}

export interface MarketDetailView {
  id: number
  creator: string
  question: string
  category: string
  criteria: string
  status: string
  yesProbBps: number
  yesReserve: number
  noReserve: number
  feeBps: number
  collateralUgnot: number
  feesAccrued: number
  volumeUgnot: number
  tradeCount: number
  liquidityWithdrawn: boolean
  createdAt: number
  closeTime: number
  challengeWindowSec: number
  resolutionBond: number
  proposer: string
  proposedYes: boolean
  proposedAt: number
  evidenceUrl: string
  challenger: string
  challengeEvidenceUrl: string
  history: PricePoint[]
}

export interface PositionView {
  marketId: number
  address: string
  yesShares: number
  noShares: number
  claimed: boolean
}

export interface PortfolioEntry {
  marketId: number
  question: string
  category: string
  status: string
  yesProbBps: number
  yesShares: number
  noShares: number
  claimed: boolean
  claimableUgnot: number
  isCreator: boolean
  canWithdrawLp: boolean
  estLpValueUgnot: number
}

export interface QuoteView {
  outputAmount: number
  feeUgnot: number
  newYesProbBps: number
  oldYesProbBps: number
}

export interface ChainStatus {
  network: string
  latestBlockHeight: number
  latestBlockTime: string
}

// --- Amino TypedValue decoder for Gno vm/qeval_json ---

interface AminoTypedValue {
  T?: { '@type'?: string; value?: string; ID?: string }
  N?: string
  V?: {
    '@type'?: string
    value?: string
    Fields?: AminoTypedValue[]
    Base?: { List?: AminoTypedValue[] }
    Offset?: number
    Length?: number
  } | null
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i)
  }
  return out
}

function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes)
}

function utf8ToHex(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let hex = '0x'
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0')
  }
  return hex
}

export function decodeAminoPrimitive(tv?: AminoTypedValue): number | boolean | string {
  if (!tv) return 0
  const typeVal = tv.T?.value
  if (tv.V && tv.V['@type'] === '/gno.StringValue') {
    return tv.V.value ?? ''
  }
  if (typeVal === '16') {
    return tv.V?.value ?? ''
  }
  if (tv.N) {
    const bytes = base64ToBytes(tv.N)
    if (typeVal === '2') {
      return bytes[0] === 1
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    if (typeVal === '65536') {
      return Number(view.getBigUint64(0, true))
    }
    return Number(view.getBigInt64(0, true))
  }
  return typeVal === '2' ? false : 0
}

export function decodeAminoNum(tv?: AminoTypedValue): number {
  const v = decodeAminoPrimitive(tv)
  return typeof v === 'number' ? v : 0
}

export function decodeAminoBool(tv?: AminoTypedValue): boolean {
  const v = decodeAminoPrimitive(tv)
  return Boolean(v)
}

export function decodeAminoStr(tv?: AminoTypedValue): string {
  const v = decodeAminoPrimitive(tv)
  return typeof v === 'string' ? v : ''
}

export function decodeAminoSlice(tv?: AminoTypedValue): AminoTypedValue[] {
  if (!tv?.V) return []
  const list = tv.V.Base?.List
  if (!Array.isArray(list)) return []
  const offset = tv.V.Offset ?? 0
  const length = tv.V.Length ?? list.length
  return list.slice(offset, offset + length)
}

function decodeFields(tv?: AminoTypedValue): AminoTypedValue[] {
  return tv?.V?.Fields ?? []
}

// --- Direct ABCI JSON-RPC client ---

async function fetchWithTimeout(url: string, timeoutMs = 12_000): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function abciQuery(path: string, data: string, rpcUrl = getNetworkConfig().rpcUrl): Promise<string> {
  const url = `${rpcUrl}/abci_query?path=${encodeURIComponent(`"${path}"`)}&data=${utf8ToHex(data)}`
  let res: Response
  try {
    res = await fetchWithTimeout(url)
  } catch {
    res = await fetchWithTimeout(url)
  }
  if (!res.ok) {
    throw new Error(`RPC HTTP ${res.status}`)
  }
  const json = await res.json()
  const resp = json?.result?.response?.ResponseBase
  if (!resp) {
    throw new Error('Malformed ABCI RPC response')
  }
  if (resp.Error) {
    throw new Error(typeof resp.Error === 'string' ? resp.Error : JSON.stringify(resp.Error))
  }
  if (!resp.Data) return ''
  return bytesToUtf8(base64ToBytes(resp.Data))
}

async function qevalJson(expr: string): Promise<AminoTypedValue[]> {
  const cfg = getNetworkConfig()
  const raw = await abciQuery('vm/qeval_json', `${cfg.packages.meridian}.${expr}`, cfg.rpcUrl)
  if (!raw) throw new Error('Empty vm/qeval_json payload')
  const parsed = JSON.parse(raw) as { results?: AminoTypedValue[]; '@error'?: string }
  if (parsed['@error']) {
    throw new Error(parsed['@error'])
  }
  return parsed.results ?? []
}

export interface PackageMeta {
  path: string
  status: 'live' | 'inert' | 'absent' | string
  height?: number
  reason?: string
}

export async function fetchPackageMeta(networkId: NetworkId, pkgPath = NETWORKS[networkId].packages.meridian): Promise<PackageMeta> {
  const raw = await abciQuery('vm/qpkgmeta_json', pkgPath, NETWORKS[networkId].rpcUrl)
  if (!raw) return { path: pkgPath, status: 'absent' }
  return JSON.parse(raw) as PackageMeta
}

export async function fetchChainStatus(): Promise<ChainStatus> {
  const cfg = getNetworkConfig()
  const res = await fetchWithTimeout(`${cfg.rpcUrl}/status`)
  if (!res.ok) throw new Error(`Status HTTP ${res.status}`)
  const json = await res.json()
  return {
    network: json?.result?.node_info?.network ?? cfg.chainId,
    latestBlockHeight: Number(json?.result?.sync_info?.latest_block_height ?? 0),
    latestBlockTime: json?.result?.sync_info?.latest_block_time ?? '',
  }
}

export async function fetchBalanceUgnot(addr: string): Promise<number> {
  if (!addr) return 0
  const raw = await abciQuery(`bank/balances/${addr}`, '')
  // Returns e.g. "10447600ugnot" or ""
  const m = raw.match(/(\d+)ugnot/)
  return m ? Number(m[1]) : 0
}

export async function fetchRenderMarkdown(subPath = ''): Promise<string> {
  const cfg = getNetworkConfig()
  return abciQuery('vm/qrender', `${cfg.packages.meridian}:${subPath}`, cfg.rpcUrl)
}

export async function fetchProtocolStats(): Promise<ProtocolStats> {
  const [res] = await qevalJson('GetStats()')
  const f = decodeFields(res)
  return {
    marketCount: decodeAminoNum(f[0]),
    openMarketCount: decodeAminoNum(f[1]),
    totalVolumeUgnot: decodeAminoNum(f[2]),
    totalCollateralUgnot: decodeAminoNum(f[3]),
    totalTrades: decodeAminoNum(f[4]),
    arbiter: decodeAminoStr(f[5]),
    feeBps: decodeAminoNum(f[6]),
    resolutionBondUgnot: decodeAminoNum(f[7]),
  }
}

export async function fetchMarkets(offset = 0, limit = 30): Promise<MarketView[]> {
  const [res] = await qevalJson(`GetMarkets(${offset}, ${limit})`)
  return decodeAminoSlice(res).map((item) => {
    const f = decodeFields(item)
    return {
      id: decodeAminoNum(f[0]),
      creator: decodeAminoStr(f[1]),
      question: decodeAminoStr(f[2]),
      category: decodeAminoStr(f[3]),
      status: decodeAminoStr(f[4]),
      yesProbBps: decodeAminoNum(f[5]),
      yesReserve: decodeAminoNum(f[6]),
      noReserve: decodeAminoNum(f[7]),
      collateralUgnot: decodeAminoNum(f[8]),
      volumeUgnot: decodeAminoNum(f[9]),
      tradeCount: decodeAminoNum(f[10]),
      createdAt: decodeAminoNum(f[11]),
      closeTime: decodeAminoNum(f[12]),
      challengeWindowSec: decodeAminoNum(f[13]),
      proposedYes: decodeAminoBool(f[14]),
      proposedAt: decodeAminoNum(f[15]),
      sparklineBps: decodeAminoSlice(f[16]).map((pt) => decodeAminoNum(pt)),
    }
  })
}

export async function fetchMarketDetail(marketId: number): Promise<MarketDetailView> {
  const [res] = await qevalJson(`GetMarket(${marketId})`)
  const f = decodeFields(res)
  return {
    id: decodeAminoNum(f[0]),
    creator: decodeAminoStr(f[1]),
    question: decodeAminoStr(f[2]),
    category: decodeAminoStr(f[3]),
    criteria: decodeAminoStr(f[4]),
    status: decodeAminoStr(f[5]),
    yesProbBps: decodeAminoNum(f[6]),
    yesReserve: decodeAminoNum(f[7]),
    noReserve: decodeAminoNum(f[8]),
    feeBps: decodeAminoNum(f[9]),
    collateralUgnot: decodeAminoNum(f[10]),
    feesAccrued: decodeAminoNum(f[11]),
    volumeUgnot: decodeAminoNum(f[12]),
    tradeCount: decodeAminoNum(f[13]),
    liquidityWithdrawn: decodeAminoBool(f[14]),
    createdAt: decodeAminoNum(f[15]),
    closeTime: decodeAminoNum(f[16]),
    challengeWindowSec: decodeAminoNum(f[17]),
    resolutionBond: decodeAminoNum(f[18]),
    proposer: decodeAminoStr(f[19]),
    proposedYes: decodeAminoBool(f[20]),
    proposedAt: decodeAminoNum(f[21]),
    evidenceUrl: decodeAminoStr(f[22]),
    challenger: decodeAminoStr(f[23]),
    challengeEvidenceUrl: decodeAminoStr(f[24]),
    history: decodeAminoSlice(f[25]).map((pt) => {
      const pf = decodeFields(pt)
      return {
        timestamp: decodeAminoNum(pf[0]),
        blockHeight: decodeAminoNum(pf[1]),
        yesProbBps: decodeAminoNum(pf[2]),
        volumeUgnot: decodeAminoNum(pf[3]),
      }
    }),
  }
}

export async function fetchPosition(marketId: number, addr: string): Promise<PositionView> {
  if (!addr) {
    return { marketId, address: '', yesShares: 0, noShares: 0, claimed: false }
  }
  const safeAddr = addr.replace(/[^a-zA-Z0-9]/g, '')
  const [res] = await qevalJson(`GetPosition(${marketId}, "${safeAddr}")`)
  const f = decodeFields(res)
  return {
    marketId: decodeAminoNum(f[0]),
    address: decodeAminoStr(f[1]),
    yesShares: decodeAminoNum(f[2]),
    noShares: decodeAminoNum(f[3]),
    claimed: decodeAminoBool(f[4]),
  }
}

export async function fetchUserPortfolio(addr: string): Promise<PortfolioEntry[]> {
  if (!addr) return []
  const safeAddr = addr.replace(/[^a-zA-Z0-9]/g, '')
  const [res] = await qevalJson(`GetUserPortfolio("${safeAddr}")`)
  return decodeAminoSlice(res).map((item) => {
    const f = decodeFields(item)
    return {
      marketId: decodeAminoNum(f[0]),
      question: decodeAminoStr(f[1]),
      category: decodeAminoStr(f[2]),
      status: decodeAminoStr(f[3]),
      yesProbBps: decodeAminoNum(f[4]),
      yesShares: decodeAminoNum(f[5]),
      noShares: decodeAminoNum(f[6]),
      claimed: decodeAminoBool(f[7]),
      claimableUgnot: decodeAminoNum(f[8]),
      isCreator: decodeAminoBool(f[9]),
      canWithdrawLp: decodeAminoBool(f[10]),
      estLpValueUgnot: decodeAminoNum(f[11]),
    }
  })
}

export async function fetchQuoteBuy(
  marketId: number,
  buyYes: boolean,
  amountUgnot: number,
): Promise<QuoteView> {
  const [res] = await qevalJson(`QuoteBuy(${marketId}, ${buyYes ? 'true' : 'false'}, ${Math.floor(amountUgnot)})`)
  const f = decodeFields(res)
  return {
    outputAmount: decodeAminoNum(f[0]),
    feeUgnot: decodeAminoNum(f[1]),
    newYesProbBps: decodeAminoNum(f[2]),
    oldYesProbBps: decodeAminoNum(f[3]),
  }
}

export async function fetchQuoteSell(
  marketId: number,
  sellYes: boolean,
  sharesIn: number,
): Promise<QuoteView> {
  const [res] = await qevalJson(`QuoteSell(${marketId}, ${sellYes ? 'true' : 'false'}, ${Math.floor(sharesIn)})`)
  const f = decodeFields(res)
  return {
    outputAmount: decodeAminoNum(f[0]),
    feeUgnot: decodeAminoNum(f[1]),
    newYesProbBps: decodeAminoNum(f[2]),
    oldYesProbBps: decodeAminoNum(f[3]),
  }
}

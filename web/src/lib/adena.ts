import { getNetworkConfig } from '../config/network'

interface AdenaResponse<T = unknown> {
  code: number
  status: string
  type?: string
  message?: string
  data?: T
}

interface AdenaAccount {
  address: string
  chainId?: string
  coins?: string
  status?: string
}

interface AdenaTxResult {
  hash?: string
  height?: string
}

interface AdenaProvider {
  AddEstablish: (name: string) => Promise<AdenaResponse>
  GetAccount: () => Promise<AdenaResponse<AdenaAccount>>
  SwitchNetwork?: (chainId: string) => Promise<AdenaResponse>
  AddNetwork?: (network: {
    chainId: string
    chainName: string
    rpcUrl: string
  }) => Promise<AdenaResponse>
  DoContract: (params: {
    messages: Array<{
      type: '/vm.m_call'
      value: {
        caller: string
        send: string
        pkg_path: string
        func: string
        args: string[]
      }
    }>
    gasFee?: number
    gasWanted?: number
    memo?: string
  }) => Promise<AdenaResponse<AdenaTxResult>>
}

declare global {
  interface Window {
    adena?: AdenaProvider
  }
}

export function isAdenaInstalled(): boolean {
  return typeof window !== 'undefined' && typeof window.adena !== 'undefined'
}

export interface WalletSession {
  address: string
  chainId: string
}

export async function connectAdena(): Promise<WalletSession> {
  const cfg = getNetworkConfig()
  if (!window.adena) {
    throw new Error(`Adena Wallet extension not detected. Install Adena to sign ${cfg.chainId} transactions.`)
  }
  const est = await window.adena.AddEstablish('Meridian')
  if (est.status === 'failure' && est.code !== 4001) {
    throw new Error(est.message || 'Adena connection rejected')
  }
  const acc = await window.adena.GetAccount()
  const address = acc.data?.address
  if (!address) {
    throw new Error(acc.message || 'Unable to read Adena account address')
  }
  const chainId = acc.data?.chainId || ''
  if (chainId && chainId !== cfg.chainId && window.adena.SwitchNetwork) {
    try {
      await window.adena.SwitchNetwork(cfg.chainId)
    } catch {
      // User can switch network manually in Adena
    }
  }
  return { address, chainId: chainId || cfg.chainId }
}

export interface MsgCallSpec {
  caller: string
  func: string
  args: string[]
  sendUgnot?: number
  gasWanted?: number
  gasFee?: number
  memo?: string
}

export function buildVmCallMessage(spec: MsgCallSpec) {
  const cfg = getNetworkConfig()
  return {
    type: '/vm.m_call' as const,
    value: {
      caller: spec.caller,
      send: spec.sendUgnot && spec.sendUgnot > 0 ? `${Math.floor(spec.sendUgnot)}ugnot` : '',
      pkg_path: cfg.packages.meridian,
      func: spec.func,
      args: spec.args,
    },
  }
}

export async function executeRealmCall(spec: MsgCallSpec): Promise<{ hash: string }> {
  if (!window.adena) {
    throw new Error('Adena Wallet not detected')
  }
  const res = await window.adena.DoContract({
    messages: [buildVmCallMessage(spec)],
    gasFee: spec.gasFee ?? 25000,
    gasWanted: spec.gasWanted ?? 15_000_000,
    memo: spec.memo ?? `Meridian: ${spec.func}`,
  })
  if (res.status !== 'success') {
    throw new Error(res.message || 'Transaction was rejected or failed')
  }
  return { hash: res.data?.hash || '' }
}

export function buildGnokeyCommand(func: string, args: string[], sendUgnot?: number): string {
  const cfg = getNetworkConfig()
  const argFlags = args.map((a) => `-args "${a.replace(/"/g, '\\"')}"`).join(' ')
  const sendFlag = sendUgnot && sendUgnot > 0 ? ` -send ${Math.floor(sendUgnot)}ugnot` : ''
  return `gnokey maketx call -pkgpath ${cfg.packages.meridian} -func ${func} ${argFlags}${sendFlag} -gas-fee 25000ugnot -gas-wanted 15000000 -max-deposit 5000000ugnot -broadcast -chainid ${cfg.chainId} -remote ${cfg.rpcUrl} <your-key>`
}

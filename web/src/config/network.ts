export type NetworkId = 'gnoland-1' | 'onyx-1'

export interface NetworkConfig {
  chainId: NetworkId
  label: string
  shortLabel: string
  isMainnet: boolean
  rpcUrl: string
  gnowebUrl: string
  gnowebHost: string
  faucetUrl: string | null
  gpasUrl: string
  adenaInstallUrl: string
  deployerAddress: string
  realmAddress: string
  packages: {
    cpmm: string
    chartsvg: string
    meridian: string
  }
  deployments: {
    cpmm: { height: number; txHash: string }
    chartsvg: { height: number; txHash: string }
    meridian: { height: number; txHash: string }
  }
}

const DEPLOYER = 'g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n'
// Authoritative GnoVM chain.PackageAddress("gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian")
const REALM_ADDRESS = 'g1qcgu3q3mzprar2uhye9nh4tjpskd0h2khkvzz4'
const PACKAGES = {
  cpmm: `gno.land/p/${DEPLOYER}/cpmm`,
  chartsvg: `gno.land/p/${DEPLOYER}/chartsvg`,
  meridian: `gno.land/r/${DEPLOYER}/meridian`,
} as const

export const NETWORKS: Record<NetworkId, NetworkConfig> = {
  'gnoland-1': {
    chainId: 'gnoland-1',
    label: 'Gno.land Mainnet (gnoland-1)',
    shortLabel: 'Mainnet',
    isMainnet: true,
    rpcUrl: 'https://rpc.gno.land:443',
    gnowebUrl: 'https://gno.land',
    gnowebHost: 'gno.land',
    faucetUrl: null,
    gpasUrl: `https://gpas.gno.land/?path=${PACKAGES.meridian}`,
    adenaInstallUrl: 'https://adena.app',
    deployerAddress: DEPLOYER,
    realmAddress: REALM_ADDRESS,
    packages: PACKAGES,
    deployments: {
      cpmm: {
        height: 2254716,
        txHash: 'Y9tnCRFRirmLIpUQfO0eUxGWs3U06+4HjcbC1gvKhhk=',
      },
      chartsvg: {
        height: 2254781,
        txHash: 'W7bAkvKMA6HieItvRY7n9oalydhfQ6cX0sRekK/bd8U=',
      },
      meridian: {
        height: 2254815,
        txHash: 'x6RVcyNQqz8Xe3ecphvhbV197ENZ0lZW/rq++k9aokQ=',
      },
    },
  },
  'onyx-1': {
    chainId: 'onyx-1',
    label: 'Gno.land onyx-1 Testnet',
    shortLabel: 'onyx-1',
    isMainnet: false,
    rpcUrl: 'https://rpc.onyx.testnets.gno.land:443',
    gnowebUrl: 'https://onyx.testnets.gno.land',
    gnowebHost: 'onyx.testnets.gno.land',
    faucetUrl: 'https://faucet.gno.land',
    gpasUrl: `https://gpas.latest.testnets.gno.land/?path=${PACKAGES.meridian}`,
    adenaInstallUrl: 'https://adena.app',
    deployerAddress: DEPLOYER,
    realmAddress: REALM_ADDRESS,
    packages: PACKAGES,
    deployments: {
      cpmm: {
        height: 1553538,
        txHash: 'Yk8/KEkOG3ctuOihGQHqh6+JoPLhgvJsvQCGbeLEFdQ=',
      },
      chartsvg: {
        height: 1553565,
        txHash: '3vtMTcW9XN0Ahqoqmkpfbu62tfLp5vqWTUQzeyfjE3A=',
      },
      meridian: {
        height: 1553575,
        txHash: 'jaTmSHdBe3jttrSlOSrYrqZyyrET6zMLR0vJlljk3+Y=',
      },
    },
  },
}

let activeNetworkId: NetworkId = 'gnoland-1'

export function getActiveNetworkId(): NetworkId {
  return activeNetworkId
}

export function setActiveNetwork(id: NetworkId): void {
  activeNetworkId = id
}

export function getNetworkConfig(id: NetworkId = activeNetworkId): NetworkConfig {
  return NETWORKS[id]
}

export function gnowebPackageUrl(pkgPath: string, suffix = '', id: NetworkId = activeNetworkId): string {
  const rel = pkgPath.replace(/^gno\.land/, '')
  return `${NETWORKS[id].gnowebUrl}${rel}${suffix}`
}

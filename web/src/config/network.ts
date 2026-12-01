export const ONYX_CONFIG = {
  chainId: 'onyx-1',
  rpcUrl: 'https://rpc.onyx.testnets.gno.land:443',
  gnowebUrl: 'https://onyx.testnets.gno.land',
  faucetUrl: 'https://faucet.gno.land',
  adenaInstallUrl: 'https://adena.app',
  deployerAddress: 'g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n',
  packages: {
    cpmm: 'gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/cpmm',
    chartsvg: 'gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/chartsvg',
    meridian: 'gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian',
  },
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
} as const

export function gnowebPackageUrl(pkgPath: string, suffix = ''): string {
  const rel = pkgPath.replace(/^gno\.land/, '')
  return `${ONYX_CONFIG.gnowebUrl}${rel}${suffix}`
}

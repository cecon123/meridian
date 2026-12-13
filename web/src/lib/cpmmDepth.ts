// Exact BigInt mirror of gno.land/p/.../cpmm calcBuy & ProbYesBps (zero floats,
// strict ceiling division preserving newYes * newNo >= oldYes * oldNo).

const BPS_DENOM = 10_000n

export interface DepthRow {
  amountUgnot: number
  sharesOut: number
  feeUgnot: number
  avgPriceBps: number
  newYesProbBps: number
  impactBps: number
}

export function probYesBpsBigInt(yesReserve: bigint, noReserve: bigint): number {
  const total = yesReserve + noReserve
  if (total <= 0n) return 5000
  return Number((noReserve * BPS_DENOM) / total)
}

export function simulateBuyExact(
  yesReserve: number,
  noReserve: number,
  feeBps: number,
  buyYes: boolean,
  amountIn: number,
): DepthRow | null {
  if (yesReserve <= 0 || noReserve <= 0 || amountIn <= 0) return null
  const y = BigInt(Math.floor(yesReserve))
  const n = BigInt(Math.floor(noReserve))
  const amt = BigInt(Math.floor(amountIn))
  const fee = (amt * BigInt(feeBps)) / BPS_DENOM
  const netIn = amt - fee
  if (netIn <= 0n) return null

  const k = y * n
  const oldProb = probYesBpsBigInt(y, n)

  let newYes: bigint
  let newNo: bigint
  let swapped: bigint

  if (buyYes) {
    newNo = n + netIn
    // u128CeilDiv64(k, newNo)
    newYes = (k + newNo - 1n) / newNo
    if (newYes < 1n || newYes > y) return null
    swapped = y - newYes
  } else {
    newYes = y + netIn
    newNo = (k + newYes - 1n) / newYes
    if (newNo < 1n || newNo > n) return null
    swapped = n - newNo
  }

  const sharesOut = netIn + swapped
  if (sharesOut <= 0n) return null

  const newYesProbBps = probYesBpsBigInt(newYes, newNo)
  const avgPriceBps = Number((amt * BPS_DENOM) / sharesOut)
  const impactBps = buyYes ? newYesProbBps - oldProb : oldProb - newYesProbBps

  return {
    amountUgnot: Number(amt),
    sharesOut: Number(sharesOut),
    feeUgnot: Number(fee),
    avgPriceBps,
    newYesProbBps,
    impactBps,
  }
}

export function buildDepthLadder(
  yesReserve: number,
  noReserve: number,
  feeBps: number,
  buyYes: boolean,
  tiersGnot: number[] = [0.5, 1, 2, 5, 10],
): DepthRow[] {
  const rows: DepthRow[] = []
  for (const gnot of tiersGnot) {
    const row = simulateBuyExact(yesReserve, noReserve, feeBps, buyYes, Math.round(gnot * 1_000_000))
    if (row) rows.push(row)
  }
  return rows
}

import { describe, expect, it } from 'vitest'
import { decodeAminoBool, decodeAminoNum, decodeAminoStr } from './gnoRpc'
import { formatCents, formatGnot, gnotToUgnot } from './format'
import { buildVmCallMessage } from './adena'
import { buildDepthLadder, simulateBuyExact } from './cpmmDepth'

describe('Amino TypedValue decoder', () => {
  it('decodes little-endian uint64, int64, bool, and string', () => {
    // 5 as 8-byte little-endian base64 = "BQAAAAAAAAA="
    expect(decodeAminoNum({ T: { value: '65536' }, N: 'BQAAAAAAAAA=' })).toBe(5)
    // 1_000_000 (0x000F4240) little-endian = [0x40, 0x42, 0x0f, 0, 0, 0, 0, 0] = "QEIPAAAAAAA="
    expect(decodeAminoNum({ T: { value: '1024' }, N: 'QEIPAAAAAAA=' })).toBe(1_000_000)
    expect(decodeAminoBool({ T: { value: '2' }, N: 'AQAAAAAAAAA=' })).toBe(true)
    expect(decodeAminoBool({ T: { value: '2' }, N: 'AAAAAAAAAAA=' })).toBe(false)
    expect(
      decodeAminoStr({ T: { value: '16' }, V: { '@type': '/gno.StringValue', value: 'OPEN' } }),
    ).toBe('OPEN')
  })
})

describe('Formatters & Adena MsgCall builder', () => {
  it('converts GNOT and bps accurately', () => {
    expect(formatGnot(1_500_000)).toBe('1.50')
    expect(gnotToUgnot('2.5')).toBe(2_500_000)
    expect(formatCents(6420)).toBe('64¢')
  })

  it('constructs valid /vm.m_call payload', () => {
    const msg = buildVmCallMessage({
      caller: 'g1testaddr',
      func: 'Buy',
      args: ['1', 'true', '100'],
      sendUgnot: 500_000,
    })
    expect(msg.type).toBe('/vm.m_call')
    expect(msg.value.send).toBe('500000ugnot')
    expect(msg.value.func).toBe('Buy')
    expect(msg.value.args).toEqual(['1', 'true', '100'])
  })
})

describe('BigInt CPMM depth mirror', () => {
  it('matches contracts/p/cpmm rounding and monotonic impact', () => {
    // 50/50 pool of 2 GNOT each, 1% fee, buying 1 GNOT of YES:
    // fee = 10_000, netIn = 990_000, k = 4e12, newNo = 2_990_000
    // newYes = ceil(4e12 / 2_990_000) = 1_337_793
    // swapped = 2_000_000 - 1_337_793 = 662_207, sharesOut = 990_000 + 662_207 = 1_652_207
    const row = simulateBuyExact(2_000_000, 2_000_000, 100, true, 1_000_000)
    expect(row).not.toBeNull()
    expect(row!.feeUgnot).toBe(10_000)
    expect(row!.sharesOut).toBe(1_652_207)
    expect(row!.impactBps).toBeGreaterThan(1500)

    const ladder = buildDepthLadder(2_000_000, 2_000_000, 100, true)
    expect(ladder).toHaveLength(5)
    for (let i = 1; i < ladder.length; i++) {
      expect(ladder[i].avgPriceBps).toBeGreaterThan(ladder[i - 1].avgPriceBps)
      expect(ladder[i].impactBps).toBeGreaterThan(ladder[i - 1].impactBps)
    }
  })
})

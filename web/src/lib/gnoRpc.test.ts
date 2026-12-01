import { describe, expect, it } from 'vitest'
import { decodeAminoBool, decodeAminoNum, decodeAminoStr } from './gnoRpc'
import { formatCents, formatGnot, gnotToUgnot } from './format'
import { buildVmCallMessage } from './adena'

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

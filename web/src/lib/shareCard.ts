import type { MarketDetailView } from './gnoRpc'
import { formatDateUtc, formatGnot, formatPercent } from './format'
import { getNetworkConfig } from '../config/network'

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate
    } else {
      if (line) lines.push(line)
      line = word
      if (lines.length === maxLines - 1) break
    }
  }
  if (line) lines.push(line)

  if (lines.length > maxLines) {
    lines.length = maxLines
  }
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    const last = lines[maxLines - 1]
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1)}…` : `${last}…`
  }
  return lines
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export function downloadMarketShareCard(market: MarketDetailView): void {
  const cfg = getNetworkConfig()
  const W = 1200
  const H = 630
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Warm editorial ivory canvas
  ctx.fillStyle = '#FAF8F5'
  ctx.fillRect(0, 0, W, H)

  // Outer card frame
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 12)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.strokeStyle = '#E4E0D8'
  ctx.lineWidth = 2
  ctx.stroke()

  // Top editorial bar
  ctx.fillStyle = '#121417'
  ctx.font = '600 24px Georgia, "Newsreader", serif'
  ctx.fillText('Meridian', 76, 94)

  ctx.fillStyle = '#6E727A'
  ctx.font = '500 15px "IBM Plex Mono", monospace'
  ctx.fillText(`·  ${cfg.chainId.toUpperCase()}  ·  MARKET #${market.id}  ·  ${market.category.toUpperCase()}`, 192, 92)

  // Status pill on top-right
  const statusLabel = market.status.replace('_', ' ')
  ctx.font = '600 14px "IBM Plex Mono", monospace'
  const pillW = Math.max(96, ctx.measureText(statusLabel).width + 32)
  drawRoundedRect(ctx, W - 76 - pillW, 68, pillW, 34, 6)
  ctx.fillStyle = market.status === 'OPEN' ? '#EBF6F1' : '#F4F1EA'
  ctx.fill()
  ctx.strokeStyle = market.status === 'OPEN' ? '#B9E1D2' : '#DCD7CC'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = market.status === 'OPEN' ? '#0E7A56' : '#121417'
  ctx.fillText(statusLabel, W - 76 - pillW + 16, 90)

  // Divider
  ctx.strokeStyle = '#ECE8E0'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(76, 120)
  ctx.lineTo(W - 76, 120)
  ctx.stroke()

  // Market Question
  ctx.fillStyle = '#121417'
  ctx.font = '500 40px Georgia, "Newsreader", serif'
  const qLines = wrapText(ctx, market.question, W - 152, 3)
  qLines.forEach((ln, idx) => {
    ctx.fillText(ln, 76, 182 + idx * 50)
  })

  // Middle row: Left = YES/NO split + stats, Right = Probability trajectory sparkline
  const midY = 342
  const yesBps = market.yesProbBps
  const noBps = 10000 - yesBps
  const yesPct = Math.max(0, Math.min(100, yesBps / 100))

  // Big YES / NO readouts
  ctx.fillStyle = '#0E7A56'
  ctx.font = '600 54px "IBM Plex Mono", monospace'
  ctx.fillText(`YES ${formatPercent(yesBps, 0)}`, 76, midY + 46)

  ctx.fillStyle = '#C83E2B'
  ctx.font = '600 30px "IBM Plex Mono", monospace'
  ctx.fillText(`NO ${formatPercent(noBps, 0)}`, 396, midY + 46)

  // Split bar
  const barX = 76
  const barY = midY + 68
  const barW = 540
  const barH = 18
  drawRoundedRect(ctx, barX, barY, barW, barH, 4)
  ctx.fillStyle = '#ECE8E0'
  ctx.fill()

  const yesW = Math.round((barW * yesPct) / 100)
  if (yesW > 0) {
    drawRoundedRect(ctx, barX, barY, yesW, barH, 4)
    ctx.fillStyle = '#0E7A56'
    ctx.fill()
  }
  if (barW - yesW > 0) {
    ctx.fillStyle = '#C83E2B'
    ctx.fillRect(barX + yesW, barY, barW - yesW, barH)
  }

  // Telemetry strip below bar
  ctx.fillStyle = '#535860'
  ctx.font = '500 15px "IBM Plex Mono", monospace'
  ctx.fillText(
    `VOL ${formatGnot(market.volumeUgnot)} GNOT   ·   COLLATERAL ${formatGnot(market.collateralUgnot)} GNOT (1:1)   ·   ${market.tradeCount} TRADES`,
    76,
    barY + 50,
  )
  ctx.fillStyle = '#7A7E86'
  ctx.font = '400 14px "IBM Plex Mono", monospace'
  ctx.fillText(`Closes ${formatDateUtc(market.closeTime)} · Optimistic Bond ${formatGnot(market.resolutionBond)} GNOT`, 76, barY + 78)

  // Right-side trajectory box
  const chartX = 668
  const chartY = midY - 6
  const chartW = 456
  const chartH = 176
  drawRoundedRect(ctx, chartX, chartY, chartW, chartH, 8)
  ctx.fillStyle = '#FAF8F5'
  ctx.fill()
  ctx.strokeStyle = '#E4E0D8'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // 50% dashed line
  ctx.save()
  ctx.setLineDash([5, 5])
  ctx.strokeStyle = '#CEC8BC'
  ctx.beginPath()
  ctx.moveTo(chartX + 18, chartY + chartH / 2)
  ctx.lineTo(chartX + chartW - 18, chartY + chartH / 2)
  ctx.stroke()
  ctx.restore()

  const pts =
    market.history.length >= 2
      ? market.history.map((h) => h.yesProbBps)
      : [yesBps, yesBps]
  const padX = 24
  const padY = 24
  const plotW = chartW - padX * 2
  const plotH = chartH - padY * 2
  const strokeColor = yesBps >= 5000 ? '#0E7A56' : '#C83E2B'

  ctx.beginPath()
  pts.forEach((bp, i) => {
    const px = chartX + padX + (i / (pts.length - 1)) * plotW
    const py = chartY + padY + ((10000 - Math.max(0, Math.min(10000, bp))) / 10000) * plotH
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  })
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = 3.2
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.stroke()

  // Terminal dot
  const lastBp = pts[pts.length - 1]
  const endX = chartX + padX + plotW
  const endY = chartY + padY + ((10000 - Math.max(0, Math.min(10000, lastBp))) / 10000) * plotH
  ctx.beginPath()
  ctx.arc(endX, endY, 6, 0, Math.PI * 2)
  ctx.fillStyle = strokeColor
  ctx.fill()

  ctx.fillStyle = '#6E727A'
  ctx.font = '500 12px "IBM Plex Mono", monospace'
  ctx.fillText('ON-CHAIN PROBABILITY TRAJECTORY (128-BIT CPMM)', chartX + 16, chartY + chartH - 12)

  // Footer verification line
  ctx.strokeStyle = '#ECE8E0'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(76, H - 96)
  ctx.lineTo(W - 76, H - 96)
  ctx.stroke()

  ctx.fillStyle = '#535860'
  ctx.font = '500 14px "IBM Plex Mono", monospace'
  ctx.fillText(`${cfg.gnowebHost}/r/${cfg.deployerAddress.slice(0, 12)}…/meridian:market/${market.id}`, 76, H - 62)

  ctx.fillStyle = '#121417'
  ctx.font = '600 14px "IBM Plex Mono", monospace'
  const rightFooter = 'cecon123.github.io/meridian'
  ctx.fillText(rightFooter, W - 76 - ctx.measureText(rightFooter).width, H - 62)

  const link = document.createElement('a')
  link.download = `meridian-market-${market.id}-${cfg.chainId}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

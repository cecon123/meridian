import { useState } from 'react'
import type { PricePoint } from '../lib/gnoRpc'
import { formatCents, formatGnot, formatPercent, formatTimestampUtc } from '../lib/format'

interface ProbabilityChartProps {
  history: PricePoint[]
  currentYesBps: number
}

export function ProbabilityChart({ history, currentYesBps }: ProbabilityChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  const points: PricePoint[] =
    history.length >= 2
      ? history
      : history.length === 1
        ? [history[0], { ...history[0], yesProbBps: currentYesBps }]
        : [
            { timestamp: 0, blockHeight: 0, yesProbBps: currentYesBps, volumeUgnot: 0 },
            { timestamp: 0, blockHeight: 0, yesProbBps: currentYesBps, volumeUgnot: 0 },
          ]

  const width = 640
  const height = 220
  const padLeft = 40
  const padRight = 16
  const padTop = 18
  const padBottom = 26
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const coords = points.map((pt, i) => {
    const x = padLeft + (i / (points.length - 1)) * plotW
    const clamped = Math.max(0, Math.min(10000, pt.yesProbBps))
    const y = padTop + ((10000 - clamped) / 10000) * plotH
    return { x, y, pt }
  })

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`

  const isYesFavored = currentYesBps >= 5000
  const strokeColor = isYesFavored ? '#0E7A56' : '#C83E2B'
  const fillColor = isYesFavored ? 'rgba(14, 122, 86, 0.08)' : 'rgba(200, 62, 43, 0.08)'

  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1]

  const yTicks = [100, 75, 50, 25, 0]

  return (
    <div className="editorial-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-hairline">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Implied YES Probability
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            <span
              className={`tabular text-3xl font-semibold tracking-tight ${
                activePoint.pt.yesProbBps >= 5000 ? 'text-yes' : 'text-no'
              }`}
            >
              {formatPercent(activePoint.pt.yesProbBps, 1)}
            </span>
            <span className="tabular text-sm text-ink-secondary">
              YES {formatCents(activePoint.pt.yesProbBps)} · NO{' '}
              {formatCents(10000 - activePoint.pt.yesProbBps)}
            </span>
          </div>
        </div>

        <div className="text-right text-xs text-ink-secondary tabular">
          {activePoint.pt.blockHeight > 0 ? (
            <>
              <div>Block #{activePoint.pt.blockHeight.toLocaleString('en-US')}</div>
              <div className="text-ink-muted">
                {formatTimestampUtc(activePoint.pt.timestamp)}
                {activePoint.pt.volumeUgnot > 0
                  ? ` · ${formatGnot(activePoint.pt.volumeUgnot)} GNOT`
                  : ' · Pool seeded'}
              </div>
            </>
          ) : (
            <div className="text-ink-muted">Live CPMM quote</div>
          )}
        </div>
      </div>

      <div className="mt-4 relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none overflow-visible"
          role="img"
          aria-label="On-chain YES probability trajectory chart"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal grid lines */}
          {yTicks.map((pct) => {
            const y = padTop + ((100 - pct) / 100) * plotH
            return (
              <g key={pct}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={pct === 50 ? '#CEC8BC' : '#ECE8E0'}
                  strokeDasharray={pct === 50 ? '4 4' : undefined}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-ink-muted text-[10px]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {pct}%
                </text>
              </g>
            )
          })}

          {/* Subtle solid tint under curve (no heavy gradient) */}
          <path d={areaPath} fill={fillColor} />

          {/* Main probability polyline */}
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Interactive crosshair & data point dots */}
          {hoverIdx !== null && (
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={padTop + plotH}
              stroke="#121417"
              strokeWidth={1}
              strokeDasharray="2 2"
              opacity={0.45}
            />
          )}

          {coords.map((c, idx) => {
            const isSelected = idx === (hoverIdx ?? coords.length - 1)
            return (
              <g key={idx}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? 4.5 : 2.5}
                  fill={isSelected ? strokeColor : '#FFFFFF'}
                  stroke={strokeColor}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
                {/* Invisible wider hit zone per trade point */}
                <rect
                  x={c.x - Math.max(12, plotW / (coords.length * 2))}
                  y={padTop}
                  width={Math.max(24, plotW / coords.length)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              </g>
            )
          })}

          {/* X-axis start & end labels */}
          <text
            x={padLeft}
            y={height - 4}
            textAnchor="start"
            className="fill-ink-muted text-[10px]"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {points[0].blockHeight > 0 ? `Block #${points[0].blockHeight}` : 'Start'}
          </text>
          <text
            x={width - padRight}
            y={height - 4}
            textAnchor="end"
            className="fill-ink-muted text-[10px]"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {points[points.length - 1].blockHeight > 0
              ? `Latest #${points[points.length - 1].blockHeight}`
              : 'Now'}
          </text>
        </svg>
      </div>
    </div>
  )
}

export function MiniSparkline({
  points,
  yesProbBps,
}: {
  points: number[]
  yesProbBps: number
}) {
  const data = points.length >= 2 ? points : [yesProbBps, yesProbBps]
  const w = 104
  const h = 34
  const pad = 4
  const stroke = yesProbBps >= 5000 ? '#0E7A56' : '#C83E2B'

  const pts = data
    .map((v, i) => {
      const x = pad + (i / (data.length - 1)) * (w - pad * 2)
      const clamped = Math.max(0, Math.min(10000, v))
      const y = pad + ((10000 - clamped) / 10000) * (h - pad * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  const lastClamped = Math.max(0, Math.min(10000, data[data.length - 1]))
  const lastY = pad + ((10000 - lastClamped) / 10000) * (h - pad * 2)

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-[34px] w-[104px] shrink-0" aria-hidden="true">
      <line
        x1={pad}
        y1={h / 2}
        x2={w - pad}
        y2={h / 2}
        stroke="#E4E0D8"
        strokeDasharray="2 2"
        strokeWidth={1}
      />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
      <circle cx={w - pad} cy={lastY} r={2.5} fill={stroke} />
    </svg>
  )
}

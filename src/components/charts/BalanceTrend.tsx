import { useId, useState, type CSSProperties } from 'react'
import { smoothPath } from './utils'

export function BalanceTrend({
  values,
  label = 'Balance trend over the last six months',
  labels,
  formatValue,
}: {
  values: number[]
  label?: string
  /** X labels shown in the hover tooltip (e.g. month shorts). */
  labels?: string[]
  /** Formats the hovered value in the tooltip. */
  formatValue?: (value: number) => string
}) {
  const gradientId = `balance-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [active, setActive] = useState<number | null>(null)
  const [tipEntered, setTipEntered] = useState(false)
  const width = 440
  const height = 104
  const top = 8
  const bottom = 96
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1

  const points = values.map((value, index) => ({
    x: (index / Math.max(values.length - 1, 1)) * width,
    y: bottom - ((value - min) / span) * (bottom - top),
  }))
  const line = smoothPath(points)
  const area = `${line} L ${width} ${height} L 0 ${height} Z`

  const hoverPoint = active === null ? points[points.length - 1] : points[active]
  const tipTx =
    active === 0 ? '-10px' : active === values.length - 1 ? 'calc(-100% + 10px)' : '-50%'

  return (
    <div
      className="relative w-full max-w-full flex-none min-[1181px]:w-[320px]"
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        const ratio = (event.clientX - rect.left) / rect.width
        const index = Math.round(ratio * Math.max(values.length - 1, 1))
        setActive(Math.max(0, Math.min(values.length - 1, index)))
      }}
      onPointerLeave={() => {
        setActive(null)
        setTipEntered(false)
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-[84px] w-full overflow-visible"
        role="img"
        aria-label={label}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--hero-ink)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--hero-ink)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradientId})`} className="chart-area-in" />
        <path
          pathLength={1}
          className="chart-line-draw"
          d={line}
          fill="none"
          stroke="var(--hero-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {hoverPoint ? (
          <g
            style={{
              transform: `translate(${hoverPoint.x}px, ${hoverPoint.y}px)`,
              transition: 'transform 240ms ease-out',
              transformBox: 'view-box',
            }}
          >
            <circle r={active === null ? 3.5 : 4.5} fill="var(--hero-ink)" />
          </g>
        ) : null}
      </svg>

      {active !== null && hoverPoint ? (
        <div
          role="status"
          className="pointer-events-none absolute z-10 rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-[var(--ink)] tabular-nums shadow-[var(--shadow-pop)]"
          onAnimationEnd={() => setTipEntered(true)}
          style={
            {
              '--tx': tipTx,
              left: `${(hoverPoint.x / width) * 100}%`,
              top: `${(hoverPoint.y / height) * 100}%`,
              transform: 'translate(var(--tx), calc(-100% - 14px))',
              transition: 'left 240ms ease-out, top 240ms ease-out, transform 240ms ease-out',
              animation: tipEntered ? undefined : 'tip-in 180ms ease-out both',
            } as CSSProperties
          }
        >
          <span
            key={active}
            className="block"
            style={{ animation: 'tip-text 160ms ease-out both' }}
          >
            {labels?.[active] ? `${labels[active]} · ` : ''}
            {formatValue ? formatValue(values[active]) : values[active]}
          </span>
        </div>
      ) : null}
    </div>
  )
}

import { useId, useMemo, useState, type CSSProperties } from 'react'
import { niceScale, smoothPath } from './utils'

export interface LineSeries {
  name: string
  color: string
  values: number[]
  dashed?: boolean
}

interface LineChartProps {
  labels: string[]
  series: LineSeries[]
  valueFormat: (value: number) => string
  tooltipFormat?: (value: number) => string
  ariaLabel: string
  showDots?: boolean
  /** Render a soft gradient area under the first series. */
  fillFirstSeries?: boolean
  /** ViewBox height (default 300). Lower values make a shorter chart. */
  height?: number
}

const W = 800
const PAD = { top: 18, right: 16, bottom: 30, left: 56 }

export function LineChart({
  labels,
  series,
  valueFormat,
  tooltipFormat,
  ariaLabel,
  showDots = true,
  fillFirstSeries = false,
  height = 300,
}: LineChartProps) {
  const [active, setActive] = useState<number | null>(null)
  const [tipEntered, setTipEntered] = useState(false)
  const gradientId = `line-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const geometry = useMemo(() => {
    const allValues = series.flatMap((item) => item.values)
    const scale = niceScale(Math.max(...allValues, 0))
    const top = scale.top
    const innerW = W - PAD.left - PAD.right
    const innerH = height - PAD.top - PAD.bottom
    const count = Math.max(labels.length, 1)
    const xFor = (index: number) =>
      PAD.left + (count === 1 ? innerW / 2 : (index / (count - 1)) * innerW)
    const yFor = (value: number) => PAD.top + innerH - (value / top) * innerH
    const ticks = scale.ticks.map((value) => ({ value, y: yFor(value) }))
    const lines = series.map((item) => ({
      ...item,
      points: item.values.map((value, index) => ({
        x: xFor(index),
        y: yFor(value),
      })),
    }))
    return { top, innerW, innerH, xFor, yFor, ticks, lines, count }
  }, [labels.length, series, height])

  const labelStep = Math.max(1, Math.ceil(labels.length / 10))
  const activeX = active === null ? null : geometry.xFor(Math.min(active, labels.length - 1))
  const activeTopY =
    active === null
      ? PAD.top
      : Math.min(...geometry.lines.map((line) => line.points[active]?.y ?? PAD.top))
  const tipTx =
    active === 0 ? '-16px' : active === labels.length - 1 ? 'calc(-100% + 16px)' : '-50%'

  const exactFormat = tooltipFormat ?? valueFormat
  const summary = labels
    .map((label, index) => {
      const parts = series.map((item) => `${item.name} ${exactFormat(item.values[index] ?? 0)}`)
      return `${label}: ${parts.join(', ')}`
    })
    .join('. ')

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="block h-auto w-full overflow-visible"
        aria-hidden="true"
      >
        {geometry.ticks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={tick.y}
              y2={tick.y}
              stroke="var(--chart-grid)"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 10}
              y={tick.y + 3.5}
              textAnchor="end"
              className="fill-[var(--muted)] font-sans text-[12px]"
            >
              {valueFormat(tick.value)}
            </text>
          </g>
        ))}

        {labels.map((label, index) =>
          index % labelStep === 0 ? (
            <text
              key={`${label}-${index}`}
              x={geometry.xFor(index)}
              y={height - 8}
              textAnchor={index === 0 ? 'start' : index === labels.length - 1 ? 'end' : 'middle'}
              className="fill-[var(--muted)] font-sans text-[12px]"
            >
              {label}
            </text>
          ) : null,
        )}

        {fillFirstSeries && geometry.lines[0] && geometry.lines[0].points.length > 1 ? (
          <>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={series[0].color} stopOpacity={0.1} />
                <stop offset="100%" stopColor={series[0].color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path
              d={`${smoothPath(geometry.lines[0].points)} L ${geometry.lines[0].points[geometry.lines[0].points.length - 1].x} ${height - PAD.bottom} L ${geometry.lines[0].points[0].x} ${height - PAD.bottom} Z`}
              fill={`url(#${gradientId})`}
              stroke="none"
              className="chart-area-in"
            />
          </>
        ) : null}

        {geometry.lines.map((line, lineIndex) => (
          <g key={line.name}>
            <path
              pathLength={1}
              className="chart-line-draw"
              style={{ animationDelay: `${lineIndex * 140}ms` }}
              d={smoothPath(line.points)}
              fill="none"
              stroke={line.color}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={line.dashed ? '5 4' : undefined}
            />
            {showDots && line.points.length ? (
              <circle
                cx={line.points[line.points.length - 1].x}
                cy={line.points[line.points.length - 1].y}
                r={3.5}
                fill={line.color}
              />
            ) : null}
          </g>
        ))}

        {active !== null && activeX !== null ? (
          <>
            <g
              pointerEvents="none"
              style={{
                transform: `translateX(${activeX}px)`,
                transition: 'transform 240ms ease-out',
                transformBox: 'view-box',
              }}
            >
              <line
                x1={0}
                x2={0}
                y1={PAD.top}
                y2={height - PAD.bottom}
                stroke="var(--line-strong)"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            </g>
            {geometry.lines.map((line) => {
              const point = line.points[active]
              if (!point) return null
              return (
                <g
                  key={line.name}
                  pointerEvents="none"
                  style={{
                    transform: `translate(${point.x}px, ${point.y}px)`,
                    transition: 'transform 240ms ease-out',
                    transformBox: 'view-box',
                  }}
                >
                  <circle r={4.5} fill={line.color} />
                </g>
              )
            })}
          </>
        ) : null}

        <rect
          x={PAD.left}
          y={PAD.top}
          width={geometry.innerW}
          height={geometry.innerH}
          fill="transparent"
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            const ratio = (event.clientX - rect.left) / rect.width
            const index = Math.round(ratio * (geometry.count - 1))
            setActive(Math.max(0, Math.min(geometry.count - 1, index)))
          }}
          onPointerLeave={() => {
            setActive(null)
            setTipEntered(false)
          }}
        />
      </svg>

      {active !== null ? (
        <div
          role="status"
          className="pointer-events-none absolute z-10 min-w-[152px] rounded-[14px] bg-[var(--surface)] px-3 py-2.5 text-xs shadow-[var(--shadow-pop)]"
          onAnimationEnd={() => setTipEntered(true)}
          style={
            {
              '--tx': tipTx,
              left: `${((activeX ?? 0) / W) * 100}%`,
              top: `${(activeTopY / height) * 100}%`,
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
            <span className="mb-1.5 block font-[family-name:var(--font-mono)] text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
              {labels[active]}
            </span>
            {series.map((item) => (
              <span key={item.name} className="flex items-center gap-1.5 py-[1px]">
                <i
                  className="block h-1.5 w-1.5 rounded-full"
                  style={{ background: item.color }}
                  aria-hidden
                />
                <span className="text-muted-foreground">{item.name}</span>
                <span className="ml-auto pl-4 font-medium text-[var(--ink)] tabular-nums">
                  {exactFormat(item.values[active] ?? 0)}
                </span>
              </span>
            ))}
          </span>
        </div>
      ) : null}

      <p className="sr-only">
        {ariaLabel}. {summary}
      </p>
    </div>
  )
}

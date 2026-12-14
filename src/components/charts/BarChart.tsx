import { useMemo, useState, type CSSProperties } from 'react'
import { niceScale } from './utils'

interface BarSeries {
  name: string
  color: string
  values: number[]
}

const W = 800
const H = 300
const PAD = { top: 18, right: 16, bottom: 32, left: 56 }

export function GroupedBarChart({
  labels,
  series,
  valueFormat,
  tooltipFormat,
  ariaLabel,
}: {
  labels: string[]
  series: BarSeries[]
  valueFormat: (value: number) => string
  tooltipFormat?: (value: number) => string
  ariaLabel: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const [tipEntered, setTipEntered] = useState(false)
  const exactFormat = tooltipFormat ?? valueFormat

  const geometry = useMemo(() => {
    const scale = niceScale(Math.max(...series.flatMap((item) => item.values), 0))
    const top = scale.top
    const innerW = W - PAD.left - PAD.right
    const innerH = H - PAD.top - PAD.bottom
    const groupW = innerW / Math.max(labels.length, 1)
    const barW = Math.min(15, groupW * 0.19)
    const gap = Math.min(6, groupW * 0.08)
    const yFor = (value: number) => PAD.top + innerH - (value / top) * innerH
    const ticks = scale.ticks.map((value) => ({ value, y: yFor(value) }))
    return { top, innerW, innerH, groupW, barW, gap, yFor, ticks }
  }, [labels.length, series])

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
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

        {active !== null ? (
          <g
            style={{
              transform: `translateX(${PAD.left + active * geometry.groupW + 2}px)`,
              transition: 'transform 240ms ease-out',
              transformBox: 'view-box',
            }}
          >
            <rect
              x={0}
              y={PAD.top}
              width={geometry.groupW - 4}
              height={geometry.innerH}
              rx={4}
              fill="var(--surface-2)"
            />
          </g>
        ) : null}

        {labels.map((label, index) => {
          const groupX = PAD.left + index * geometry.groupW
          const center = groupX + geometry.groupW / 2
          const totalBarsWidth = series.length * geometry.barW + (series.length - 1) * geometry.gap
          const start = center - totalBarsWidth / 2
          return (
            <g key={`${label}-${index}`}>
              {series.map((item, seriesIndex) => {
                const value = item.values[index] ?? 0
                const y = geometry.yFor(value)
                return (
                  <rect
                    key={item.name}
                    x={start + seriesIndex * (geometry.barW + geometry.gap)}
                    y={y}
                    width={geometry.barW}
                    height={Math.max(1, PAD.top + geometry.innerH - y)}
                    rx={4}
                    fill={item.color}
                    opacity={active === null || active === index ? 1 : 0.45}
                    style={{ animationDelay: `${index * 24 + seriesIndex * 90}ms` }}
                    className="chart-bar-grow transition-opacity duration-150"
                  />
                )
              })}
              <text
                x={center}
                y={H - 9}
                textAnchor="middle"
                className="fill-[var(--muted)] font-sans text-[12px]"
              >
                {label}
              </text>
            </g>
          )
        })}

        {labels.map((label, index) => (
          <rect
            key={`target-${label}`}
            x={PAD.left + index * geometry.groupW}
            y={PAD.top}
            width={geometry.groupW}
            height={geometry.innerH}
            fill="transparent"
            onPointerEnter={() => setActive(index)}
            onPointerLeave={() => {
              setActive(null)
              setTipEntered(false)
            }}
          />
        ))}
      </svg>

      {active !== null ? (
        <div
          role="status"
          className="pointer-events-none absolute z-10 min-w-[152px] rounded-[14px] bg-[var(--surface)] px-3 py-2.5 text-xs shadow-[var(--shadow-pop)]"
          onAnimationEnd={() => setTipEntered(true)}
          style={
            {
              '--tx':
                active === 0
                  ? '-16px'
                  : active === labels.length - 1
                    ? 'calc(-100% + 16px)'
                    : '-50%',
              left: `${((PAD.left + active * geometry.groupW + geometry.groupW / 2) / W) * 100}%`,
              top: `${(Math.min(...series.map((item) => geometry.yFor(item.values[active] ?? 0))) / H) * 100}%`,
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
        {ariaLabel}.{' '}
        {labels
          .map(
            (label, index) =>
              `${label}: ${series
                .map((item) => `${item.name} ${exactFormat(item.values[index] ?? 0)}`)
                .join(', ')}`,
          )
          .join('. ')}
      </p>
    </div>
  )
}

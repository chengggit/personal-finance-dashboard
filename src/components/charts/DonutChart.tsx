import { useEffect, useState } from 'react'

export interface DonutDatum {
  id: string
  name: string
  value: number
  color: string
}

export function DonutChart({
  data,
  total,
  formatValue,
  compactValue,
  centerLabel,
  activeIndex,
  onActive,
}: {
  data: DonutDatum[]
  total: number
  formatValue: (value: number) => string
  compactValue?: (value: number) => string
  centerLabel: string
  activeIndex: number | null
  onActive: (value: number | null) => void
}) {
  // The ring unrolls clockwise as one continuous arc on mount, the way
  // Recharts animates a pie: a drawing head moves around the circle and each
  // slice appears as the head passes its start angle.
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      return undefined
    }
    const duration = 850
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setProgress(1 - Math.pow(1 - t, 3))
      if (t < 1) frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const size = 232
  const center = size / 2
  const radius = 96
  const circumference = 2 * Math.PI * radius
  // Geometry is based on the slices themselves so the ring always fills
  // exactly one turn, even if `total` and the data disagree slightly.
  const sliceTotal = data.reduce((sum, item) => sum + item.value, 0)
  const denominator = sliceTotal > 0 ? sliceTotal : total
  let running = 0
  const active = activeIndex === null ? null : data[activeIndex]
  const centerAmount = active ? active.value : total
  const exactCenter = formatValue(centerAmount)
  const centerValue =
    compactValue && exactCenter.length > 13 ? compactValue(centerAmount) : exactCenter

  return (
    <div
      className="relative mx-auto mb-7 flex-none"
      style={{ width: size, height: size, marginTop: 12 }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="block h-full w-full" aria-hidden="true">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="transparent"
          strokeWidth={18}
        />
        <g>
          {data.map((item, index) => {
            const fraction = denominator > 0 ? item.value / denominator : 0
            const length = fraction * circumference
            const offset = running
            running += length

            // Butt caps do not extend past the dash, so each segment keeps
            // its true proportion minus a small gap between neighbours.
            // (Previously the full stroke width was subtracted as well,
            // which collapsed small slices to a few pixels.)
            const strokeWidth = activeIndex === index ? 30 : 26
            const gap = 4
            const dashLength = Math.max(0, length - gap)
            // Portion of this slice the drawing head has already passed.
            const visible = Math.max(0, Math.min(dashLength, progress * circumference - offset))

            return (
              <circle
                key={item.id}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeLinecap="butt"
                strokeDasharray={`${visible} ${circumference}`}
                strokeDashoffset={-offset}
                opacity={activeIndex === null || activeIndex === index ? 1 : 0.2}
                transform={`rotate(-90 ${center} ${center})`}
                className="transition-[stroke-width,opacity] duration-[130ms]"
                onPointerEnter={() => onActive(index)}
                onPointerLeave={() => onActive(null)}
              >
                <title>
                  {item.name}: {formatValue(item.value)}
                </title>
              </circle>
            )
          })}
        </g>
      </svg>
      <div className="chart-fade-in pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[24px] text-center [animation-delay:320ms]">
        <span className="max-w-full truncate [font-family:var(--font-mono)] text-[12px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
          {active ? active.name : centerLabel}
        </span>
        {/* Exception to the serif's usual 400: at 40px the face reads thin
            against the ring, so the centre figure sits at 500. */}
        <strong className="mt-1 max-w-full truncate font-serif text-[40px] leading-[1.1] font-medium tracking-[-0.03em] text-foreground tabular-nums">
          {centerValue}
        </strong>
        <span className="mt-[2px] text-[10px] text-faint">
          {active && denominator > 0
            ? `${Math.round((active.value / denominator) * 100)}% of spending`
            : `${data.length} categories`}
        </span>
      </div>
    </div>
  )
}

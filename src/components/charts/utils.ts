export interface Scale {
  top: number
  step: number
  ticks: number[]
}

/** A clean axis: steps of 1, 2, 2.5, 5 or 10 at a useful magnitude. */
export function niceScale(max: number, tickCount = 4): Scale {
  if (!Number.isFinite(max) || max <= 0) {
    return { top: 100, step: 25, ticks: [0, 25, 50, 75, 100] }
  }
  const rough = max / tickCount
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const normalized = rough / magnitude
  const nice =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10
  const step = nice * magnitude
  const top = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let value = 0; value <= top + step / 1000; value += step) {
    ticks.push(value)
  }
  return { top, step, ticks }
}

export interface Point {
  x: number
  y: number
}

/** A smooth path with horizontal tangents at each point; no overshoot. */
export function smoothPath(points: Point[]) {
  if (!points.length) return ''
  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const previous = points[index - 1]
    const middle = (previous.x + point.x) / 2
    return `${path} C ${middle} ${previous.y} ${middle} ${point.y} ${point.x} ${point.y}`
  }, '')
}
